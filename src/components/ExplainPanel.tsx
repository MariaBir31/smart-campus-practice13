import { Loader2, Sparkles, Info } from 'lucide-react';
import type { DemoMode } from '@/lib/llmAdapter';

interface ExplainPanelProps {
  disabled: boolean;
  loading: boolean;
  explanation: string | null;
  isFallback: boolean;
  question: string;
  onQuestionChange: (q: string) => void;
  questionError: string | null;
  onExplain: () => void;
  demoMode: DemoMode;
  onDemoModeChange: (m: DemoMode) => void;
}

const DEMO_MODES: DemoMode[] = ['ok', 'timeout', 'error', 'no-key'];

export function ExplainPanel({
  disabled,
  loading,
  explanation,
  isFallback,
  question,
  onQuestionChange,
  questionError,
  onExplain,
  demoMode,
  onDemoModeChange,
}: ExplainPanelProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Sparkles className="h-4 w-4 text-teal-600" /> Explain availability
      </h2>

      <label className="block text-xs font-medium text-slate-500">
        Optional student question (max 200 characters)
      </label>
      <textarea
        value={question}
        onChange={(e) => onQuestionChange(e.target.value)}
        rows={2}
        maxLength={220}
        placeholder="e.g. Why can't I book this slot?"
        className="mt-1 w-full resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
      />
      {questionError && (
        <p className="mt-1 text-xs font-medium text-red-600">{questionError}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onExplain}
          disabled={disabled || loading}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loading ? 'Explaining…' : 'Explain availability'}
        </button>

        <label className="flex items-center gap-2 text-xs text-slate-500">
          Demo: simulate AI response
          <select
            value={demoMode}
            onChange={(e) => onDemoModeChange(e.target.value as DemoMode)}
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 outline-none focus:border-teal-500"
          >
            {DEMO_MODES.map((m) => (
              <option key={m} value={m}>
                {m === 'ok'
                  ? 'OK'
                  : m === 'no-key'
                    ? 'No API key'
                    : m.charAt(0).toUpperCase() + m.slice(1)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        The availability check above stays authoritative. This panel only rephrases its result.
      </p>

      {explanation && (
        <div className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
                  AI-generated explanation (mock) - not a booking confirmation
                </p>
                <p className="mt-1 text-sm text-teal-900">{explanation}</p>
                {isFallback && (
                  <p className="mt-2 text-xs text-amber-700">
                    The simulated AI response was unavailable, so a deterministic fallback is shown.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
