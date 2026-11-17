import { describe, it, expect } from 'vitest';
import {
  minutesToLabel,
  labelToMinutes,
  checkAvailability,
  MAX_BOOKING_MINUTES,
} from '@/lib/availability';
import type { Room, Booking } from '@/types';
import { sampleRooms, sampleBookings } from '@/data';

const room: Room = {
  id: 'r1',
  name: 'Test Room',
  building: 'B',
  capacity: 10,
  blocked: false,
};

const noBookings: Booking[] = [];

describe('minutesToLabel', () => {
  it('converts minutes to HH:MM', () => {
    expect(minutesToLabel(0)).toBe('00:00');
    expect(minutesToLabel(540)).toBe('09:00');
    expect(minutesToLabel(600)).toBe('10:00');
    expect(minutesToLabel(1439)).toBe('23:59');
  });

  it('pads single-digit hours and minutes', () => {
    expect(minutesToLabel(65)).toBe('01:05');
  });
});

describe('labelToMinutes', () => {
  it('parses valid labels', () => {
    expect(labelToMinutes('00:00')).toBe(0);
    expect(labelToMinutes('9:00')).toBe(540);
    expect(labelToMinutes('23:59')).toBe(1439);
  });

  it('trims whitespace', () => {
    expect(labelToMinutes('  10:30  ')).toBe(630);
  });

  it('returns null for invalid formats', () => {
    expect(labelToMinutes('')).toBeNull();
    expect(labelToMinutes('abc')).toBeNull();
    expect(labelToMinutes('24:00')).toBeNull();
    expect(labelToMinutes('12:60')).toBeNull();
    expect(labelToMinutes('12:5')).toBeNull();
  });

  it('rejects a time label with embedded whitespace', () => {
    expect(labelToMinutes('10 : 30')).toBeNull();
  });
});

describe('checkAvailability', () => {
  const baseTime = 500;

  it('rejects when no room is selected', () => {
    const result = checkAvailability(600, 660, baseTime, null, noBookings);
    expect(result.ok).toBe(false);
  });

  it('rejects invalid interval bounds', () => {
    const result = checkAvailability(600, 600, baseTime, room, noBookings);
    expect(result.ok).toBe(false);
  });

  it('rejects start not in the future', () => {
    const result = checkAvailability(baseTime, 600, baseTime, room, noBookings);
    expect(result.ok).toBe(false);
  });

  it('rejects a start time strictly in the past', () => {
    const result = checkAvailability(baseTime - 1, 600, baseTime, room, noBookings);
    expect(result.ok).toBe(false);
  });

  it('rejects bookings exceeding the max length', () => {
    const result = checkAvailability(
      510,
      510 + MAX_BOOKING_MINUTES + 10,
      baseTime,
      room,
      noBookings,
    );
    expect(result.ok).toBe(false);
  });

  it('rejects when the room is blocked', () => {
    const blockedRoom: Room = { ...room, blocked: true };
    const result = checkAvailability(600, 660, baseTime, blockedRoom, noBookings);
    expect(result.ok).toBe(false);
  });

  it('rejects overlapping bookings', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    const result = checkAvailability(630, 690, baseTime, room, bookings);
    expect(result.ok).toBe(false);
  });

  it('allows touching endpoints', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    const result = checkAvailability(660, 720, baseTime, room, bookings);
    expect(result.ok).toBe(true);
  });

  it('ignores bookings for other rooms', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r2', start: 600, end: 660, bookedBy: 'X' },
    ];
    const result = checkAvailability(600, 660, baseTime, room, bookings);
    expect(result.ok).toBe(true);
  });

  it('approves a valid booking with no conflicts', () => {
    const result = checkAvailability(600, 660, baseTime, room, noBookings);
    expect(result.ok).toBe(true);
  });

  it('approves a booking at exactly the max length', () => {
    const result = checkAvailability(
      510,
      510 + MAX_BOOKING_MINUTES,
      baseTime,
      room,
      noBookings,
    );
    expect(result.ok).toBe(true);
  });

  it('accepts a valid booking ending exactly at minute 1440', () => {
    const result = checkAvailability(1380, 1440, 540, room, noBookings);
    expect(result.ok).toBe(true);
  });

    it('T01: allows a booking starting when an existing booking ends', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(660, 720, 540, room, bookings).ok).toBe(true);
  });

  it('T02: rejects a booking starting at the current time', () => {
    expect(checkAvailability(540, 600, 540, room, noBookings).ok).toBe(false);
  });

  it('T03: rejects a zero-duration booking', () => {
    expect(checkAvailability(720, 720, 540, room, noBookings).ok).toBe(false);
  });

  it('T04: rejects a reversed interval', () => {
    expect(checkAvailability(750, 720, 540, room, noBookings).ok).toBe(false);
  });

  it('T05: rejects an interval ending beyond minute 1440', () => {
    expect(checkAvailability(1380, 1441, 540, room, noBookings).ok).toBe(false);
  });

  it('T06: allows a booking lasting exactly 120 minutes', () => {
    expect(checkAvailability(720, 840, 540, room, noBookings).ok).toBe(true);
  });

  it('T07: rejects a booking lasting 121 minutes', () => {
    expect(checkAvailability(720, 841, 540, room, noBookings).ok).toBe(false);
  });

  it('T08: allows a booking ending when an existing booking starts', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(570, 600, 540, room, bookings).ok).toBe(true);
  });

  it('T09: rejects a partially overlapping booking', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(630, 690, 540, room, bookings).ok).toBe(false);
  });

  it('T10: rejects a booking containing an existing booking', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(570, 690, 540, room, bookings).ok).toBe(false);
  });

  it('T11: rejects a booking inside an existing booking', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(615, 645, 540, room, bookings).ok).toBe(false);
  });

  it('T12: rejects an identical booking interval', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    expect(checkAvailability(600, 660, 540, room, bookings).ok).toBe(false);
  });

  it('T13: rejects a booking in a blocked room even without conflicts', () => {
    const blockedRoom: Room = { ...room, blocked: true };
    expect(checkAvailability(660, 720, 540, blockedRoom, noBookings).ok).toBe(false);
  });

    it('T14: allows a booking when there are no existing bookings', () => {
    expect(checkAvailability(570, 600, 540, room, noBookings).ok).toBe(true);
  });

  it('NM1: does not modify the original bookings array', () => {
    const bookings: Booking[] = [
      { id: 'b2', roomId: 'r1', start: 900, end: 960, bookedBy: 'Y' },
      { id: 'b1', roomId: 'r1', start: 600, end: 660, bookedBy: 'X' },
    ];
    const snapshot = structuredClone(bookings);
    checkAvailability(700, 760, 540, room, bookings);
    expect(bookings).toEqual(snapshot);
  });

  it('AC5: does not modify the sample rooms or bookings', () => {
    const roomsSnapshot = structuredClone(sampleRooms);
    const bookingsSnapshot = structuredClone(sampleBookings);

    checkAvailability(660, 720, 540, sampleRooms[0], sampleBookings);

    expect(sampleRooms).toEqual(roomsSnapshot);
    expect(sampleBookings).toEqual(bookingsSnapshot);
  });
});