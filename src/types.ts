export interface Room {
  id: string;
  name: string;
  building: string;
  capacity: number;
  blocked: boolean;
}

export interface Booking {
  id: string;
  roomId: string;
  start: number; // minutes since midnight
  end: number; // minutes since midnight
  bookedBy: string;
}

export type CheckOutcome =
  | { ok: true; message: string }
  | { ok: false; reason: string; detail: string };
