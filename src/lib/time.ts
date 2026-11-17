import { labelToMinutes } from '@/lib/availability';

/**
 * Parse the reference "current time" label into minutes since midnight.
 * Returns null for an empty or malformed label so callers can surface
 * an error instead of silently defaulting to midnight (AC1).
 */
export function parseReferenceTime(label: string): number | null {
  return labelToMinutes(label);
}

export function parseTimeRange(
  startLabel: string,
  endLabel: string,
): { start: number; end: number } | null {
  const start = labelToMinutes(startLabel);
  const end = labelToMinutes(endLabel);
  if (start == null || end == null) return null;
  return { start, end };
}
