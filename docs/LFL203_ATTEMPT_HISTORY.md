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

## Production receipt · 29 December 2026

Owner authorized deployment. PCT128 project `rehearse`, explicit
`REHEARSE_IMAGE_TAG=lfl203-6d3984d`, Compose file
`/opt/rehearse/.releases/lfl203-6d3984d/compose.production.yaml` and unchanged
`/opt/rehearse/.env.production`. Previous lfl202 tree matched its receipt.
GitHub main and local HEAD at switch were
`6d3984df9753566f7d02e9e36f25514f52a38302`. Included the earlier receipt
023a5d4 and all LFL-203 changes. Learning Station remains on its draft branch.
Verified reconstructed Git archive SHA-256
`4bdc62b63da016280879245ca54d21f748c52a2d9ed7136adf95f1fe1b332321`
before extraction. All 1,019 paths and hashes matched before and after switch.

- App `sha256:401271e67ec64557a0bd36c3befdbaa48d3bde19cc0313b07cfe5a9a9e97b183`.
  Tools and retention scheduler
  `sha256:063fe005cc78fd13be245de9571e347acedf9e06538f660c22b2b4bb55c1a973`.
  Both Compose configs, builds, config validation, nine map checksums,
  isolated route and API checks, and pre/post provider and teaser checks passed.
- Backup `/opt/rehearse/.backups/pre-lfl203-6d3984d-20261229-124930.dump`,
  mode 0600, 6,977,786 bytes. Checksum, listing and full restore decode passed.
  All 67 migration IDs matched. No migration run. Zero active tests at switch.
  App and scheduler only recreated. PostgreSQL container unchanged. Before and
  after, 752 attempts, 578 completed and 100 unexpired sessions.
- App healthy and scheduler running on verified images. First Python health
  probe returned 403. Both curl and signed-out Chromium verified health 200,
  login redirect and anonymous API 401. API private/no-store. Teaching and
  Scores 307, Learning Station 404. Public 1zkygb3defrfo.js matched image
  SHA-256 `500e9f382b743906fa607414da85775b7288a0fc7c66dc42b73edbc764dacc5d`.
  Authenticated journeys verified locally only. No live participant records
  opened or altered for acceptance.
- Roll back using the same project and env, tag lfl202-73e89d2 and its
  previous Compose path per LFL202_RELEASE.md. Run
  `up -d --no-deps --no-build --wait app ask-miko-retention-scheduler`
  after checking activity. Retain migration 067 and verify images and canaries.
