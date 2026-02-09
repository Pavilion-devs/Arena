'use client';

import { getStatusBgColor } from '@/lib/utils';

interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const colorClasses = getStatusBgColor(status);

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-semibold uppercase tracking-wider border ${colorClasses}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'active'
            ? 'bg-arena-green animate-pulse'
            : status === 'eliminated'
            ? 'bg-arena-red'
            : status === 'champion'
            ? 'bg-arena-gold animate-pulse'
            : 'bg-arena-muted'
        }`}
      />
      {status}
    </span>
  );
}
