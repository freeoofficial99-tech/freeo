import type { ItemStatus, RequestStatus } from '@/lib/types';

interface StatusBadgeProps {
  status: ItemStatus | RequestStatus;
  size?: 'sm' | 'md';
}

const STATUS: Record<ItemStatus | RequestStatus, { color: string; label: string }> = {
  available: { color: 'bg-hero text-primary-hover', label: 'Available' },
  reserved: { color: 'bg-amber-100 text-amber-900', label: 'Reserved' },
  passed_on: { color: 'bg-[#F4EEE8] text-accent-ink', label: 'Given' },
  hidden: { color: 'bg-gray-100 text-gray-800', label: 'Hidden' },
  pending: { color: 'bg-amber-100 text-amber-900', label: 'Pending' },
  approved: { color: 'bg-hero text-primary-hover', label: 'Approved' },
  waitlisted: { color: 'bg-[#F4EEE8] text-accent-ink', label: 'Waitlisted' },
  cancelled: { color: 'bg-gray-100 text-gray-800', label: 'Cancelled' },
};

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const { color, label } = STATUS[status];
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${color} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      {label}
    </span>
  );
}
