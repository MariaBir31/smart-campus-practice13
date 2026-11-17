export interface ExplanationAdapter {
  explain(prompt: string): Promise<{ explanation: string }>;
}

export type DemoMode = 'ok' | 'timeout' | 'error' | 'no-key';

export const DEFAULT_TIMEOUT_MS = 3000;

/**
 * Mock adapter that builds an explanation from the structured facts embedded
 * in the prompt. No network calls and no API keys are used.
 * Simulated modes:
 *  - ok:      returns a data-only explanation
 *  - timeout: resolves only after the timeout window so the wrapper times out
 *  - error:   rejects with a simulated server error
 *  - no-key:  rejects as if no API key were configured
 */
export class MockAdapter implements ExplanationAdapter {
  mode: DemoMode;

  constructor(mode: DemoMode = 'ok') {
    this.mode = mode;
  }

  async explain(prompt: string): Promise<{ explanation: string }> {
    // Extract the JSON facts block from the prompt (data-only generation).
    const match = prompt.match(/\{\s*"roomLabel"[\s\S]*?\}/);
    let facts: {
      roomLabel: string;
      start: string;
      end: string;
      isAvailable: boolean;
      reasonCode: string;
    } | null = null;
    if (match) {
      try {
        facts = JSON.parse(match[0]);
      } catch {
        facts = null;
      }
    }

    if (this.mode === 'error') {
      throw new Error('Mock adapter: simulated server error.');
    }
    if (this.mode === 'no-key') {
      throw new Error('Mock adapter: no API key configured.');
    }
    if (this.mode === 'timeout') {
      // Resolve well after the 3s wrapper timeout so the wrapper always times out.
      await new Promise((resolve) => setTimeout(resolve, DEFAULT_TIMEOUT_MS + 1000));
    }

    return { explanation: buildMockExplanation(facts) };
  }
}

function buildMockExplanation(facts: {
  roomLabel: string;
  start: string;
  end: string;
  isAvailable: boolean;
  reasonCode: string;
} | null): string {
  if (!facts) {
    return 'Availability could not be determined from the provided facts.';
  }
  const slot = `${facts.start}\u2013${facts.end}`;
  if (facts.isAvailable) {
    return `${facts.roomLabel} is available from ${slot}. The slot has no conflicts.`;
  }
  const reasons: Record<string, string> = {
    PAST_TIME: 'the start time is in the past',
    INVALID_INTERVAL: 'the interval is invalid',
    TOO_LONG: 'the duration exceeds 120 minutes',
    BLOCKED: 'the room is blocked',
    OVERLAP: 'the slot overlaps an existing booking',
    INVALID_FORMAT: 'the times are not in HH:MM format',
    INVALID_CURRENT_TIME: 'the current time is invalid',
    NO_ROOM: 'no room was selected',
  };
  const why = reasons[facts.reasonCode] ?? 'of a booking rule';
  return `${facts.roomLabel} is unavailable from ${slot} because ${why}.`;
}

/**
 * Wraps an adapter call with a timeout. Rejects if no response within `ms`.
 */
export async function explainWithTimeout(
  adapter: ExplanationAdapter,
  prompt: string,
  ms: number = DEFAULT_TIMEOUT_MS,
): Promise<{ explanation: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('Explanation request timed out.')), ms);
  });
  try {
    return await Promise.race([adapter.explain(prompt), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
