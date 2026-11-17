import { minutesToLabel } from '@/lib/availability';
import type { Booking } from '@/types';

interface TimelineProps {
  bookings: Booking[];
  candidate: { start: number; end: number } | null;
}

export function Timeline({ bookings, candidate }: TimelineProps) {
  const START = 8 * 60; // 08:00
  const END = 22 * 60; // 22:00
  const span = END - START;

  function pos(min: number): number {
    return ((Math.max(START, Math.min(END, min)) - START) / span) * 100;
  }

  const marks = [8, 10, 12, 14, 16, 18, 20, 22].map((h) => h * 60);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-400">
        Today’s schedule (08:00 – 22:00)
      </p>
      <div className="relative h-12 rounded-lg bg-slate-100">
        {bookings.map((b) => (
          <div
            key={b.id}
            className="absolute top-1 bottom-1 rounded bg-slate-400"
            style={{ left: `${pos(b.start)}%`, width: `${pos(b.end) - pos(b.start)}%` }}
            title={`${b.bookedBy} ${minutesToLabel(b.start)}–${minutesToLabel(b.end)}`}
          />
        ))}
        {candidate && (
          <div
            className="absolute top-0 bottom-0 rounded border-2 border-dashed border-teal-500 bg-teal-200/50"
            style={{ left: `${pos(candidate.start)}%`, width: `${pos(candidate.end) - pos(candidate.start)}%` }}
            title={`Candidate ${minutesToLabel(candidate.start)}–${minutesToLabel(candidate.end)}`}
          />
        )}
        {marks.map((m) => (
          <div key={m} className="absolute top-0 bottom-0 border-l border-slate-200" style={{ left: `${pos(m)}%` }} />
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[10px] text-slate-400">
        {marks.map((m) => (
          <span key={m} className="absolute -translate-x-1/2" style={{ left: `${pos(m)}%` }}>
            {minutesToLabel(m)}
          </span>
        ))}
      </div>
    </div>
  );
}
