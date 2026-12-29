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
