import type { Room, Booking } from '@/types';

export const sampleRooms: Room[] = [
  { id: 'r1', name: 'Lincoln 101', building: 'Lincoln Hall', capacity: 40, blocked: false },
  { id: 'r2', name: 'Tesla 220', building: 'Tesla Building', capacity: 24, blocked: false },
  { id: 'r3', name: 'Curie 305', building: 'Curie Lab', capacity: 16, blocked: true },
  { id: 'r4', name: 'Da Vinci 110', building: 'Da Vinci Wing', capacity: 60, blocked: false },
  { id: 'r5', name: 'Hopper 410', building: 'Hopper Center', capacity: 12, blocked: false },
];

export const sampleBookings: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, bookedBy: 'Intro to Robotics' },
  { id: 'b2', roomId: 'r1', start: 780, end: 840, bookedBy: 'Faculty Meeting' },
  { id: 'b3', roomId: 'r1', start: 1020, end: 1080, bookedBy: 'Study Group' },
  { id: 'b4', roomId: 'r2', start: 600, end: 660, bookedBy: 'Quantum Lab' },
  { id: 'b5', roomId: 'r2', start: 900, end: 960, bookedBy: 'AI Seminar' },
  { id: 'b6', roomId: 'r4', start: 510, end: 570, bookedBy: 'Open Lecture' },
  { id: 'b7', roomId: 'r4', start: 840, end: 900, bookedBy: 'Capstone Review' },
  { id: 'b8', roomId: 'r5', start: 720, end: 780, bookedBy: 'Team Sync' },
];
