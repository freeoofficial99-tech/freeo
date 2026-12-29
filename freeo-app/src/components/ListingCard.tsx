import Link from 'next/link';
import type { Item } from '@/lib/types';
import { getRelativeTime } from '@/lib/utils';
import ItemPhoto from './ItemPhoto';
import StatusBadge from './StatusBadge';

export default function ListingCard({ item }: { item: Item }) {
  return (
    <Link
      href={`/item/${item.short_code || item.id}`}
      className="card group flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-hero">
        <ItemPhoto src={item.images?.[0]} alt="" sizes="(max-width: 768px) 50vw, 25vw" />
        <span className="absolute bottom-2 left-2 rounded bg-primary px-2 py-1 text-xs font-bold text-white">FREE</span>
        {/* Available is the norm, so only the exceptions are marked. */}
        {item.status !== 'available' && (
          <span className="absolute right-2 top-2"><StatusBadge status={item.status} size="sm" /></span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 font-semibold leading-snug group-hover:text-primary">{item.title}</h3>
        <p className="mt-1 text-sm text-text-muted">{item.condition.split(' / ')[0]}</p>
        <p className="mt-auto pt-2 text-xs text-text-muted">
          <span className="line-clamp-1">{item.locality}</span>
          {getRelativeTime(item.created_at)}
        </p>
      </div>
    </Link>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden" aria-hidden>
      <div className="aspect-[4/3] bg-border/60" />
      <div className="space-y-2 p-3">
        <div className="h-4 w-4/5 rounded bg-border/60" />
        <div className="h-3 w-1/2 rounded bg-border/60" />
        <div className="h-3 w-2/3 rounded bg-border/60" />
      </div>
    </div>
  );
}
