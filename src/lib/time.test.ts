import { describe, it, expect } from 'vitest';
import { parseTimeRange, parseReferenceTime } from '@/lib/time';

describe('parseTimeRange', () => {
  it('parses valid start and end labels', () => {
    expect(parseTimeRange('09:00', '10:30')).toEqual({ start: 540, end: 630 });
  });

  it('returns null for empty labels', () => {
    expect(parseTimeRange('', '')).toBeNull();
    expect(parseTimeRange('09:00', '')).toBeNull();
    expect(parseTimeRange('', '10:00')).toBeNull();
  });

  it('returns null for malformed labels', () => {
    expect(parseTimeRange('9am', '10:00')).toBeNull();
    expect(parseTimeRange('09:00', '10:60')).toBeNull();
    expect(parseTimeRange('09 : 00', '10:00')).toBeNull();
  });
});

describe('parseReferenceTime', () => {
  it('returns null for an empty label', () => {
    expect(parseReferenceTime('')).toBeNull();
  });

  it('returns null for a malformed label', () => {
    expect(parseReferenceTime('noon')).toBeNull();
  });

  it('returns minutes for a valid label', () => {
    expect(parseReferenceTime('09:30')).toBe(570);
  });
});
