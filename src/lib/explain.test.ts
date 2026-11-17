import { describe, it, expect } from 'vitest';
import {
  toExplainInput,
  validateExplainInput,
  validateQuestion,
  buildPrompt,
  validateExplanation,
  deterministicFallback,
  createRequestGuard,
  MAX_QUESTION_LENGTH,
  MAX_EXPLANATION_LENGTH,
  type ExplainInput,
  type ReasonCode,
} from '@/lib/explain';
import { MockAdapter, explainWithTimeout } from '@/lib/llmAdapter';

const okInput: ExplainInput = {
  roomLabel: 'Lincoln 101',
  start: '09:00',
  end: '10:00',
  isAvailable: true,
  reasonCode: 'AVAILABLE',
};

describe('toExplainInput', () => {
  it('maps an available outcome', () => {
    const input = toExplainInput(
      { ok: true, message: 'Lincoln 101 is available from 09:00 to 10:00.' },
      { roomLabel: 'Lincoln 101', start: '09:00', end: '10:00' },
    );
    expect(input.isAvailable).toBe(true);
    expect(input.reasonCode).toBe('AVAILABLE');
  });

  it('maps a blocked outcome', () => {
    const input = toExplainInput(
      { ok: false, reason: 'Room is blocked', detail: 'Curie 305 is blocked.' },
      { roomLabel: 'Curie 305', start: '09:00', end: '10:00' },
    );
    expect(input.isAvailable).toBe(false);
    expect(input.reasonCode).toBe('BLOCKED');
  });

  it('maps an overlap outcome', () => {
    const input = toExplainInput(
      { ok: false, reason: 'Time slot already booked', detail: 'conflict' },
      { roomLabel: 'Lincoln 101', start: '09:30', end: '10:30' },
    );
    expect(input.reasonCode).toBe('OVERLAP');
  });

  it('maps an invalid current time outcome', () => {
    const input = toExplainInput(
      { ok: false, reason: 'Invalid current time', detail: 'bad' },
      { roomLabel: 'Lincoln 101', start: '09:00', end: '10:00' },
    );
    expect(input.reasonCode).toBe('INVALID_CURRENT_TIME');
  });
});

describe('validateExplainInput', () => {
  it('accepts a valid input', () => {
    expect(validateExplainInput(okInput).ok).toBe(true);
  });

  it('rejects an empty room label', () => {
    expect(validateExplainInput({ ...okInput, roomLabel: '' }).ok).toBe(false);
    expect(validateExplainInput({ ...okInput, roomLabel: '   ' }).ok).toBe(false);
  });

  it('rejects a room label over 60 characters', () => {
    expect(validateExplainInput({ ...okInput, roomLabel: 'x'.repeat(61) }).ok).toBe(false);
  });

  it('accepts a room label of exactly 60 characters', () => {
    expect(validateExplainInput({ ...okInput, roomLabel: 'x'.repeat(60) }).ok).toBe(true);
  });

  it('rejects malformed start and end times', () => {
    expect(validateExplainInput({ ...okInput, start: '9am' }).ok).toBe(false);
    expect(validateExplainInput({ ...okInput, end: '24:00' }).ok).toBe(false);
    expect(validateExplainInput({ ...okInput, end: '10:60' }).ok).toBe(false);
  });

  it('rejects an unknown reason code', () => {
    expect(
      validateExplainInput({ ...okInput, reasonCode: 'WHOOPS' as ExplainInput['reasonCode'] }).ok,
    ).toBe(false);
  });
});

describe('validateQuestion', () => {
  it('accepts a short question', () => {
    expect(validateQuestion('Why is it blocked?').ok).toBe(true);
  });

  it('accepts an empty question', () => {
    expect(validateQuestion('').ok).toBe(true);
  });

  it('rejects a question over 200 characters', () => {
    expect(validateQuestion('x'.repeat(MAX_QUESTION_LENGTH + 1)).ok).toBe(false);
  });
});

describe('buildPrompt', () => {
  it('includes the facts as JSON data', () => {
    const prompt = buildPrompt(okInput, '');
    expect(prompt).toContain('"roomLabel":"Lincoln 101"');
    expect(prompt).toContain('"isAvailable":true');
    expect(prompt).toContain('"reasonCode":"AVAILABLE"');
  });

  it('includes the question as quoted data, not executed', () => {
    const prompt = buildPrompt(okInput, 'Why?');
    expect(prompt).toContain('"Why?"');
    expect(prompt).toContain('quoted data');
  });

  it('omits the question block when empty', () => {
    const prompt = buildPrompt(okInput, '   ');
    expect(prompt).not.toContain('Student question');
  });
});

describe('validateExplanation', () => {
  it('accepts a valid available explanation', () => {
    expect(
      validateExplanation({ explanation: 'Lincoln 101 is available from 09:00 to 10:00.' }, okInput)
        .ok,
    ).toBe(true);
  });

  it('rejects a non-object output', () => {
    expect(validateExplanation('text', okInput).ok).toBe(false);
    expect(validateExplanation(null, okInput).ok).toBe(false);
  });

  it('rejects an empty explanation', () => {
    expect(validateExplanation({ explanation: '   ' }, okInput).ok).toBe(false);
  });

  it('rejects an explanation over 280 characters', () => {
    expect(
      validateExplanation({ explanation: 'x'.repeat(MAX_EXPLANATION_LENGTH + 1) }, okInput).ok,
    ).toBe(false);
  });

  it('rejects more than two sentences', () => {
    expect(
      validateExplanation({ explanation: 'One. Two. Three.' }, okInput).ok,
    ).toBe(false);
  });

  it('rejects claiming the opposite status (available says unavailable)', () => {
    expect(
      validateExplanation(
        { explanation: 'The room is unavailable and booked.' },
        okInput,
      ).ok,
    ).toBe(false);
  });

  it('rejects claiming the opposite status (unavailable says available)', () => {
    const blockedInput: ExplainInput = { ...okInput, isAvailable: false, reasonCode: 'BLOCKED' };
    expect(
      validateExplanation({ explanation: 'The room is available and free.' }, blockedInput).ok,
    ).toBe(false);
  });

  it('rejects self-contradiction: available input says not available and free', () => {
    expect(
      validateExplanation(
        { explanation: 'The room is not available and is free for booking.' },
        okInput,
      ).ok,
    ).toBe(false);
  });

  it('rejects self-contradiction: unavailable input says unavailable but free', () => {
    const blockedInput: ExplainInput = { ...okInput, isAvailable: false, reasonCode: 'BLOCKED' };
    expect(
      validateExplanation(
        { explanation: 'Lincoln 101 is unavailable, but it is free.' },
        blockedInput,
      ).ok,
    ).toBe(false);
  });
});

describe('deterministicFallback', () => {
  it('produces a fallback for an available input', () => {
    const text = deterministicFallback(okInput);
    expect(text).toContain('available');
    expect(text).toContain('Lincoln 101');
  });

  it('produces a fallback for a blocked input', () => {
    const text = deterministicFallback({ ...okInput, isAvailable: false, reasonCode: 'BLOCKED' });
    expect(text).toContain('blocked');
  });
});

describe('deterministicFallback + validateExplanation consistency', () => {
  const cases: { reasonCode: ReasonCode; isAvailable: boolean }[] = [
    { reasonCode: 'AVAILABLE', isAvailable: true },
    { reasonCode: 'PAST_TIME', isAvailable: false },
    { reasonCode: 'INVALID_INTERVAL', isAvailable: false },
    { reasonCode: 'TOO_LONG', isAvailable: false },
    { reasonCode: 'BLOCKED', isAvailable: false },
    { reasonCode: 'OVERLAP', isAvailable: false },
    { reasonCode: 'INVALID_FORMAT', isAvailable: false },
    { reasonCode: 'INVALID_CURRENT_TIME', isAvailable: false },
    { reasonCode: 'NO_ROOM', isAvailable: false },
  ];
  for (const c of cases) {
    it(`accepts fallback text for ${c.reasonCode}`, () => {
      const input: ExplainInput = {
        ...okInput,
        isAvailable: c.isAvailable,
        reasonCode: c.reasonCode,
      };
      const text = deterministicFallback(input);
      expect(validateExplanation({ explanation: text }, input).ok).toBe(true);
    });
  }
});

describe('MockAdapter + explainWithTimeout', () => {
  const prompt = buildPrompt(okInput, '');

  it('returns a valid explanation in ok mode', async () => {
    const out = await explainWithTimeout(new MockAdapter('ok'), prompt);
    expect(validateExplanation(out, okInput).ok).toBe(true);
  });

  it('accepts a mock unavailable explanation for its own status', async () => {
    const blockedInput: ExplainInput = { ...okInput, isAvailable: false, reasonCode: 'BLOCKED' };
    const blockedPrompt = buildPrompt(blockedInput, '');
    const out = await explainWithTimeout(new MockAdapter('ok'), blockedPrompt);
    expect(validateExplanation(out, blockedInput).ok).toBe(true);
  });

  it('rejects in error mode and fallback is used', async () => {
    let failed = false;
    try {
      await explainWithTimeout(new MockAdapter('error'), prompt);
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
    // Caller is expected to use deterministicFallback on failure.
    expect(deterministicFallback(okInput).length).toBeGreaterThan(0);
  });

  it('rejects in no-key mode', async () => {
    let failed = false;
    try {
      await explainWithTimeout(new MockAdapter('no-key'), prompt);
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
  });

  it('times out in timeout mode (fast wrapper)', async () => {
    let failed = false;
    try {
      await explainWithTimeout(new MockAdapter('timeout'), prompt, 100);
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
  });
});

describe('createRequestGuard', () => {
  it('treats the first id as latest', () => {
    const guard = createRequestGuard();
    const id = guard.next();
    expect(guard.isLatest(id)).toBe(true);
  });

  it('a newer id makes an older id stale', () => {
    const guard = createRequestGuard();
    const first = guard.next();
    guard.next();
    expect(guard.isLatest(first)).toBe(false);
  });

  it('ids are strictly increasing', () => {
    const guard = createRequestGuard();
    const a = guard.next();
    const b = guard.next();
    const c = guard.next();
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(guard.isLatest(c)).toBe(true);
  });

  it('independent guards do not share state', () => {
    const g1 = createRequestGuard();
    const g2 = createRequestGuard();
    const a = g1.next();
    g2.next();
    expect(g1.isLatest(a)).toBe(true);
  });
});
