import { useMemo, useRef, useState } from 'react';
import { Clock, DoorOpen, Search } from 'lucide-react';
import { sampleRooms, sampleBookings } from '@/data';
import { checkAvailability, MINUTES_PER_DAY } from '@/lib/availability';
import { parseTimeRange, parseReferenceTime } from '@/lib/time';
import { RoomSelector } from '@/components/RoomSelector';
import { TimeField } from '@/components/TimeField';
import { ResultBanner } from '@/components/ResultBanner';
import { BookingList } from '@/components/BookingList';
import { Timeline } from '@/components/Timeline';
import { ExplainPanel } from '@/components/ExplainPanel';
import {
  toExplainInput,
  validateExplainInput,
  validateQuestion,
  buildPrompt,
  validateExplanation,
  deterministicFallback,
  createRequestGuard,
} from '@/lib/explain';
import { MockAdapter, explainWithTimeout, type DemoMode } from '@/lib/llmAdapter';
import type { CheckOutcome } from '@/types';

function nowToLabel(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function App() {
  const nowLabel = nowToLabel(new Date());
  const [currentTimeLabel, setCurrentTimeLabel] = useState(nowLabel);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>('r1');
  const [startLabel, setStartLabel] = useState('');
  const [endLabel, setEndLabel] = useState('');
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  const [checkedContext, setCheckedContext] = useState<{
    roomLabel: string;
    start: string;
    end: string;
  } | null>(null);
  const [question, setQuestion] = useState('');
  const [demoMode, setDemoMode] = useState<DemoMode>('ok');
  const [explainLoading, setExplainLoading] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isFallback, setIsFallback] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);
  const explainGuard = useRef(createRequestGuard()).current;

  const selectedRoom = useMemo(
    () => sampleRooms.find((r) => r.id === selectedRoomId) ?? null,
    [selectedRoomId]
  );

  const roomBookings = useMemo(
    () => sampleBookings.filter((b) => b.roomId === selectedRoomId),
    [selectedRoomId]
  );

  const candidate = useMemo(() => {
    const range = parseTimeRange(startLabel, endLabel);
    if (!range) return null;
    if (range.start < 0 || range.end > MINUTES_PER_DAY || range.start >= range.end) return null;
    return range;
  }, [startLabel, endLabel]);

  function handleCheck() {
    explainGuard.next();
    setExplanation(null);
    setIsFallback(false);
    setQuestionError(null);
    setExplainLoading(false);

    const refTime = parseReferenceTime(currentTimeLabel);
    if (refTime == null) {
      setOutcome({
        ok: false,
        reason: 'Invalid current time',
        detail: 'Enter the current reference time as HH:MM.',
      });
      setCheckedContext({
        roomLabel: selectedRoom?.name ?? '',
        start: startLabel,
        end: endLabel,
      });
      return;
    }
    const range = parseTimeRange(startLabel, endLabel);
    if (!range) {
      setOutcome({
        ok: false,
        reason: 'Invalid time format',
        detail: 'Enter start and end times as HH:MM.',
      });
      setCheckedContext({
        roomLabel: selectedRoom?.name ?? '',
        start: startLabel,
        end: endLabel,
      });
      return;
    }
    setOutcome(checkAvailability(range.start, range.end, refTime, selectedRoom, sampleBookings));
    setCheckedContext({
      roomLabel: selectedRoom?.name ?? '',
      start: startLabel,
      end: endLabel,
    });
  }

  async function handleExplain() {
    if (!outcome || !checkedContext) return;
    const qCheck = validateQuestion(question);
    if (!qCheck.ok) {
      setQuestionError(qCheck.error);
      setExplanation(null);
      setIsFallback(false);
      return;
    }
    setQuestionError(null);

    const explainId = explainGuard.next();
    setExplainLoading(true);

    const input = toExplainInput(outcome, checkedContext);

    const inputCheck = validateExplainInput(input);
    if (!inputCheck.ok) {
      if (explainGuard.isLatest(explainId)) {
        setExplanation(deterministicFallback(input));
        setIsFallback(true);
        setExplainLoading(false);
      }
      return;
    }

    const prompt = buildPrompt(input, question);

    try {
      const result = await explainWithTimeout(new MockAdapter(demoMode), prompt);
      if (!explainGuard.isLatest(explainId)) return;
      const outCheck = validateExplanation(result, input);
      if (outCheck.ok) {
        setExplanation((result as { explanation: string }).explanation);
        setIsFallback(false);
      } else {
        setExplanation(deterministicFallback(input));
        setIsFallback(true);
      }
    } catch {
      if (!explainGuard.isLatest(explainId)) return;
      setExplanation(deterministicFallback(input));
      setIsFallback(true);
    } finally {
      if (explainGuard.isLatest(explainId)) {
        setExplainLoading(false);
      }
    }
  }

  function handleReset() {
    explainGuard.next();
    setStartLabel('');
    setEndLabel('');
    setOutcome(null);
    setCheckedContext(null);
    setExplanation(null);
    setIsFallback(false);
    setQuestionError(null);
    setExplainLoading(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <div className="flex items-center gap-2 text-teal-600">
            <DoorOpen className="h-6 w-6" />
            <span className="text-sm font-semibold uppercase tracking-wide">Campus Facilities</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Smart Campus Room Availability Checker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Check whether a room is free for your requested time slot. Existing bookings are never modified.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Left: inputs */}
          <section className="lg:col-span-3 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Clock className="h-4 w-4 text-teal-600" /> Current time (reference)
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="time"
                  value={currentTimeLabel}
                  onChange={(e) => setCurrentTimeLabel(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                />
                <button
                  type="button"
                  onClick={() => setCurrentTimeLabel(nowToLabel(new Date()))}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
                >
                  Use live time
                </button>
                <span className="text-xs text-slate-400">
                  The candidate start must be after this time.
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Select a room</h2>
              <RoomSelector rooms={sampleRooms} selectedId={selectedRoomId} onSelect={setSelectedRoomId} />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Requested time slot</h2>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <TimeField
                  label="Start time"
                  value={startLabel}
                  onChange={setStartLabel}
                  hint="Must be after current time."
                />
                <TimeField
                  label="End time"
                  value={endLabel}
                  onChange={setEndLabel}
                  hint="Max 120 minutes after start."
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleCheck}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.98]"
                >
                  <Search className="h-4 w-4" /> Check availability
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>

              {outcome && (
                <div className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <ResultBanner outcome={outcome} />
                </div>
              )}

              <div className="mt-6">
                <ExplainPanel
                  disabled={!outcome}
                  loading={explainLoading}
                  explanation={explanation}
                  isFallback={isFallback}
                  question={question}
                  onQuestionChange={setQuestion}
                  questionError={questionError}
                  onExplain={handleExplain}
                  demoMode={demoMode}
                  onDemoModeChange={setDemoMode}
                />
              </div>
            </div>
          </section>

          {/* Right: room detail + schedule */}
          <aside className="lg:col-span-2 space-y-6">
            {selectedRoom && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-700">Selected room</h2>
                <p className="mt-1 text-lg font-bold text-slate-900">{selectedRoom.name}</p>
                <p className="text-sm text-slate-500">
                  {selectedRoom.building} · Capacity {selectedRoom.capacity}
                </p>
                <p className="mt-2 text-sm">
                  Status:{' '}
                  {selectedRoom.blocked ? (
                    <span className="font-semibold text-red-600">Blocked</span>
                  ) : (
                    <span className="font-semibold text-emerald-600">Open for booking</span>
                  )}
                </p>
              </div>
            )}

            <Timeline bookings={roomBookings} candidate={candidate} />

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">Existing bookings</h2>
              <BookingList bookings={roomBookings} />
            </div>
          </aside>
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Fictional sample data · Availability check only — no bookings are created or changed.
        </footer>
      </div>
    </div>
  );
}

export default App;
