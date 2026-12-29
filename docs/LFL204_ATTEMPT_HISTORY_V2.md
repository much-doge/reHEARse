# LFL-204 · Attempt History v2

Status: implementation authorized; local source work only. The user approved
the proposal in `/home/miko/.codex/visualizations/2026/12/20/01a292f5-9c64-7602-9363-3ea5c164a1ab/history-v2/PROPOSAL.md`, then added package-aware score breakdowns and drills. Updated interactive design must be delivered under sibling `history-v3` before production source changes. No deployment, production migration, or sprint acceptance is authorized by this work item.

## Purpose and boundary

Keep Attempt History as staff-facing ProTEFL Test Center history. Add a
practical Open / Monitoring / Waiting workflow and section-level result
interpretation to the existing Attempt and Score histories. Do not enter
results, follow-ups, status judgments, or participant records into reHEARse
learning history. Follow-up evidence is separate from immutable answers and
results. Teachers and administrators retain the current server-side ownership
checks. No message is sent automatically.

## Approved behavior

### Follow-up queue and Monitoring

- Open queue priority: (1) completed submissions with unavailable results after
  the synchronous completed status or an explicit scoring failure; (2) open
  teacher section resets overdue or due within 24 hours; (3) unfinished test or
  reset with no recorded event for at least 24 hours.
- One root attempt appears once, with its highest-priority reason. Ties put
  overdue work first, then the longest wait. Keep secondary reasons in detail.
- Do not invent deadlines. Use the assignment end time only where the existing
  contract exposes it as the actual deadline. If no deadline exists, place a
  reset into Monitoring; promote it to Open only after 24 hours without an
  event. Exclude archived, revoked/unassigned and independent practice records.
- Monitoring contains recent events and concurrent assignments, with units
  explicit. Recent means a recorded event within 15 minutes and never means
  online. Concurrent assignments remain informational unless the approved
  signal establishes a concrete conflict.
- Persist follow-up actions, the next check time, and Waiting/Open/Resolved
  state separately from assessment evidence. Waiting remains visible with its
  reason, Undo, and Return to open. Automatically surface it in Open if its
  check time arrives, an actual deadline is earlier, a more urgent reason
  appears, or the issue is still present when reviewed. Resolution removes the
  issue from Open. No automatic messages.
- On query failure show unavailable + Retry. Never turn a failed query into
  zero counts.

### Scores and package-aware review

- Use one shared summary in Attempt History and Score History: correct,
  incorrect, unanswered, and total, overall and per supported section. Labels,
  icons and patterns accompany color. In each assessed scope,
  correct + incorrect + unanswered must equal the actual number of scored
  questions.
- Resolve question grouping from the package version/content pinned to the
  root or reset attempt. Render Listening Parts A/B/C, Structure/Written
  Expression Parts A/B, and Reading passages only when that pinned package
  data supplies those groups. Use actual mapped question IDs/boundaries. Never
  assume a 140-question total or reconstruct missing metadata from another
  package revision.
- Drilldown uses the selected result basis. Original means the immutable root
  submission. Current means original sections plus the newest completed,
  non-archived teacher reset for each supported section. Pending resets retain
  the latest completed result. Practice retakes are separate and do not update
  the official current result. Preserve package version/revision and reset IDs
  in the response and display the basis.
- For historical records containing only `correct` and `total`, show exactly
  those values and state that incorrect/unanswered detail is unavailable; do
  not infer incorrect as total minus correct. Missing result remains a status,
  never a zero. Keep source-backed converted ranges as secondary information
  with their basis.
- Do not disclose answer keys or item content except inside the existing
  authorized teacher answer-review state. Summary/drill endpoints return only
  safe metadata and counts.

## Verification required for source completion

- Derive package-specific grouping and question counts from all active package
  revisions and their pinned hashes. Verify full, one-section, legacy-summary,
  pending-reset, completed reset, multiple resets, practice, archive and
  unavailable-result cases. Prove totals reconcile without guessing.
- Verify queue priority overlaps, deadlines present/missing, due Waiting,
  more urgent re-open, resolved issue, current scope ownership, failed reads,
  and append-only follow-up audit. No automated communication.
- Verify cross-view state, search/filter/page/detail return, keyboard focus,
  Escape/Tab/screen reader names, empty/retry states and responsive layouts.
- Verify teacher/admin role scoping in integration tests and no learner route or
  payload changes. Keep existing package drilldown, Ask Miko and Score
  Administration links. Preserve safe CSV and formula-injection handling.
- Run developer checks required by repo controls and relevant tests. Do not
  access or mutate production, run a live migration, deploy, or claim user
  acceptance.

## Rollback and release boundary

Rollback is source revert before deployment. The planned follow-up storage
migration, if required by implementation, is additive and remains local; no
production migration or data backfill in LFL-204. Push every commit to its
matching GitHub branch and verify the remote SHA per D075. Deployment and
independent acceptance require separate user instruction.

## Implementation checkpoint

The local slice now includes a teacher-scoped Open / Monitoring / Waiting
queue, append-only follow-up events, safe retryable routes, and shared result
breakdowns in Attempt History, Score History, and Account Score History.
Attempt lists and score histories compare only the latest and prior attempts
with a matching package revision and delivery scope. Question groups are
read from the package revision whose content and answer-key hashes match the
root attempt. Attempt History now shows a compact current summary when the
root and completed resets provide reconciled counts, keeps legacy correct/total
without inferring incorrect or unanswered, and omits missing scores. Latest
full suite: 157 files passed, 3 skipped; 753 tests passed, 4 skipped. Final-state
lint and TypeScript checks passed. A direct Next
production build compiled and generated routes.
`pnpm check` then failed only in its hosted Ask Miko smoke request with
`ask_miko_hosted_teaser_failed transport_or_invalid_response`; no live provider
call was initiated by this feature. No browser was available for visual
capture. The full migration runner applied 001–068 to a fresh disposable local
PostgreSQL 17 database. Migration 068’s valid follow-up states, explicit NULL
reason rejection, and append-only update/delete triggers passed. The database
adapter query also surfaced a seeded unfinished item, and its null-safe resolved
state filter was corrected. The disposable container was removed. No production write or deployment was run.

## Independent local verification and correction

Owner authorized review and iteration on LFL-204. Scope includes the
issued-assignment list, group navigation, CSV, links, dialogs, follow-up
event persistence and recovery, and both score surfaces. Exercise reset
and restart in a disposable database only. Reproduce missing-result Wait,
completed-root reset eligibility, single-section counts and group mapping,
undo and navigation recovery. Keep production and LFL-205 untouched.

### Independent review · local evidence

The owner requested technical acceptance of LFL-204 separately from LFL-205.
This checkpoint supersedes the earlier implementation notes for the flows
below. Tests used disposable PostgreSQL 17 with migrations through 068,
synthetic users and results, and authenticated Chromium. No production data,
external feedback calls, classroom acceptance or deployment.

| Reproduction | Correction and observed result |
| --- | --- |
| Completed parent with an outstanding teacher reset was missing from Open. Waiting on a missing result failed. | Resolve eligibility against the same scoped queue on read and write. Open showed missing result, reset near deadline, then inactive test. Wait, Undo, reload, Return to open and Resolve worked. A reset without deadline appeared in Monitoring. Transactional clock fixtures returned an expired wait and a newly urgent reset to Open. |
| A single-section attempt showed extra sections or ignored completed resets. | An assigned Structure-only attempt showed one section, 29 original and 32 current. For a full attempt the newest completed teacher reset gave 104 correct, 30 incorrect, 6 unanswered versus 100 original. A subsequent practice result did not replace the reset. |
| Group boundaries and historical coverage could mislead. | Exercised six package fixtures. Listening groups included 30/7/13 and 30/8/12, Structure 15/25 and Reading by pinned passage. Filtered question outcomes without exposing keys. Tests cover incomplete and inconsistent evidence. |
| Comparison, CSV naming and narrow labels caused ambiguity. | Compare matching revision, scope and denominator only. Export identifies current results. The score link carries the attempt ID and selection is restricted to the authorized timeline. Basis controls wrap as a unit. |
| Navigation and recovery | By attempt, participant and package, drill and back, pagination, filters and reload, empty search, clear, Escape focus, CSV, original answer review and teacher package link. Simulated 503 responses for list, queue and breakdown recovered via Retry. |
| Management | In-progress roots had no section reset. Pending Reading was excluded from another reset. Confirmed Structure reset, cancelled restart, then confirmed restart as admin. Archived record was readable without Manage. |
| Access | Teacher and admin could read scoped results. Learner requests to list, queue and breakdown returned 404. Mismatched participant returned 404. Role override was rejected. Breakdown omitted keys, question text, emails and raw results. |

Evidence is local under the sibling review204 directory next to history-v3.
Screenshots span several fixture states as a prior attempt was added and an
assignment archived. Answer-review screenshots and raw fixture data are
excluded from the shareable gallery.

Local verification used ESLint, TypeScript, Vitest (157 files passed,
756 tests passed, 4 tests skipped), Next webpack production build and
Chromium at 1440 and 390 CSS pixels. The final run confirmed the score
CSV, filtered Ask Miko threads link and all three outcome filters including
a Reading passage with no unanswered items. The live Ask Miko provider
smoke step was intentionally omitted. The app ran locally against a
containerized database. A production app image was not built or deployed.

## Production receipt · 30 December 2026, 06:02 WIB

Owner authorized LFL-204 deployment, superseding the local-only hold.
GitHub main fast-forwarded from 1d7887f (LFL-203 receipt only) to verified
local and remote fe7c07db3365f3c4d352f2587ccb027cf1ad19d2. Included 2569b9c
(plan), 3e0d2c2 (queue and migration), 6ed7ea2 (comparisons), 88efefe
(current summaries) and fe7c07d (review fixes). Owner holds LFL-205 for
separate review on codex/lfl205-learning-station. No partial copies.

PCT128 project rehearse, unchanged production env, REHEARSE_IMAGE_TAG
lfl204-fe7c07d and /opt/rehearse/.releases/lfl204-fe7c07d/compose.production.yaml.
Previous images matched LFL-203 and all 1,019 old paths and hashes matched.
Git archive gzip SHA-256 2d97b4de06e6bfa305c490c87c7754814fda29b108ad14ac3461589d8014babb.
All 1,032 paths and hashes matched before and after switch.

- App sha256:37d8af7ee98f7e1a9d84bd75a5b4fcca554dd13c9246407a6c54f967e52286e2.
  Tools and scheduler sha256:e8fedbac2d2cde716c7ddea769645d541b4dbc1b4b4da874305fd15c9dd246e4.
- Clean archive pnpm check passed (432 passed, 3 skipped, excluding nested
  worktrees). Both Compose configs, production config, builds, isolated
  health, protected pages and APIs passed. Provider and hosted teaser passed
  before and after. No active timed tests or recent checkpoints at switch.
- /opt/rehearse/.backups/pre-lfl204-fe7c07d-20261230-060205.dump, 0600,
  6,984,477 bytes. Verified checksum, listing and full restore decode.
  Compared every migration ID before and after applying only 068. Empty
  follow-up table verified. Only app and scheduler recreated. Same PostgreSQL
  container, 753 attempts, 578 completed, 99 unexpired sessions before and after.
- Public health 200, attempts/scores/teaching 307, three anonymous attempt
  APIs 401 private no-store, Learning Station 404. Public queue chunk
  0hu2fbq5q-te1.js matched image SHA-256
  a731e6ff0eda3143f9b694c43945c07b781fe5ed905e75826910f90a7df76055.
  Authenticated workflows tested locally only. Classroom acceptance pending.
- Rollback after activity check using LFL-203 Compose path and tag
  lfl203-6d3984d with same project and env. Run
  `up -d --no-deps --no-build --wait app ask-miko-retention-scheduler`.
  Keep additive migration 068 and verify images, health and public routes.
