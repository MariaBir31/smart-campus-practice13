import { CheckCircle2, XCircle } from 'lucide-react';
import type { CheckOutcome } from '@/types';

export function ResultBanner({ outcome }: { outcome: CheckOutcome | null }) {
  if (!outcome) return null;

  if (outcome.ok) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 animate-in fade-in slide-in-from-bottom-1 duration-300">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-emerald-800">Available</p>
          <p className="text-sm text-emerald-700">{outcome.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 animate-in fade-in slide-in-from-bottom-1 duration-300">
      <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
      <div>
        <p className="font-semibold text-red-800">Unavailable — {outcome.reason}</p>
        <p className="text-sm text-red-700">{outcome.detail}</p>
      </div>
    </div>
  );
}
