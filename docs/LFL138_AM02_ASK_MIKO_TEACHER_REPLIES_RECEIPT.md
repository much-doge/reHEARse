# LFL-138 — AM-02 Ask Miko teacher replies

Status: source implementation checkpoint. Local acceptance and deployment are
recorded in the later [LFL-142 receipt](./LFL142_ASK_MIKO_ACCEPTANCE_RECEIPT.md);
real teacher/classroom use remains unverified.

## Scope and changes

Implemented AM-02: assigned teachers can read and append learner-visible
messages to the Ask Miko conversation for an incorrect or omitted question in a
completed assigned attempt. Learners continue in the same ordered conversation.
Subsequent Ask Miko requests include teacher messages as `teacher`-labeled
guidance; the existing learner key guard still applies to AI replies.

- Added `migrations/049_ask_miko_teacher_replies.sql` with an append-only
  teacher actor reference and `last_learner_read_at`.
- Added role- and assignment-scoped teacher conversation read/reply operations
  and `/api/test-center/teaching/ask-miko`. Admin access uses the same explicit
  assignment binding; unassigned staff do not receive transcript access.
- Added teacher reply controls inside the existing opened teacher question
  review and rendered all turns with role labels. Teacher text may reveal an
  answer at the teacher's discretion.
- Learner review state now includes only question identifiers with an unread
  teacher turn. Opening the learner conversation advances its last-read time
  and refreshes the unread state. No cohort analytics or outbound notices were
  added.
- Updated the Ask Miko naming extension and ticket status.

## Checks and pending evidence

- `node_modules/.bin/tsc --noEmit` — passed.
- Scoped ESLint over the changed application, adapter, route, and UI files —
  passed with no errors; CSS files were reported as ignored by ESLint.
- Automated tests were not run in this pass. No tests were added.
- The migration is not applied. Role-based database journeys, append-only
  behavior, provider-context inspection, unread transitions, teacher and
  learner refresh journeys, cohort/attempt non-mutation, container verification,
  and classroom acceptance remain pending.

## Privacy and rollback

Teacher message text is stored indefinitely with the linked attempt and
attributed to the authenticated teacher. No teacher/account identifier is
added to the provider context. Provider history contains only visible message
roles and text. The teacher API requires the existing resource, candidate,
attempt, and assigned-teacher binding at both read and write boundaries.

Before migration application, rollback is a code revert. After application,
preserve teacher messages and read timestamps when rolling back application
code; dropping the new column would remove authorship evidence.

AM-02 remains source-complete only. AM-01 acceptance is still pending. AM-03
remains a separate implementation slice with its own Work ID, receipt, and
commit.
