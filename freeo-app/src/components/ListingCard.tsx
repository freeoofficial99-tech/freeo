import Link from 'next/link';
import Image from 'next/image';
import type { Item } from '@/lib/types';
import { getRelativeTime } from '@/lib/utils';
import StatusBadge from './StatusBadge';

interface ListingCardProps {
  item: Item;
}

export default function ListingCard({ item }: ListingCardProps) {
  const imageUrl = item.images && item.images.length > 0 ? item.images[0] : 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&h=600&fit=crop';

  // Use short_code if available, fallback to id for backward compatibility
  const itemUrl = item.short_code || item.id;

  return (
    <Link href={`/item/${itemUrl}`} className="group block">
      <div className="bg-card rounded-lg shadow-sm border border-border hover:shadow-lg transition-all duration-200 overflow-hidden h-full">
        {/* Image */}
        <div className="relative w-full aspect-[4/3] bg-gray-100 overflow-hidden">
          <Image
            src={imageUrl}
            alt={item.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            unoptimized
          />
          {/* Status Badge - Top Right */}
          <div className="absolute top-2 right-2">
            <StatusBadge status={item.status} size="sm" />
          </div>
          {/* FREE Badge - Bottom Right */}
          <div className="absolute bottom-2 right-2 bg-primary text-white px-2 py-1 rounded text-xs font-bold">
            FREE
          </div>
        </div>

        {/* Content */}
        <div className="p-3">
          {/* Condition Badge */}
          <div className="mb-2">
            <span className="inline-block bg-accent/20 text-accent px-2 py-0.5 rounded text-xs font-medium">
              {item.condition}
            </span>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-text-primary mb-1 line-clamp-1 group-hover:text-primary transition-colors">
            {item.title}
          </h3>

          {/* Location & Time */}
          <p className="text-sm text-text-muted">
            {item.locality} • {getRelativeTime(item.created_at)}
          </p>
        </div>
      </div>
    </Link>
  );
}
