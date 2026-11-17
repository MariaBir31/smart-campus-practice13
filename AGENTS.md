# AGENTS.md

## Precedence
This file overrides the generic styling and design instructions in `.bolt/prompt`
for this project. When the two conflict, follow AGENTS.md.

## Project
Smart Campus room availability checker: a single-screen React + TypeScript (Vite) app.
One availability decision per request, fictional fixture data, a reference "current time".
Each availability check concerns one selected fictional room from the fixture set.
User story: as a student, I want to check a room's availability so I can choose a valid booking time.

## Forbidden scope changes
- No backend, database, login, persistence or booking creation.
- Do not use `@supabase/supabase-js`; it is an unused starter dependency.
  Removing it from `package.json` requires a separate, explicitly approved task.
- Do not regenerate or restyle the app; keep the existing layout, components and copy.
- Do not modify fixture data in `src/data.ts`.
- Do not print, log, or commit secrets or `.env` values.
- Do not deploy to external services or make outbound network calls.
- `.env` contains unused Supabase variables (`VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`) that must never be used, printed, or committed.

## Repository structure
- `src/lib/availability.ts`: pure booking rule `checkAvailability` (AC1–AC4)
- `src/lib/availability.test.ts`: Vitest tests for the rules
- `src/lib/time.ts`: `parseTimeRange` time-label parser (pure, no React)
- `src/lib/time.test.ts`: Vitest tests for the parser
- `src/lib/explain.ts`: pure explanation mapping/validation/prompt/fallback (no React, no network)
- `src/lib/explain.test.ts`: Vitest tests for the explanation feature
- `src/lib/llmAdapter.ts`: `ExplanationAdapter` interface, `MockAdapter` (simulated modes), `explainWithTimeout`
- `src/data.ts`: read-only fixtures (5 rooms, 8 bookings)
- `src/types.ts`: shared types
- `src/App.tsx`: screen state and wiring
- `src/components/`: RoomSelector, TimeField, ResultBanner, BookingList, Timeline, ExplainPanel

## Acceptance criteria (must be preserved)
- AC1: reject start >= end and requests in the past.
- AC2: reject durations longer than 120 minutes.
- AC3: reject a blocked room.
- AC4: reject overlaps; allow bookings that only touch at endpoints.
- AC5: never mutate booking data.
- AC6: keep clear feedback on desktop and mobile widths.

## Commands
- Install: `npm install`
- Dev server: `npm run dev`
- Tests: `npm test` (runs `vitest run`)
- Type check: `npm run typecheck` (`npm run build` does not type-check)
- Lint: `npm run lint`
- Build: `npm run build`

## Engineering rules
- Prefer pure functions and minimal diffs; `src/lib` must not import React.
- Rules stay deterministic: the reference time is passed in, not read from the clock.
- Use at most 2 patterns, each with a written justification.
- Adapter only if fixtures have inconsistent shapes; Strategy only if two real policies exist.
- No Singleton, Factory or class hierarchies without a concrete need.
- When moving code, update every import; do not change exported behavior.

## Testing rules
- Run existing tests before and after every change.
- All checks (`npm test`, `npm run lint`, `npm run typecheck`) must pass
  before proposing acceptance.
- Never delete or weaken existing assertions.
- Regression tests must cover: past time, reversed interval, 121-minute duration,
  blocked room, overlap, touching endpoints, unchanged fixtures.

## Review gate
Before any change is accepted, an agent must show the diff and the full output
of `npm test`, `npm run lint`, and `npm run typecheck`, then wait for explicit
human approval. Do not apply changes until approved.

## Completion report
After each task report: changed files (one line each, with the reason), pattern rationale,
the exact test command with pass/fail counts, anything changed that was not requested,
and remaining limitations.