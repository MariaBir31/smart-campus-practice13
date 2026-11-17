# Project memory

## Product intent & audience

- Responsive single-page web app for checking smart campus room availability.
- Validates booking intervals against time limits, blockages, and existing reservations.
- Currently uses fictional sample data; no live backend wired into app code.
- Audience: campus users (students/staff) needing room availability and booking validation.

## Brand personality & voice

- Polished, production-worthy, non-generic (per global prompt intent).
- Utility-focused but visually refined.

## Visual design & UX direction

- Single-page, responsive layout.
- Stack: Vite + React (JSX), Tailwind CSS, React hooks, Lucide React icons.
- Module imports via `@/` alias mapped to `src/`.
- Avoid extra UI/theme/icon packages unless explicitly requested.

## Decisions, constraints & rationale

- Data source is fictional sample data; Supabase env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) exist in `.env` but are not consumed anywhere in `src/` (no `import.meta.env` usage).
- Supabase integration appears staged but not yet implemented.
- Security constraint: do not print secret/env values; report names only.

## Open questions & assumptions

- Is Supabase intended as the eventual backend, and when should sample data be replaced?
- What are the exact validation rules (time limits, blockage types, reservation conflicts)?
- Which room attributes and campus buildings/locations should the sample data model?
- Are auth/role-based booking permissions in scope?