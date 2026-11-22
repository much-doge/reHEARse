# LFL-135 — Ask Miko spec and ticket review

Status: spec reconciled and proposed tickets drafted; owner review of ticket
scope/order remains open. No application implementation or external tracker
action was performed.

## Review outcome

- Reconciled the prior owner decisions in D054/D055, the confirmed vocabulary
  baseline, the current plan/tickets, and current source paths.
- Confirmed Package 1 readiness is recorded by D056 and the LFL-124 receipt;
  the package's final key review remains a distinct fact from classroom
  verification.
- Found no Ask Miko UI, route, or conversation persistence in the application.
  The current AI feature is a separate teacher-only Ask Clippy route and
  contract.
- Found that completed learner review currently renders keyed answers and
  receives `result_data` containing `correctAnswer` through the attempt-state
  response. The spec now requires key redaction from candidate DTOs, API
  responses, and page props while retaining server-side key resolution for Ask
  Miko and authorized teacher key review. D054 explicitly narrows D036 for
  learner review.
- Reorganized the proposed tickets into three outcome slices: completed Test
  Center learner tutoring, assigned-teacher shared replies, and public teaser
  with admin transcript archive. The common tutor contract is part of the
  first end-to-end slice rather than a stand-alone infrastructure ticket.

## Owner decisions already recorded

The spec preserves the decided requirements: TOEFL ITP Level 1 only at launch;
modular course profiles; text-only homepage teaser; three successful exchanges
per browser session; visitor-language replies; registration and WhatsApp
invitation clarifying manual class access; one-year anonymous transcript
retention starting at first record creation; operator/admin-only archive;
provider-side storage disabled; retry within an unconsumed exchange after
provider failure; and a reminder not to enter personal information.

Test Center Ask Miko is available for incorrect and omitted questions in a
completed assigned attempt. Its Indonesian explanation preserves English source
quotations, does not reveal the keyed letter or exact option, and remains
separate from scores and reHEARse learning history. Visible learner, AI, and
teacher turns are saved append-only with the attempt. The assigned teacher may
reply visibly, may decide to disclose the answer, and is marked unread until
the learner returns. AI receives teacher guidance but still cannot disclose the
key. The learner and assigned teacher can reopen the conversation; its lifetime
matches the indefinitely retained attempt.

## Artifacts

- [LFL-128 spec](./LFL128_ASK_MIKO_PLAN.md)
- [LFL-128 proposed tickets](./LFL128_ASK_MIKO_TICKETS.md)
- [Ask Miko naming extension](./ASK_MIKO_NAMING_DICTIONARY.md)
- [Project naming dictionary](./NAMING_DICTIONARY.md)
- [D054/D055](./DECISIONS.md#d054--learner-facing-ask-miko-question-tutoring-lfl-128)

## Open gate and verification

No unresolved product behavior was identified in the recorded decisions. The
owner should review the three ticket outcomes and dependency order before
implementation. A later explicit start instruction is required; this receipt
does not authorize implementation.

Reviewed source included `src/app/page.tsx`, the completed learner review in
`src/components/test-center/diagnostic-test.tsx`,
`src/app/api/test-center/diagnostic/run/[attemptId]/route.ts`,
`apps/protefl-center/src/adapters/postgres-diagnostic.ts`,
the teacher review in `src/components/test-center/resources.tsx`, the existing
Clippy route/provider, and the ProTEFL diagnostic adapter.

`git diff --check` passed. No application tests, builds, provider requests,
database changes, or deployment actions were run.
