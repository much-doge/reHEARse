# LFL-188 — Score administration and participant score history

Status: deployed on PCT128 as `rehearse-app:lfl190`; source checks, live SQL
query and public route checks passed. Authenticated teacher-browser observation
remains pending.

## What this adds

A teacher/admin score-administration workspace at `/test-center/scores`, plus
the read API used by that workspace:

```text
GET /api/test-center/scores
```

The response is scoped by the authenticated staff identity:

- admin: all non-revoked assignments
- teacher: assignments they issued
- learner / signed-out: denied (404 / 401)

Each candidate assignment includes all root attempts, their compact score
result (`total`, `sections`, `summary`), teacher-issued section retakes, and the
effective result when a completed teacher restart replaces a section.

## UI

- Participant table with latest completed raw score, percentage, trend
  sparkline, change versus the previous completed attempt, and current state.
- Package/resource filter and participant/assignment search.
- Selected-participant detail: metrics, responsive SVG score-history graph,
  per-attempt table with section scores, and an explicit empty state.
- CSV export of the filtered administration rows, including every completed
  attempt and section scores.
- Links from the Test Center home and teacher workspace.

The score view uses **latest completed attempt**, so an active section retake
does not hide the last completed score. In-progress attempts are shown as state,
not as a score.

## Verification

- `pnpm typecheck`: pass.
- `pnpm test`: 146 files, **669 passed**, 2 skipped.
- `pnpm check` (lint, typecheck, tests, production build): pass; `/test-center/scores`
  appears in the route manifest.
- Score-history unit tests: normalization, effective section-retake result,
  delta, empty result.
- Score API route tests: auth denial, staff identity forwarding, no-store header,
  fail-closed 503.
- Live read-only SQL against the hosted database using the exact
  `managedScoreHistoryQuery`: 393 assignments, 330 root attempts, maximum 3
  attempts per assignment.

## Not included / limits

- No scheduled email or push digest; this is an in-app administration view and
  CSV export.
- No cross-package cumulative “TOEFL total” is invented. The graph shows the
  score carried by each completed result; a full result has its own total and
  sections, while section-only assignments show their own summary.
- Converted score ranges are shown when the result carries them, in the table,
  detail metric, attempt history and CSV. They are not calculated across
  packages; the underlying result is the source of truth.
- Authenticated teacher-browser observation remains pending.

## Deployment

- PCT128 release tree `/opt/rehearse/.releases/lfl190-41253de`.
- Image `rehearse-app:lfl190`, digest
  `sha256:a490309577bcd8494dd8c10d132ba516bfb91d51f583ee0caf58515cc686ff9b`.
- No migration; database unchanged.
- Public `/api/health` 200; `/test-center/scores` 307 to login when signed out;
  `/api/test-center/scores` 401 when signed out. Container healthy.
- Deployment sequence: `lfl188` score workspace, `lfl189` active-retake state,
  `lfl190` converted-score display.

## Rollback

Restore `/opt/rehearse/.env.production.pre-lfl189` and run the app service, or
revert the score-administration commits. No migration or data change is
involved.

