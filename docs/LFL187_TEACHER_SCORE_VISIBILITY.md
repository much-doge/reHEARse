# LFL-187 — Teacher score visibility during an active retake

Status: deployed on PCT128 as `rehearse-app:lfl187`; source checks and local
regression test passed. Authenticated teacher-browser observation remains
pending.

## Reported symptom

The teacher workspace showed a candidate row as “Attempt in progress” with no
score after the candidate started a section retake, even though the candidate
had a completed full attempt with a recorded result.

## Root cause

`resources.tsx` rendered the candidate row from `attempts.at(-1)` only. The
newest attempt for the affected candidate was an in-progress Listening retake,
whose `result` is null. The completed root attempt and its score were present in
the API response as `latestCompletedAttempt`, but the row never read that field.
Expanding “Load history” revealed the completed result; the summary row hid it.

Live data at diagnosis:

| Attempt | Status | Result |
|---|---|---|
| `8b73820e…` full attempt 1 | completed | 12 / 50 correct; 38 incorrect; 0 omitted |
| `f379c62a…` Listening retake 2 | in progress | no result yet |

Both belong to the same assignment. The row selected the second attempt and
discarded the first attempt’s score.

## Change

- Added `candidate-score.ts` with a tested progress label:
  - completed latest → `Latest · 12 / 50 correct`
  - active retake plus completed root → `Latest completed · 12 / 50 correct · Current attempt in progress`
  - no completed result → `Attempt in progress` / `Not started`
- `resources.tsx` now reads `latestCompletedAttempt` from the server candidate
  or loaded history, falling back to the newest completed attempt.
- The “Highest score” sort now uses the completed attempt rather than an
  in-progress retake with no result.

No API or database change was required. `/api/test-center/teaching` already
returns `latestCompletedAttempt`; this was a rendering defect, not a missing
endpoint.

## Verification

- `candidate-score.test.ts`: 5 tests passed.
- `pnpm typecheck`: pass.
- Scoped ESLint: pass.
- `pnpm check`: pass (lint, typecheck, full tests, production build).
- Live data query read-only confirmed the completed result and in-progress
  retake described above.

Authenticated teacher-browser observation after deployment remains pending.

## Deployment

- PCT128 release tree `/opt/rehearse/.releases/lfl187-0b76982`.
- Image `rehearse-app:lfl187`,
  digest `sha256:325066b76ac6f3b1ecf381c3ed08b743f12409609f8ce887329cffcb0b06548a`.
- No migration; database unchanged.
- Public `/api/health`, `/`, `/login` return 200; `/test-center/teaching`
  returns 307 to login when signed out. Container healthy with no startup error.
- Authenticated teacher-browser observation of the candidate row remains
  pending because no test teacher credential was used.

## Rollback

Restore `/opt/rehearse/.env.production.pre-lfl187`, run the app service with the
previous tag, or revert the UI commit. No migration or data change is involved.
