# LFL-189 — Account-centric score history implementation

Status: source-complete; production deployment pending.

Spec: `docs/LFL189_ACCOUNT_SCORE_HISTORY_SPEC.md` (owner-approved 2026-12-14).

## Change

The score workspace is now account-centric. A participant appears once, with one
chronological timeline across all visible assignments and packages.

- Added `apps/protefl-center/src/application/account-score-history.ts`:
  - groups authorized assignment rows by `actorId`;
  - one event per distinct completed non-archived root attempt;
  - keeps assignment, local attempt number, package code, pinned package version,
    delivery scope, completion time, original and effective scores;
  - counts full and independently assigned section roots separately;
  - counts distinct packages by resolved attempt package code, not title or grant;
  - treats missing results as completed tests with `Score unavailable`, not zero;
  - keeps active roots and active teacher/practice children separate;
  - sorts by `completedAt`, then attempt ID, never by local attempt number;
  - calculates percentage-point change only for adjacent same-scope completions.
- Extended the managed score query to return attempt `resource_id`,
  `package_version`, resolved attempt package code, top-level `convertedTotal`,
  `convertedTotalConversion`, and section conversion data.
- `GET /api/test-center/scores?view=accounts-v1` returns
  `account-score-history.v1`; the unversioned `{ candidates }` response is
  preserved for older callers. Unknown views return 400.
- Replaced the score page view with account rows, package/test counts, latest
  completed score, sparkline, active badges and a package filter that selects
  accounts while preserving their complete timeline.
- Added an SVG account timeline: one percentage line; section-only points use a
  different marker; scope transitions are dashed; missing results are gaps, not
  zeros or interpolated points.
- Detail table shows original and effective scores, converted range, section
  breakdown, adjustments and sequence. CSV is account/sequence ordered, omits
  email by default, includes zero-test accounts, and neutralises formula-like
  cells.
- The detail-only `GET /api/test-center/scores` old shape remains usable during
  transition; initial server render, refresh and export use the same projection.

## Verification

- `pnpm typecheck`: pass.
- account-history unit tests: grouping, full/section counts, missing result,
  active teacher reset on a completed root, delta, converted range.
- API route tests: staff authorization, versioned/unversioned response, invalid
  view, no-store header and fail-closed 503.
- `pnpm check`: pass (see final test count in the deployment record).
- Live read-only SQL using the updated managed score query: **394 assignments,
  332 root attempts, maximum 3 attempts per assignment** at inspection time.
- `GET /test-center/scores` returns 307 signed out; API returns 401 signed out.

## Limits / open work

- No migration or backfill; derived from existing diagnostic records.
- Unlinked historical attempts, ownership conflicts and the separate listening
  pilot are excluded, as specified. They are not zero-score tests.
- Package title is the current resource title; pinned version is shown beside
  it. A historical title snapshot is not stored/displayed.
- Converted range for an adjusted full score is suppressed rather than copied
  from the original total; section replacement ranges remain available.
- Authenticated teacher browser observation, synthetic high-repeat performance
  checks and dev1 propagation remain pending.

## Deployment

Pending. No image tag or ledger deployment claim yet.
