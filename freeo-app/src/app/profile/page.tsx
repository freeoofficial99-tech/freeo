'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Pencil, Trash2 } from 'lucide-react';
import { auth, profiles, items, requests } from '@/lib/data';
import type { Profile, Item, Request } from '@/lib/types';
import Dialog, { ConfirmDialog } from '@/components/Dialog';
import Field from '@/components/Field';
import ItemPhoto from '@/components/ItemPhoto';
import StatusBadge from '@/components/StatusBadge';
import { errorText, toast } from '@/components/Toaster';
import { getRelativeTime, isValidPhone } from '@/lib/utils';

interface PageData {
  user: Profile;
  posts: Item[];
  asked: Request[];
}

async function loadPage(): Promise<PageData | null> {
  const userId = await auth.getCurrentUser();
  if (!userId) return null;
  const [user, posts, asked] = await Promise.all([
    profiles.getProfile(userId),
    items.getByGiverId(userId),
    requests.getByRequesterId(userId),
  ]);
  return user && { user, posts, asked };
}

const NEXT_STEP: Partial<Record<Request['status'], string>> = {
  approved: 'Accepted. Open it for contact details.',
  pending: 'Waiting for the giver.',
  waitlisted: 'Someone else was accepted first.',
};

export default function ProfilePage() {
  const router = useRouter();
  const [data, setData] = useState<PageData | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<'giving' | 'taking'>('giving');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    loadPage().then(
      (loaded) => {
        if (!current) return;
        if (loaded) setData(loaded);
        else router.replace('/auth?next=/profile');
      },
      () => current && setFailed(true)
    );
    return () => {
      current = false;
    };
  }, [router]);

  if (failed) {
    return (
      <div className="px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your profile couldn&apos;t be loaded</h1>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-6">Try again</button>
      </div>
    );
  }
  if (!data) {
    return (
      <div role="status" aria-label="Loading profile" className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-8 sm:px-6">
        <div className="h-36 rounded-xl bg-border/60" />
        <div className="h-24 rounded-xl bg-border/60" />
        <div className="h-24 rounded-xl bg-border/60" />
      </div>
    );
  }

  const { user, posts, asked } = data;

  async function deleteItem(item: Item) {
    setBusy(true);
    try {
      await items.delete(item.id);
      setData(await loadPage());
      setDeleting(null);
      toast('Listing deleted.');
    } catch (error) {
      toast(errorText(error), 'error');
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{user.name}</h1>
          <p className="mt-1 text-text-muted">
            {user.locality || 'No area set'} · Member since{' '}
            {new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="btn btn-quiet">
          <Pencil className="size-4" aria-hidden />
          Edit profile
        </button>
      </section>

      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-hero p-4 sm:p-5">
        <div className="flex flex-col-reverse">
          <dt className="text-text-muted">Items Given</dt>
          <dd className="text-3xl font-bold text-primary">{user.items_passed_on}</dd>
        </div>
        <div className="flex flex-col-reverse">
          <dt className="text-text-muted">Items Received</dt>
          <dd className="text-3xl font-bold text-primary">{user.items_received}</dd>
        </div>
      </dl>

      <div className="mb-4 mt-8 flex border-b border-border">
        {([['giving', `Giving (${posts.length})`], ['taking', `Taking (${asked.length})`]] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px min-h-12 flex-1 border-b-2 font-semibold ${
              tab === key ? 'border-primary text-primary' : 'border-transparent text-text-muted hover:text-text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'giving' &&
        (posts.length === 0 ? (
          <Empty text="Have something you no longer use?" href="/post" action="Post your first item" />
        ) : (
          <ul className="space-y-3">
            {posts.map((item) => (
              <Row
                key={item.id}
                item={item}
                status={item.status}
                date={item.created_at}
                note={item.status === 'available' || item.status === 'reserved' ? 'Open to see requests.' : undefined}
              >
                <button
                  type="button"
                  onClick={() => setDeleting(item)}
                  aria-label={`Delete ${item.title}`}
                  className="flex size-11 shrink-0 items-center justify-center self-center rounded-lg text-text-muted hover:bg-background hover:text-danger"
                >
                  <Trash2 className="size-5" />
                </button>
              </Row>
            ))}
          </ul>
        ))}

      {tab === 'taking' &&
        (asked.length === 0 ? (
          <Empty text="You haven't asked for anything yet." href="/" action="Browse free items" />
        ) : (
          <ul className="space-y-3">
            {asked.map(
              (request) =>
                request.item && (
                  <Row
                    key={request.id}
                    item={request.item}
                    status={request.item.status === 'passed_on' ? 'passed_on' : request.status}
                    date={request.created_at}
                    note={request.item.status === 'passed_on' ? undefined : NEXT_STEP[request.status]}
                  />
                )
            )}
          </ul>
        ))}

      {editing && (
        <EditDialog
          user={user}
          onClose={() => setEditing(false)}
          onSaved={async () => {
            setData(await loadPage());
            setEditing(false);
            toast('Profile saved.');
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this listing?"
          confirmLabel="Delete listing"
          danger
          busy={busy}
          onClose={() => setDeleting(null)}
          onConfirm={() => deleteItem(deleting)}
        >
          “{deleting.title}”, its photos and its requests will be removed for good.
        </ConfirmDialog>
      )}
    </div>
  );
}

function Row({ item, status, date, note, children }: {
  item: Item; status: Item['status'] | Request['status']; date: string; note?: string; children?: React.ReactNode;
}) {
  return (
    <li className="card flex gap-2 p-3">
      <Link href={`/item/${item.short_code || item.id}`} className="group flex min-w-0 flex-1 gap-3">
        <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-hero sm:size-24">
          <ItemPhoto src={item.images?.[0]} alt="" sizes="96px" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
            <StatusBadge status={status} size="sm" />
            {getRelativeTime(date)}
          </span>
          <span className="mt-1 line-clamp-2 font-semibold leading-snug group-hover:text-primary">{item.title}</span>
          {note && <span className="mt-1 block text-sm text-text-muted">{note}</span>}
        </span>
      </Link>
      {children}
    </li>
  );
}

function Empty({ text, href, action }: { text: string; href: string; action: string }) {
  return (
    <div className="py-10 text-center">
      <p className="mb-4 text-text-muted">{text}</p>
      <Link href={href} className="btn btn-primary">{action}</Link>
    </div>
  );
}

function EditDialog({ user, onClose, onSaved }: { user: Profile; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(user.name);
  const [locality, setLocality] = useState(user.locality ?? '');
  const [phone, setPhone] = useState(user.phone_private ?? '');
  const [sms, setSms] = useState(!!user.sms_notifications);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const found = {
      name: name.trim() ? undefined : 'Enter your name.',
      phone: !phone.trim() || isValidPhone(phone) ? undefined : 'Enter a 10-digit mobile number.',
    };
    setErrors(found);
    if (found.name || found.phone) return;
    setBusy(true);
    try {
      await profiles.updateProfile(user.id, {
        name: name.trim(),
        locality: locality.trim() || null,
        phone_private: phone.trim() || null,
        sms_notifications: sms,
      });
      await onSaved();
    } catch (error) {
      setErrors({ form: errorText(error) });
      setBusy(false);
    }
  }

  return (
    <Dialog title="Edit profile" onClose={onClose}>
      <form onSubmit={save} noValidate className="space-y-4">
        <Field label="Name" error={errors.name}>
          {(props) => <input {...props} type="text" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Area" optional hint="Neighbourhood and city, like KR Puram, Bengaluru.">
          {(props) => <input {...props} type="text" maxLength={120} value={locality} onChange={(e) => setLocality(e.target.value)} />}
        </Field>
        <Field label="Phone / WhatsApp" optional hint="Shown only to someone you accept." error={errors.phone}>
          {(props) => <input {...props} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={sms} onChange={(e) => setSms(e.target.checked)} className="mt-1 size-5 accent-primary" />
          <span>
            Text me about requests
            <span className="block text-sm text-text-muted">Text messages aren&apos;t available yet. We&apos;ll remember your choice.</span>
          </span>
        </label>
        {errors.form && <p role="alert" className="text-danger">{errors.form}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </Dialog>
  );
}
