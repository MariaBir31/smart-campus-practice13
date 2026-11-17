import type { Room, Booking, CheckOutcome } from '@/types';

export const MINUTES_PER_DAY = 1440;
export const MAX_BOOKING_MINUTES = 120;

export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function labelToMinutes(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(label.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function overlaps(existing: Booking, start: number, end: number): boolean {
  // Touching endpoints are allowed: [a,b) and [b,c) do not overlap.
return existing.start < end && start < existing.end;
}

export function checkAvailability(
  start: number,
  end: number,
  currentTime: number,
  room: Room | null,
  bookings: Booking[]
): CheckOutcome {
  if (!room) {
    return { ok: false, reason: 'No room selected', detail: 'Please choose a room to check.' };
  }

  // AC1: valid interval bounds and start after current time.
  if (!(start >= 0 && end <= MINUTES_PER_DAY && start < end)) {
    return {
      ok: false,
      reason: 'Invalid time interval',
      detail: 'Start must be earlier than end, and both within 00:00–24:00.',
    };
  }
  if (start <= currentTime) {
    return {
      ok: false,
      reason: 'Start must be in the future',
      detail: `The selected start time must be after the current time (${minutesToLabel(currentTime)}).`,
    };
  }

  // AC2: booking length limit.
  if (end - start > MAX_BOOKING_MINUTES) {
    return {
      ok: false,
      reason: 'Booking too long',
      detail: `Bookings cannot exceed ${MAX_BOOKING_MINUTES} minutes. This one is ${end - start} minutes.`,
    };
  }

  // AC3: blocked room.
  if (room.blocked) {
    return {
      ok: false,
      reason: 'Room is blocked',
      detail: `${room.name} is currently unavailable for booking.`,
    };
  }

  // AC4: overlap with existing bookings (touching endpoints allowed).
  const roomBookings = bookings.filter((b) => b.roomId === room.id);
  const conflict = roomBookings.find((b) => overlaps(b, start, end));
  if (conflict) {
    return {
      ok: false,
      reason: 'Time slot already booked',
      detail: `Conflicts with "${conflict.bookedBy}" (${minutesToLabel(conflict.start)}–${minutesToLabel(conflict.end)}).`,
    };
  }

  return {
    ok: true,
    message: `${room.name} is available from ${minutesToLabel(start)} to ${minutesToLabel(end)}.`,
  };
}
