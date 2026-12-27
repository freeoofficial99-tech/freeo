import type { ItemStatus, RequestStatus } from '@/lib/types';

interface StatusBadgeProps {
  status: ItemStatus | RequestStatus;
  size?: 'sm' | 'md' | 'lg';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-1.5 text-base',
  };

  const statusConfig: Record<ItemStatus | RequestStatus, { bg: string; text: string; label: string }> = {
    available: { bg: 'bg-green-100', text: 'text-green-800', label: 'Available' },
    reserved: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Reserved' },
    passed_on: { bg: 'bg-accent/20', text: 'text-accent', label: 'Given' },
    hidden: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Hidden' },
    pending: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Pending' },
    approved: { bg: 'bg-green-100', text: 'text-green-800', label: 'Approved' },
    waitlisted: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Waitlisted' },
    cancelled: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Cancelled' },
  };

  const config = statusConfig[status];

  return (
    <span
      className={`inline-block rounded-full font-semibold ${config.bg} ${config.text} ${sizeClasses[size]}`}
    >
      {config.label}
    </span>
  );
}
