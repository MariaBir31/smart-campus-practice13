import { Lock, Users, MapPin } from 'lucide-react';
import type { Room } from '@/types';

interface RoomSelectorProps {
  rooms: Room[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function RoomSelector({ rooms, selectedId, onSelect }: RoomSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {rooms.map((room) => {
        const selected = room.id === selectedId;
        return (
          <button
            key={room.id}
            type="button"
            onClick={() => onSelect(room.id)}
            className={[
              'text-left rounded-xl border p-4 transition-all duration-200',
              selected
                ? 'border-teal-500 bg-teal-50 ring-2 ring-teal-200'
                : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50',
              room.blocked ? 'opacity-70' : '',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-800">{room.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {room.building}
                </p>
              </div>
              {room.blocked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                  <Lock className="h-3 w-3" /> Blocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Open
                </span>
              )}
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs text-slate-400">
              <Users className="h-3.5 w-3.5" /> Capacity {room.capacity}
            </p>
          </button>
        );
      })}
    </div>
  );
}
