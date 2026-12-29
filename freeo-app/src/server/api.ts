// Server-side API. This is the only place that reads or writes Freeo's data, so every
// access rule lives here: D1 has no row-level security to fall back on.
import { CATEGORIES, CONDITIONS, REPORT_REASONS } from '@/lib/utils';
import type { AdminData, Item, Profile, Request as ItemRequest } from '@/lib/types';

export interface ApiDeps {
  db: D1Database;
  photos: R2Bucket;
  getUserId: () => Promise<string | null>;
}

const MAX_PENDING_REQUESTS = 5;
const REPORTS_TO_AUTO_HIDE = 3;
const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
const MAX_UPLOAD_BYTES = MAX_PHOTOS * MAX_PHOTO_BYTES + 64 * 1024;
const MAX_JSON_BYTES = 32 * 1024;
const PHOTO_PREFIX = '/api/photos/';
const PAGES = ['home', 'item', 'profile', 'post', 'auth'];

class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

type Row = Record<string, string | number | null>;

const ITEM_SELECT = `
  SELECT i.*, g.name AS g_name, g.phone_private AS g_phone, g.items_passed_on AS g_given,
         g.items_received AS g_received, g.created_at AS g_created, ar.requester_id AS approved_requester_id
  FROM items i
  JOIN profiles g ON g.id = i.giver_id
  LEFT JOIN requests ar ON ar.id = i.approved_request_id AND ar.status = 'approved'`;

/** Private fields are only filled in for the giver and the single approved requester. */
function toItem(row: Row, viewerId: string | null): Item {
  const allowed = viewerId !== null && (viewerId === row.giver_id || viewerId === row.approved_requester_id);
  return {
    id: row.id,
    short_code: row.short_code,
    giver_id: row.giver_id,
    title: row.title,
    description: row.description,
    category: row.category,
    condition: row.condition,
    locality: row.locality,
    pickup_window: row.pickup_window,
    pickup_instructions_private: allowed ? row.pickup_instructions_private : null,
    images: JSON.parse(String(row.images)),
    status: row.status,
    approved_request_id: allowed ? row.approved_request_id : null,
    given_at: row.given_at,
    created_at: row.created_at,
    giver: {
      id: row.giver_id,
      name: row.g_name,
      locality: null,
      phone_private: allowed ? row.g_phone : null,
      items_passed_on: row.g_given,
      items_received: row.g_received,
      created_at: row.g_created,
    },
  } as Item;
}

function toRequest(row: Row, viewerId: string): ItemRequest {
  const showPhone = row.requester_id === viewerId || row.status === 'approved';
  return {
    id: row.id,
    item_id: row.item_id,
    requester_id: row.requester_id,
    note: row.note,
    requester_phone_private: showPhone ? row.requester_phone_private : null,
    status: row.status,
    created_at: row.created_at,
    ...(row.r_name
      ? {
          requester: {
            id: row.requester_id,
            name: row.r_name,
            locality: null,
            phone_private: null,
            items_passed_on: row.r_given,
            items_received: row.r_received,
            created_at: row.r_created,
          },
        }
      : {}),
  } as ItemRequest;
}

function text(value: unknown, field: string, max: number, required = true): string {
  const result = typeof value === 'string' ? value.trim() : '';
  if (required && !result) throw new HttpError(400, `${field} is required`);
  if (result.length > max) throw new HttpError(400, `${field} is too long`);
  return result;
}

function oneOf(value: unknown, allowed: readonly string[], field: string): string {
  if (typeof value !== 'string' || !allowed.includes(value)) throw new HttpError(400, `${field} is not valid`);
  return value;
}

function parseObject(raw: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Invalid request');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Invalid request');
  return value as Record<string, unknown>;
}

/** Rejects bodies that are too large before reading them into memory. */
function checkSize(request: Request, max: number) {
  const length = Number(request.headers.get('content-length'));
  if (!request.headers.has('content-length') || !Number.isFinite(length)) throw new HttpError(411, 'Length required');
  if (length > max) throw new HttpError(413, 'Upload is too large');
}

async function readJson(request: Request) {
  checkSize(request, MAX_JSON_BYTES);
  return parseObject(await request.text());
}

function photoType(bytes: Uint8Array): { type: string; ext: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return { type: 'image/png', ext: 'png' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { type: 'image/webp', ext: 'webp' };
  return null;
}

function shortCode(): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  // 248 is the largest multiple of 62 below 256; skipping the rest keeps every character equally likely.
  let code = '';
  while (code.length < 6) {
    for (const byte of crypto.getRandomValues(new Uint8Array(12))) {
      if (byte < 248 && code.length < 6) code += chars[byte % 62];
    }
  }
  return code;
}

export async function handleApi(request: Request, deps: ApiDeps): Promise<Response> {
  try {
    return await route(request, deps);
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    console.error(
      JSON.stringify({
        message: 'api error',
        method: request.method,
        path: new URL(request.url).pathname,
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}

async function route(request: Request, { db, photos, getUserId }: ApiDeps): Promise<Response> {
  const url = new URL(request.url);
  const [resource, id, action, ...rest] = url.pathname.replace(/^\/api\//, '').split('/');
  const route = `${request.method} ${resource}${id ? '/:id' : ''}${action ? `/${action}` : ''}`;

  // Photos are public, so they skip the session lookup.
  if (request.method === 'GET' && resource === 'photos') {
    return servePhoto(photos, decodeURIComponent(url.pathname.slice(PHOTO_PREFIX.length)));
  }
  if (rest.length) throw new HttpError(404, 'Not found');

  // Session cookies are SameSite=Lax; this also blocks writes sent from another site.
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) {
    throw new HttpError(403, 'Request blocked');
  }

  const viewer = await getUserId();
  const requireUser = (): string => {
    if (!viewer) throw new HttpError(401, 'Please sign in');
    return viewer;
  };
  const requireAdmin = async () => {
    const row = await db.prepare('SELECT is_admin FROM profiles WHERE id = ?').bind(requireUser()).first<Row>();
    if (!row?.is_admin) throw new HttpError(403, 'Admin access required');
  };
  const ok = (data: unknown = { ok: true }) =>
    Response.json(data, { headers: { 'cache-control': 'private, no-store' } });

  switch (route) {
    case 'GET me':
      return ok(viewer ? await getMe(db, viewer) : null);

    case 'PATCH me': {
      const userId = requireUser();
      const body = await readJson(request);
      const sets: string[] = [];
      const values: (string | number | null)[] = [];
      const set = (column: string, value: string | number | null) => {
        sets.push(`${column} = ?`);
        values.push(value);
      };
      if ('name' in body) set('name', text(body.name, 'Name', 80));
      if ('locality' in body) set('locality', text(body.locality, 'Locality', 120, false) || null);
      if ('phone_private' in body) set('phone_private', phone(body.phone_private));
      if ('sms_notifications' in body) set('sms_notifications', body.sms_notifications ? 1 : 0);
      if (sets.length) {
        await db.prepare(`UPDATE profiles SET ${sets.join(', ')} WHERE id = ?`).bind(...values, userId).run();
      }
      return ok(await getMe(db, userId));
    }

    case 'GET items': {
      if (url.searchParams.get('mine')) {
        const { results } = await db
          .prepare(`${ITEM_SELECT} WHERE i.giver_id = ? AND i.status <> 'hidden' ORDER BY i.created_at DESC`)
          .bind(requireUser())
          .all<Row>();
        return ok(results.map((row) => toItem(row, viewer)));
      }
      // Given items stay in the feed for 24 hours.
      const category = url.searchParams.get('category');
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const filter = category && category !== 'All Items' ? 'AND i.category = ?' : '';
      const { results } = await db
        .prepare(
          `${ITEM_SELECT}
           WHERE (i.status IN ('available', 'reserved') OR (i.status = 'passed_on' AND i.given_at > ?)) ${filter}
           ORDER BY i.created_at DESC LIMIT 500`
        )
        .bind(since, ...(filter ? [category] : []))
        .all<Row>();
      // The feed never needs private fields, even for the viewer's own items.
      return ok(results.map((row) => toItem(row, null)));
    }

    case 'GET items/:id': {
      const row = await db
        .prepare(`${ITEM_SELECT} WHERE i.id = ?1 OR i.short_code = ?1`)
        .bind(id)
        .first<Row>();
      if (!row || (row.status === 'hidden' && row.giver_id !== viewer)) throw new HttpError(404, 'Item not found');
      return ok(toItem(row, viewer));
    }

    case 'POST items':
      return ok(await createItem(request, db, photos, requireUser()));

    case 'DELETE items/:id': {
      const row = await db
        .prepare('DELETE FROM items WHERE id = ? AND giver_id = ? RETURNING images')
        .bind(id, requireUser())
        .first<Row>();
      if (!row) throw new HttpError(404, 'Item not found');
      const keys = (JSON.parse(String(row.images)) as string[])
        .filter((image) => image.startsWith(PHOTO_PREFIX))
        .map((image) => image.slice(PHOTO_PREFIX.length));
      if (keys.length) await photos.delete(keys);
      return ok();
    }

    case 'GET items/:id/requests': {
      const userId = requireUser();
      const { results } = await db
        .prepare(
          `SELECT r.*, p.name AS r_name, p.items_passed_on AS r_given, p.items_received AS r_received, p.created_at AS r_created
           FROM requests r
           JOIN items i ON i.id = r.item_id
           JOIN profiles p ON p.id = r.requester_id
           WHERE r.item_id = ? AND i.giver_id = ?
           ORDER BY r.created_at`
        )
        .bind(id, userId)
        .all<Row>();
      return ok(results.map((row) => toRequest(row, userId)));
    }

    case 'POST items/:id/requests': {
      const userId = requireUser();
      const body = await readJson(request);
      const requestId = crypto.randomUUID();
      const note = text(body.note, 'Pickup note', 1000);
      const contact = phone(body.requester_phone_private);
      // One statement, so two quick taps cannot slip past the limit.
      const row = await db
        .prepare(
          `INSERT INTO requests (id, item_id, requester_id, note, requester_phone_private)
           SELECT ?1, i.id, ?2, ?3, ?4 FROM items i
           WHERE i.id = ?5 AND i.status = 'available' AND i.giver_id <> ?2
             AND (SELECT COUNT(*) FROM requests WHERE requester_id = ?2 AND status = 'pending') < ?6
           ON CONFLICT (item_id, requester_id) DO NOTHING
           RETURNING *`
        )
        .bind(requestId, userId, note, contact, id, MAX_PENDING_REQUESTS)
        .first<Row>();
      if (!row) throw new HttpError(409, 'This item can no longer be requested, or you already have too many requests');
      return ok(toRequest(row, userId));
    }

    case 'POST items/:id/approve': {
      const userId = requireUser();
      const requestId = text((await readJson(request)).request_id, 'Request', 64);
      const [reserved] = await db.batch([
        db
          .prepare(
            `UPDATE items SET status = 'reserved', approved_request_id = ?1
             WHERE id = ?2 AND giver_id = ?3 AND status = 'available'
               AND EXISTS (SELECT 1 FROM requests WHERE id = ?1 AND item_id = ?2 AND status = 'pending')`
          )
          .bind(requestId, id, userId),
        db
          .prepare(
            `UPDATE requests SET status = CASE WHEN id = ?1 THEN 'approved' ELSE 'waitlisted' END
             WHERE item_id = ?2 AND status = 'pending'
               AND EXISTS (SELECT 1 FROM items WHERE id = ?2 AND giver_id = ?3 AND status = 'reserved' AND approved_request_id = ?1)`
          )
          .bind(requestId, id, userId),
      ]);
      if (!reserved.meta.changes) throw new HttpError(409, 'This request can no longer be accepted');
      return ok();
    }

    case 'POST items/:id/cancel-approval': {
      const userId = requireUser();
      const [, reopened] = await db.batch([
        reopenRequests(db, id, 'AND giver_id = ?2', userId),
        db
          .prepare(
            `UPDATE items SET status = 'available', approved_request_id = NULL
             WHERE id = ? AND giver_id = ? AND status = 'reserved'`
          )
          .bind(id, userId),
      ]);
      if (!reopened.meta.changes) throw new HttpError(409, 'This item is not reserved');
      return ok();
    }

    case 'POST items/:id/pass-on': {
      const result = await db
        .prepare(
          `UPDATE items SET status = 'passed_on', given_at = ?
           WHERE id = ? AND giver_id = ? AND status = 'reserved'`
        )
        .bind(new Date().toISOString(), id, requireUser())
        .run();
      if (!result.meta.changes) throw new HttpError(409, 'Only reserved items can be marked as given');
      return ok();
    }

    case 'GET requests': {
      const userId = requireUser();
      const { results } = await db
        .prepare('SELECT * FROM requests WHERE requester_id = ? ORDER BY created_at DESC')
        .bind(userId)
        .all<Row>();
      const items = await db
        .prepare(`${ITEM_SELECT} WHERE i.id IN (SELECT item_id FROM requests WHERE requester_id = ?)`)
        .bind(userId)
        .all<Row>();
      const byId = new Map(items.results.map((row) => [row.id, toItem(row, userId)]));
      return ok(results.map((row) => ({ ...toRequest(row, userId), item: byId.get(row.item_id) })));
    }

    case 'DELETE requests/:id': {
      const userId = requireUser();
      const row = await db
        .prepare(
          `SELECT r.item_id, r.status, i.status AS item_status FROM requests r JOIN items i ON i.id = r.item_id
           WHERE r.id = ? AND r.requester_id = ?`
        )
        .bind(id, userId)
        .first<Row>();
      if (!row) throw new HttpError(404, 'Request not found');
      if (row.status === 'approved' && row.item_status === 'passed_on') {
        throw new HttpError(409, 'This item has already been handed over');
      }
      // Withdrawing an accepted request puts the item back up and re-hides the giver's details.
      const itemId = String(row.item_id);
      await db.batch([
        reopenRequests(db, itemId, 'AND approved_request_id = ?2', id),
        db
          .prepare(
            `UPDATE items SET status = 'available', approved_request_id = NULL
             WHERE id = ? AND approved_request_id = ? AND status = 'reserved'`
          )
          .bind(itemId, id),
        db.prepare('DELETE FROM requests WHERE id = ? AND requester_id = ?').bind(id, userId),
      ]);
      return ok();
    }

    case 'POST reports': {
      const userId = requireUser();
      const body = await readJson(request);
      const itemId = text(body.item_id, 'Item', 64);
      // Members report the listing and its giver; the giver reports someone who asked for the item.
      const requesterId = text(body.reported_user_id, 'Member', 64, false) || null;
      await db.batch([
        db
          .prepare(
            `INSERT INTO reports (id, item_id, reported_user_id, reporter_id, reason, details)
             SELECT ?1, i.id, CASE WHEN i.giver_id = ?2 THEN ?6 ELSE i.giver_id END, ?2, ?3, ?4
             FROM items i WHERE i.id = ?5 AND (i.giver_id <> ?2 OR EXISTS (
               SELECT 1 FROM requests r WHERE r.item_id = i.id AND r.requester_id = ?6))
             ON CONFLICT (item_id, reporter_id, reported_user_id) DO NOTHING`
          )
          .bind(
            crypto.randomUUID(),
            userId,
            oneOf(body.reason, REPORT_REASONS, 'Reason'),
            text(body.details, 'Details', 1000, false) || null,
            itemId,
            requesterId
          ),
        db
          .prepare(
            `UPDATE items SET status = 'hidden', auto_hidden = 1
             WHERE id = ?1 AND status = 'available'
               AND (SELECT COUNT(*) FROM reports WHERE item_id = ?1 AND status = 'pending'
                    AND reported_user_id = items.giver_id) >= ?2`
          )
          .bind(itemId, REPORTS_TO_AUTO_HIDE),
      ]);
      return ok();
    }

    case 'POST visits': {
      const body = await readJson(request);
      const statements = [
        db
          .prepare('INSERT INTO visits (page, item_id, user_id) VALUES (?, ?, ?)')
          .bind(oneOf(body.page, PAGES, 'Page'), text(body.item_id, 'Item', 64, false) || null, viewer),
      ];
      if (viewer) {
        statements.push(
          db
            .prepare('INSERT OR IGNORE INTO user_activity_days (user_id, activity_date) VALUES (?, ?)')
            .bind(viewer, new Date().toISOString().slice(0, 10))
        );
      }
      await db.batch(statements);
      return ok();
    }

    case 'GET admin':
      await requireAdmin();
      return ok(await loadAdmin(db));

    case 'POST admin/:id/hide':
    case 'POST admin/:id/dismiss': {
      await requireAdmin();
      const hide = action === 'hide';
      const report = await db
        .prepare(`UPDATE reports SET status = ? WHERE id = ? AND status = 'pending' RETURNING item_id, reported_user_id`)
        .bind(hide ? 'resolved' : 'dismissed', id)
        .first<Row>();
      if (!report) throw new HttpError(404, 'Report not found');
      if (hide) {
        await db
          .prepare(`UPDATE items SET status = 'hidden', auto_hidden = 0
                    WHERE id = ? AND status <> 'passed_on' AND giver_id = ?`)
          .bind(report.item_id, report.reported_user_id)
          .run();
      } else {
        await db
          .prepare(
            `UPDATE items SET status = 'available', auto_hidden = 0
             WHERE id = ?1 AND status = 'hidden' AND auto_hidden = 1
               AND (SELECT COUNT(*) FROM reports WHERE item_id = ?1 AND status = 'pending'
                    AND reported_user_id = items.giver_id) < ?2`
          )
          .bind(report.item_id, REPORTS_TO_AUTO_HIDE)
          .run();
      }
      return ok();
    }

    default:
      throw new HttpError(404, 'Not found');
  }
}

function phone(value: unknown): string | null {
  const result = text(value, 'Phone number', 20, false);
  if (result && !/^\+?[\d\s()-]{7,20}$/.test(result)) throw new HttpError(400, 'Phone number is not valid');
  return result || null;
}

/** Puts a reserved item's accepted and waitlisted requests back in the queue. */
function reopenRequests(db: D1Database, itemId: string, condition: string, value: string) {
  return db
    .prepare(
      `UPDATE requests SET status = 'pending' WHERE item_id = ?1 AND status IN ('approved', 'waitlisted')
       AND EXISTS (SELECT 1 FROM items WHERE id = ?1 AND status = 'reserved' ${condition})`
    )
    .bind(itemId, value);
}

async function getMe(db: D1Database, userId: string): Promise<Profile | null> {
  const row = await db
    .prepare('SELECT p.*, u.email FROM profiles p JOIN "user" u ON u.id = p.id WHERE p.id = ?')
    .bind(userId)
    .first<Row>();
  if (!row) return null;
  return { ...row, is_admin: !!row.is_admin, sms_notifications: !!row.sms_notifications } as unknown as Profile;
}

async function servePhoto(photos: R2Bucket, key: string): Promise<Response> {
  const object = await photos.get(key);
  if (!object) throw new HttpError(404, 'Photo not found');
  return new Response(object.body, {
    headers: {
      'content-type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      etag: object.httpEtag,
    },
  });
}

async function createItem(request: Request, db: D1Database, photos: R2Bucket, userId: string): Promise<Item> {
  checkSize(request, MAX_UPLOAD_BYTES);
  const form = await request.formData();
  const body = parseObject(String(form.get('item') ?? ''));
  const values = [
    text(body.title, 'Title', 120),
    text(body.description, 'Description', 5000),
    oneOf(body.category, CATEGORIES.filter((category) => category !== 'All Items'), 'Category'),
    oneOf(body.condition, CONDITIONS, 'Condition'),
    text(body.locality, 'City', 160),
    text(body.pickup_window, 'Pickup window', 120, false) || 'Flexible',
    text(body.pickup_instructions_private, 'Pickup instructions', 1000, false) || null,
  ];

  const files = form.getAll('photos').filter((entry): entry is File => typeof entry !== 'string');
  if (files.length > MAX_PHOTOS) throw new HttpError(400, `Maximum ${MAX_PHOTOS} photos allowed`);
  const itemId = crypto.randomUUID();
  const uploads = await Promise.all(
    files.map(async (file) => {
      if (file.size > MAX_PHOTO_BYTES) throw new HttpError(413, 'Photo is too large');
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = photoType(bytes);
      if (!type) throw new HttpError(400, 'Photos must be JPEG, PNG or WebP');
      return { key: `items/${itemId}/${crypto.randomUUID()}.${type.ext}`, bytes, type: type.type };
    })
  );
  const keys = uploads.map((upload) => upload.key);

  try {
    await Promise.all(
      uploads.map((upload) => photos.put(upload.key, upload.bytes, { httpMetadata: { contentType: upload.type } }))
    );
    const images = JSON.stringify(keys.map((key) => PHOTO_PREFIX + key));
    // A short-code clash is about one in 57 billion per pair; retry in case it happens.
    for (let attempt = 0; attempt < 3; attempt++) {
      const inserted = await db
        .prepare(
          `INSERT INTO items (id, short_code, giver_id, title, description, category, condition, locality,
                              pickup_window, pickup_instructions_private, images)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (short_code) DO NOTHING RETURNING id`
        )
        .bind(itemId, shortCode(), userId, ...values, images)
        .first();
      if (inserted) {
        const row = await db.prepare(`${ITEM_SELECT} WHERE i.id = ?`).bind(itemId).first<Row>();
        return toItem(row!, userId);
      }
    }
    throw new Error('Could not create a short code');
  } catch (error) {
    if (keys.length) await photos.delete(keys);
    throw error;
  }
}

async function loadAdmin(db: D1Database): Promise<AdminData> {
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();
  const today = now.toISOString().slice(0, 10);
  const all = (sql: string, ...values: (string | number)[]) => db.prepare(sql).bind(...values);
  const results = await db.batch<Row>([
    // No phone numbers or emails: analytics never needs them.
    all('SELECT id, name, locality, items_passed_on, items_received, is_admin, created_at FROM profiles ORDER BY created_at DESC'),
    all(`${ITEM_SELECT} WHERE i.status <> 'hidden' ORDER BY i.created_at DESC`),
    all('SELECT id, item_id, requester_id, status, created_at FROM requests'),
    all('SELECT query, results_count AS resultsCount, location, created_at AS timestamp FROM search_logs ORDER BY id DESC LIMIT 5000'),
    all(
      `SELECT r.*, i.title AS itemTitle, p.name AS reporterName, u.name AS reportedUserName,
              r.reported_user_id = i.giver_id AS aboutListing
       FROM reports r JOIN items i ON i.id = r.item_id JOIN profiles p ON p.id = r.reporter_id
       LEFT JOIN profiles u ON u.id = r.reported_user_id
       WHERE r.status = 'pending' ORDER BY r.created_at DESC`
    ),
    all(
      `SELECT COUNT(*) AS total_visits, COALESCE(SUM(created_at >= ?1), 0) AS today,
              COALESCE(SUM(created_at >= ?2), 0) AS this_week, COALESCE(SUM(created_at >= ?3), 0) AS this_month,
              COUNT(DISTINCT user_id) AS unique_visitors FROM visits`,
      today,
      daysAgo(7),
      `${today.slice(0, 7)}-01`
    ),
    all('SELECT substr(created_at, 1, 10) AS date, COUNT(*) AS visits FROM visits WHERE created_at >= ? GROUP BY 1', daysAgo(29).slice(0, 10)),
    all(`SELECT item_id, COUNT(*) AS views FROM visits WHERE page = 'item' AND item_id IS NOT NULL GROUP BY item_id ORDER BY views DESC LIMIT 10`),
    all('SELECT page, COUNT(*) AS visits FROM visits GROUP BY page ORDER BY visits DESC'),
    all(
      `SELECT (SELECT COUNT(*) FROM profiles) AS total_users,
         (SELECT COUNT(*) FROM (SELECT 1 FROM user_activity_days GROUP BY user_id HAVING COUNT(*) >= 2)) AS repeat_users,
         (SELECT COUNT(*) FROM (SELECT 1 FROM items GROUP BY giver_id HAVING COUNT(*) >= 2)) AS repeat_givers,
         (SELECT COUNT(*) FROM (SELECT 1 FROM requests GROUP BY requester_id HAVING COUNT(*) >= 2)) AS repeat_requesters`
    ),
    all(
      `SELECT a.user_id, p.name, COUNT(*) AS active_days_count, MAX(a.activity_date) AS last_active_date,
         (SELECT COUNT(*) FROM items WHERE giver_id = a.user_id) AS total_posts,
         (SELECT COUNT(*) FROM requests WHERE requester_id = a.user_id) AS total_requests
       FROM user_activity_days a JOIN profiles p ON p.id = a.user_id
       GROUP BY a.user_id ORDER BY active_days_count DESC LIMIT 10`
    ),
  ]);
  const [users, itemRows, requests, searchLogs, reports, stats, daily, viewed, pages, retention, returning] =
    results.map((result) => result.results);

  const items = itemRows.map((row) => toItem(row, null));
  const visitsByDate = new Map(daily.map((row) => [row.date, Number(row.visits)]));
  const metrics = retention[0];
  const totalUsers = Number(metrics.total_users);
  return {
    users,
    items,
    requests,
    searchLogs,
    reports,
    visitStats: stats[0],
    dailyVisits: Array.from({ length: 30 }, (_, i) => {
      const date = daysAgo(29 - i).slice(0, 10);
      return { date, visits: visitsByDate.get(date) ?? 0 };
    }),
    mostViewedItems: viewed.map((row) => ({ ...row, item: items.find((item) => item.id === row.item_id) })),
    pageBreakdown: pages,
    retention: {
      ...metrics,
      repeat_user_rate: totalUsers ? Math.round((Number(metrics.repeat_users) / totalUsers) * 1000) / 10 : 0,
    },
    topReturningUsers: returning.map(({ name, ...row }) => ({
      ...row,
      name_initial: String(name).split(/\s+/).filter(Boolean).map((part) => `${part[0].toUpperCase()}.`).join(' '),
    })),
  } as unknown as AdminData;
}
