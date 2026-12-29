# LFL-203 · Attempt History acceptance

Approved for implementation. Owner approved the mockup. Preserve existing views.
Entry via Test Center, Teaching and Scores. Staff page and same-origin POST at
/api/test-center/attempts. Reuse scoped teaching details and mutations, session
guard and safe return. Verify prior to handoff. Deployment requires separate authorization.

## 1 · Verify the boundaries

Trace /test-center/teaching, /test-center/scores and the proposed
/test-center/attempts across navigation, session guard, login return,
teacher/admin server checks, API, persistence and downstream score history.
Retain the existing package drill-down and Score Administration.
Confirm diagnostic scope and inventory any separate legacy Listening-only
attempts before claiming coverage. Never mix reHEARse learning history into
the Test Center. Check query plans before adding indexes.

## 2 · Build a shared query and three views

Return paged, newest-first root attempts ordered by recorded event time and
a stable ID tie-breaker. Resolve package revisions under their existing
identity. Keep version, assignment, parent and child IDs distinct.
Group by account ID or package identity, never display name. Show active
resets and practice separately from parent completion. Count each root once.
Support searches, date range and timezone, package, scope, status and
attention reason. Keep filters and return position across views and Back.
Avoid personal data in URLs and logs. On mobile use a full-screen detail.
Only load answer details for an explicit authorized selection.

## 3 · Review attention rules before production

Proposed preview defaults, subject to review. Unfinished means in progress
with 24 hours of inactivity. A pending reset is a non-archived teacher-issued
child awaiting completion. Missing result means completed without a result,
never zero. Multiple assignments means distinct active grants for the same
participant within staff scope. Recent means a recorded event within 15 minutes,
never an online indicator. Show event source and time. Treat missing timestamps
as unknown. De-duplicate overlapping reasons, distinguish badges from counts
and keep archived attempts outside current attention counts.

## 4 · Reuse management actions

Reuse the authorized history and answer review components and existing
restart and section-reset handlers. Explain all affected attempts before
assignment-wide restart. Disable repeat submissions, check authorization and
current state again on the server, refresh all three views after success,
and retain recoverable errors. Preserve original scores, effective scores,
pinned versions and immutable attempts. Link authorized Ask Miko conversations,
package context and Score Administration. Filtered CSV must respect the
same scope across all pages and avoid formula injection.

## 5 · Independent acceptance

Exercise real authenticated desktop and narrow Chromium journeys for teacher,
admin and learner. Cover revoked access, another teacher's participant, stale
selection, archived records, duplicate names, repeated assignments on one
package, missing results, interrupted requests, reload and keyboard focus.
Check mixed scopes, multiple revisions and both retake types. Verify counts,
dates, paging, no automatic answer fetches, and original package-view parity.
Require pnpm check, query evidence, screenshots, role tests and a lead review.
Keep production and classroom acceptance distinct.

## 6 · Local acceptance · 29 December 2026

Implemented at /test-center/attempts. The original package roster still
opens its assignment history. A staff member can open the new route from
Test Center, Teaching or Scores. Coverage matches assigned diagnostic
packages, including separately assigned sections. The older standalone
Listening pilot stores protefl_attempt by form without a diagnostic
assignment pin. It remains in its existing view. Unassigned rows and
revoked assignments are excluded. Admin access follows the package roster,
while Ask Miko threads retain the narrower issuer and active-grant rule.

The POST list contract attempt-history.v1 returns 25 rows per page. Search
terms stay in memory, reset on reload, and never enter URLs. WIB controls
date boundaries. Enforced the five preview rules above. The unfinished
filter refers to original attempts. Child resets have a separate pending
filter. Scores in the list and CSV are original raw counts. The explicit
answer review separates effective and original results and links child
review to its own attempt. Export re-reads all matching root attempts,
omits email, and includes no responses or keys. No new tables, migration
or provider change. The existing archive transaction compares expected
non-archived IDs under lock when the new view supplies its snapshot.

Luna implemented the interface. Lead independently reviewed it and added
the scoped API, integration, tests and verification. During review we
narrowed answer requests to the selected root, preserved distinct retake
contexts, shortened mobile search text and added stale restart rejection.

- pnpm check passed, including lint, typecheck, 742 tests passed, 4 skipped,
  production build and hosted synthetic Ask Miko smoke. Development Compose
  config passed. Regenerated naming inventory and checked git diff --check.
- Disposable PostgreSQL 17, migrations 001–067, synthetic accounts and 36
  roots. Teacher saw 34, another teacher 1, admin 35. One revoked assignment
  was excluded. Checked duplicate names, active grants, mixed scopes,
  page boundaries, aliases and version pins, both retry kinds, midnight WIB,
  missing results, stale restart and unauthorized mutations. EXPLAIN
  (ANALYZE, BUFFERS) for the first teacher page took 13.355 ms execution
  on the final small fixture. Production-scale performance remains unmeasured.
- Chromium locally verified anonymous and learner redirects, authenticated
  roles, three views, search, paging, export across pages, group drill-down,
  focus restoration, reload, simulated 503 recovery, filtered forum, score
  and package links, section reset, assignment archive and preserved review.
  Desktop 1440 and narrow 390 checked independently. Luna also checked
  320px and last-row selection. Local standalone build mounted in a Node
  runner with synthetic DB passed all five attention filters, overlapping
  counts, cross-teacher denial, keyboard Escape and Back. Synthetic captures
  are local under .secrets/lfl203. No participant data committed.
- No production switch or classroom acceptance. Revert the LFL-203 source
  commit to remove the new route and links. No database rollback needed.
