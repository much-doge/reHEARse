# ProTEFL Course Companion and Test Center

The Test Center shares reHEARse's Next.js build and authenticated session
adapter. Its assessment content, assignments, attempts, results and scoring
remain a separate domain under D027; they do not enter listening-learning
history or diagnostics. See `AGENTS.md` and `docs/PRODUCT_CHARTER.md`.

## Continue or add a package

Read [the repository continuation guide](../../docs/CONTINUATION.md),
[the new-package checklist](docs/NEW_PACKAGE_CHECKLIST.md) and
[the full bootstrap guide](docs/FULL_TEST_BOOTSTRAP.md). Use
[the change ledger](../../docs/CHANGE_LEDGER.md) for active Work IDs and dated
receipts. The checklist maps the descriptor, source content, server loader,
migrations, asset tracing and deployment gates.

## Implemented boundary

- Teacher/admin resource catalogue and access codes; separate additive learner
  assignments with pinned section and playback settings.
- Structured Listening, Structure/Written Expression and Reading interfaces;
  full and supported single-section attempts, timers, immutable answers/results.
- Post-completion review, focused retries, teacher section resets and history.
- Teacher-only cohort/item review, Listening transcripts and Ask Clippy.
  Clippy's current free-form Indonesian teacher note is defined by D050/D051
  and LFL-121; candidate interface text remains English.
- Server-enforced role, assignment, scope, attempt, media and review boundaries.

Registered forms are Volume 1 Test A and Volume 3 Test A (50/40/50), and May
2005 Listening only (50/0/0). The explicit catalogue is
`src/application/diagnostic-package.ts`. Files present under `content/` do not
by themselves make a form routable, published or assigned.

## Source and delivery

`content/` holds versioned assets authorized for tracking for specific forms.
`private/` is ignored staging for new/unreviewed source material. Existing
source permissions do not extend automatically to another test. Candidate
screens use editable question/option/passage data; source-page renders are
comparison evidence only. Keys, full source archives and teacher transcripts
must remain behind the appropriate server/review boundary.

Diagnostic audio currently uses protected bundled files, separately from
reHEARse learning activity object storage. Preserve this distinction when
planning upload size, privacy and bandwidth.

The latest recorded release and unresolved authenticated browser/classroom
gates are linked from the continuation guide and ledger. A passing build or
publication record does not establish classroom acceptance.
