'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CalendarClock, Clock, Flag, MapPin } from 'lucide-react';
import { items, requests, auth, profiles, visits } from '@/lib/data';
import type { Item, Request, Profile } from '@/lib/types';
import { getRelativeTime, isValidPhone } from '@/lib/utils';
import ContactCard from '@/components/ContactCard';
import Dialog, { ConfirmDialog } from '@/components/Dialog';
import Field from '@/components/Field';
import ItemPhoto from '@/components/ItemPhoto';
import ReportDialog from '@/components/ReportDialog';
import ShareButton from '@/components/ShareButton';
import StatusBadge from '@/components/StatusBadge';
import { errorText, toast } from '@/components/Toaster';

const MAX_PENDING_REQUESTS = 5;

interface PageData {
  item: Item | null;
  user: Profile | null;
  itemRequests: Request[]; // Everyone who asked; only the giver gets these.
  userRequest: Request | null;
}

type OpenDialog =
  | { type: 'request' | 'withdraw' | 'cancel-acceptance' | 'given' }
  | { type: 'accept'; request: Request }
  | { type: 'report'; userId: string; title: string };

async function loadPage(id: string): Promise<PageData> {
  const [item, userId] = await Promise.all([items.getById(id), auth.getCurrentUser()]);
  const isGiver = !!userId && item?.giver_id === userId;
  const [user, itemRequests, ownRequests] = await Promise.all([
    userId ? profiles.getProfile(userId) : null,
    item && isGiver ? requests.getByItemId(item.id) : [],
    item && userId && !isGiver ? requests.getByRequesterId(userId) : [],
  ]);
  return { item, user, itemRequests, userRequest: ownRequests.find((r) => r.item_id === item?.id) ?? null };
}

export default function ItemDetailPage() {
  const id = useParams().id as string;
  const router = useRouter();
  const [data, setData] = useState<PageData | null>(null);
  const [failed, setFailed] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    loadPage(id).then(
      (loaded) => {
        if (!current) return;
        setData(loaded);
        if (loaded.item) visits.track('item', loaded.item.id, loaded.user?.id);
      },
      () => current && setFailed(true)
    );
    return () => {
      current = false;
    };
  }, [id]);

  if (failed || (data && !data.item)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{failed ? "This listing couldn't be loaded" : 'This listing is no longer here'}</h1>
        <p className="mt-2 text-text-muted">
          {failed ? 'Check your connection, then try again.' : 'The giver may have removed it, or it is under review.'}
        </p>
        {failed ? (
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">Try again</button>
        ) : (
          <Link href="/" className="btn btn-primary mt-6">Browse free items</Link>
        )}
      </div>
    );
  }

  if (!data?.item) return <ItemSkeleton />;

  const { item, user, itemRequests, userRequest } = data;
  const isGiver = user?.id === item.giver_id;
  const signIn = () => router.push(`/auth?next=${encodeURIComponent(`/item/${id}`)}`);

  /** Makes a change, closes the dialog and refreshes the page; says why if it was refused. */
  async function change(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      setDialog(null);
      toast(done);
    } catch (error) {
      toast(errorText(error), 'error');
    }
    await loadPage(id).then(setData, () => undefined);
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 md:py-6 lg:px-8">
      <Link href="/" className="mb-2 inline-flex min-h-11 items-center gap-2 font-medium text-primary">
        <ArrowLeft className="size-4" aria-hidden />
        All items
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <Gallery key={item.id} title={item.title} images={item.images ?? []} />

        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-primary px-2.5 py-1 text-sm font-bold text-white">FREE</span>
              <StatusBadge status={item.status} />
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">{item.title}</h1>
            <p className="mt-1 text-text-muted">{item.category} · {item.condition}</p>
          </div>

          <ul className="space-y-2">
            <li className="flex items-center gap-3"><MapPin className="size-5 shrink-0 text-primary" aria-label="Area" />{item.locality}</li>
            <li className="flex items-center gap-3"><CalendarClock className="size-5 shrink-0 text-primary" aria-hidden />Pickup: {item.pickup_window || 'Flexible'}</li>
            <li className="flex items-center gap-3"><Clock className="size-5 shrink-0 text-primary" aria-hidden />Posted {getRelativeTime(item.created_at)}</li>
          </ul>

          {isGiver ? (
            <section>
              <h2 className="mb-3 text-lg font-semibold">
                {itemRequests.length === 0 ? 'No requests yet' : `Requests (${itemRequests.length})`}
              </h2>
              {itemRequests.length === 0 ? (
                <p className="text-text-muted">Share your listing so more neighbours see it.</p>
              ) : (
                <ul className="space-y-3">
                  {itemRequests.map((request) => (
                    <RequestCard
                      key={request.id}
                      request={request}
                      item={item}
                      onAccept={() => setDialog({ type: 'accept', request })}
                      onCancel={() => setDialog({ type: 'cancel-acceptance' })}
                      onGiven={() => setDialog({ type: 'given' })}
                      onReport={() =>
                        setDialog({
                          type: 'report',
                          userId: request.requester_id,
                          title: `Report ${request.requester?.name ?? 'requester'}`,
                        })
                      }
                    />
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <RequesterStatus
              item={item}
              request={userRequest}
              onRequest={() => (user ? setDialog({ type: 'request' }) : signIn())}
              onWithdraw={() => setDialog({ type: 'withdraw' })}
            />
          )}

          {item.description && (
            <section>
              <h2 className="mb-1 text-lg font-semibold">Description</h2>
              <p className="max-w-prose whitespace-pre-line leading-relaxed">{item.description}</p>
            </section>
          )}

          {item.giver && !isGiver && (
            <section className="card p-4">
              <h2 className="text-sm text-text-muted">Given by</h2>
              <p className="text-lg font-semibold">{item.giver.name}</p>
              <MemberStats member={item.giver} />
              <p className="mt-1 text-sm text-text-muted">
                Member since {new Date(item.giver.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </p>
            </section>
          )}

          <div className="flex items-center gap-2">
            <ShareButton item={item} itemId={item.short_code || item.id} />
            {!isGiver && (
              <button
                type="button"
                onClick={() =>
                  user ? setDialog({ type: 'report', userId: item.giver_id, title: 'Report this listing' }) : signIn()
                }
                className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-text-muted hover:text-danger"
              >
                <Flag className="size-4" aria-hidden />
                Report
              </button>
            )}
          </div>
        </div>
      </div>

      {dialog?.type === 'request' && user && (
        <RequestDialog item={item} user={user} onClose={() => setDialog(null)} onSend={change} busy={busy} />
      )}
      {dialog?.type === 'accept' && user && (
        <AcceptDialog item={item} user={user} request={dialog.request} onClose={() => setDialog(null)} onAccept={change} busy={busy} />
      )}
      {dialog?.type === 'withdraw' && userRequest && (
        <ConfirmDialog
          title="Withdraw your request?"
          confirmLabel="Withdraw request"
          danger
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={() => change(() => requests.delete(userRequest.id), 'Request withdrawn.')}
        >
          {userRequest.status === 'approved'
            ? 'The item will go back to the giver, who can offer it to someone else.'
            : 'You can ask again later if the item is still available.'}
        </ConfirmDialog>
      )}
      {dialog?.type === 'cancel-acceptance' && (
        <ConfirmDialog
          title="Cancel this acceptance?"
          confirmLabel="Cancel Acceptance"
          danger
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={() => change(() => requests.cancelApproval(item.id), 'Acceptance cancelled. The item is available again.')}
        >
          Your phone number and pickup instructions will be hidden from them again, and everyone&apos;s requests will reopen.
        </ConfirmDialog>
      )}
      {dialog?.type === 'given' && (
        <ConfirmDialog
          title="Has it been handed over?"
          confirmLabel="Mark as Given"
          busy={busy}
          onClose={() => setDialog(null)}
          onConfirm={() => change(() => items.passOn(item.id), 'Marked as given. Thank you for passing it on!')}
        >
          This closes the listing and adds to both your counts. It can&apos;t be undone.
        </ConfirmDialog>
      )}
      {dialog?.type === 'report' && user && (
        <ReportDialog
          title={dialog.title}
          itemId={item.id}
          reportedUserId={dialog.userId}
          reporterId={user.id}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function MemberStats({ member }: { member?: Profile }) {
  return (
    <p className="text-sm text-text-muted">
      Items Given: {member?.items_passed_on ?? 0} · Items Received: {member?.items_received ?? 0}
    </p>
  );
}

function Gallery({ title, images }: { title: string; images: string[] }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="self-start lg:sticky lg:top-24">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-hero">
        <ItemPhoto src={images[selected]} alt={title} sizes="(max-width: 1024px) 100vw, 50vw" priority />
      </div>
      {images.length > 1 && (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-pressed={i === selected}
              className={`relative aspect-square overflow-hidden rounded-lg border-2 ${
                i === selected ? 'border-primary' : 'border-transparent'
              }`}
            >
              <ItemPhoto src={image} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface RequesterStatusProps {
  item: Item;
  request: Request | null;
  onRequest: () => void;
  onWithdraw: () => void;
}

/** Where a visitor or requester stands with this item, and what they can do next. */
function RequesterStatus({ item, request, onRequest, onWithdraw }: RequesterStatusProps) {
  if (item.status === 'passed_on') {
    return <Notice title="This item has been given">It has found a new home. New items are posted often.</Notice>;
  }
  if (request?.status === 'approved') {
    return (
      <div className="space-y-3">
        <p className="text-lg font-semibold">Your request was accepted</p>
        <ContactCard
          name={item.giver?.name ?? 'the giver'}
          phone={item.giver?.phone_private}
          pickupInstructions={item.pickup_instructions_private}
        />
        <button type="button" onClick={onWithdraw} className="btn btn-quiet w-full">I no longer need it</button>
      </div>
    );
  }
  if (request?.status === 'pending' || request?.status === 'waitlisted') {
    const waitlisted = request.status === 'waitlisted';
    return (
      <div className="space-y-3">
        <Notice title={waitlisted ? 'You are on the waitlist' : 'Request sent'}>
          {waitlisted
            ? 'Someone else was accepted first. If that falls through, your request opens again by itself.'
            : 'If the giver accepts, their contact details will appear here.'}
        </Notice>
        <button type="button" onClick={onWithdraw} className="btn btn-quiet w-full">Withdraw request</button>
      </div>
    );
  }
  if (item.status === 'reserved') {
    return <Notice title="Reserved">Someone is collecting this item. Check back in case it becomes available again.</Notice>;
  }
  return <button type="button" onClick={onRequest} className="btn btn-primary w-full text-lg">Request Item</button>;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-hero p-4">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-text-muted">{children}</p>
    </div>
  );
}

interface RequestCardProps {
  request: Request;
  item: Item;
  onAccept: () => void;
  onCancel: () => void;
  onGiven: () => void;
  onReport: () => void;
}

function RequestCard({ request, item, onAccept, onCancel, onGiven, onReport }: RequestCardProps) {
  const name = request.requester?.name ?? 'Member';
  return (
    <li className="card space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{name}</h3>
          <MemberStats member={request.requester} />
        </div>
        <StatusBadge status={request.status} size="sm" />
      </div>
      {request.note && <p className="whitespace-pre-line rounded-lg bg-background p-3">{request.note}</p>}
      {request.status === 'approved' && item.status === 'reserved' && (
        <>
          <ContactCard name={name} phone={request.requester_phone_private} />
          <button type="button" onClick={onGiven} className="btn btn-primary w-full">Mark as Given</button>
          <button type="button" onClick={onCancel} className="btn btn-quiet w-full">Cancel Acceptance</button>
        </>
      )}
      {request.status === 'pending' && item.status === 'available' && (
        <button type="button" onClick={onAccept} className="btn btn-primary w-full">Accept request</button>
      )}
      <button
        type="button"
        onClick={onReport}
        aria-label={`Report ${name}`}
        className="-my-1 flex min-h-11 items-center gap-2 text-sm text-text-muted hover:text-danger"
      >
        <Flag className="size-4" aria-hidden />
        Report
      </button>
    </li>
  );
}

const PHONE_ERROR = 'Enter a 10-digit mobile number.';
type Change = (action: () => Promise<unknown>, done: string) => Promise<void>;

function RequestDialog({ item, user, onClose, onSend, busy }: {
  item: Item; user: Profile; onClose: () => void; onSend: Change; busy: boolean;
}) {
  const [note, setNote] = useState('');
  const [phone, setPhone] = useState(user.phone_private ?? '');
  const [errors, setErrors] = useState<{ note?: string; phone?: string }>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = {
      note: note.trim() ? undefined : 'Say when you could collect it.',
      phone: !phone.trim() || isValidPhone(phone) ? undefined : PHONE_ERROR,
    };
    setErrors(found);
    if (found.note || found.phone) return;
    onSend(async () => {
      if ((await requests.countPendingByRequester(user.id)) >= MAX_PENDING_REQUESTS) {
        throw new Error(`You already have ${MAX_PENDING_REQUESTS} open requests. Withdraw one, or wait for a reply.`);
      }
      await requests.create(
        { item_id: item.id, note: note.trim(), requester_phone_private: phone.trim() || undefined },
        user.id
      );
    }, 'Request sent.');
  }

  return (
    <Dialog title="Request this item" onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Note to the giver" hint="For example: I can collect it on Saturday morning." error={errors.note}>
          {(props) => (
            <textarea {...props} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </Field>
        <Field label="Phone / WhatsApp" optional hint="The giver sees this only if they accept you." error={errors.phone}>
          {(props) => (
            <input {...props} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          )}
        </Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Sending…' : 'Send request'}</button>
      </form>
    </Dialog>
  );
}

function AcceptDialog({ item, user, request, onClose, onAccept, busy }: {
  item: Item; user: Profile; request: Request; onClose: () => void; onAccept: Change; busy: boolean;
}) {
  const [phone, setPhone] = useState(user.phone_private ?? '');
  const [error, setError] = useState<string>();
  const name = request.requester?.name ?? 'This member';

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (phone.trim() && !isValidPhone(phone)) {
      setError(PHONE_ERROR);
      return;
    }
    onAccept(async () => {
      if (phone.trim() !== (user.phone_private ?? '')) {
        await profiles.updateProfile(user.id, { phone_private: phone.trim() || null });
      }
      await requests.approveRequest(request.id, item.id);
    }, `Accepted. You and ${name} can now contact each other.`);
  }

  return (
    <Dialog title={`Accept ${name}?`} onClose={onClose}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-text-muted">
          Only {name} will see your phone number and pickup instructions. Everyone else moves to the waitlist, and you can cancel later.
        </p>
        <Field
          label="Your phone / WhatsApp"
          optional
          hint={phone.trim() ? 'Saved to your profile.' : `Without a number, ${name} can't call you.`}
          error={error}
        >
          {(props) => (
            <input {...props} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          )}
        </Field>
        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy ? 'Accepting…' : 'Accept and share contact'}
        </button>
      </form>
    </Dialog>
  );
}

function ItemSkeleton() {
  return (
    <div role="status" aria-label="Loading item" className="mx-auto max-w-6xl animate-pulse px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 h-6 w-24 rounded bg-border/60" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="aspect-[4/3] rounded-xl bg-border/60" />
        <div className="space-y-4">
          <div className="h-8 w-3/4 rounded bg-border/60" />
          <div className="h-4 w-1/2 rounded bg-border/60" />
          <div className="h-12 rounded bg-border/60" />
          <div className="h-24 rounded bg-border/60" />
        </div>
      </div>
    </div>
  );
}
