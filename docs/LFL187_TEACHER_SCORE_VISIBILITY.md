# LFL-187 — Teacher score visibility during an active retake

Status: source-complete; production deployment pending.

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

Pending.

## Rollback

Revert the UI commit and restore the prior app image. No migration or data
change is involved.
