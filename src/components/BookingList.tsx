import { CalendarDays } from 'lucide-react';
import type { Booking } from '@/types';
import { minutesToLabel } from '@/lib/availability';

export function BookingList({ bookings }: { bookings: Booking[] }) {
  if (bookings.length === 0) {
    return (
      <p className="text-sm text-slate-400">No existing bookings for this room.</p>
    );
  }

  const sorted = [...bookings].sort((a, b) => a.start - b.start);

  return (
    <ul className="space-y-2">
      {sorted.map((b) => (
        <li
          key={b.id}
          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2"
        >
          <span className="flex items-center gap-2 text-sm text-slate-700">
            <CalendarDays className="h-4 w-4 text-teal-600" />
            {b.bookedBy}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {minutesToLabel(b.start)} – {minutesToLabel(b.end)}
          </span>
        </li>
      ))}
    </ul>
  );
}
