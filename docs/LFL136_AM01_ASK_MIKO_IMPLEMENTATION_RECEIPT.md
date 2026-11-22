# LFL-136 — AM-01 Ask Miko implementation receipt

Status: source implementation checkpoint. Local acceptance and deployment are
recorded in the later [LFL-142 receipt](./LFL142_ASK_MIKO_ACCEPTANCE_RECEIPT.md).

## Scope

Implemented AM-01 only: learner-facing Ask Miko for incorrect or omitted
questions in completed assigned Test Center attempts. AM-02 assigned-teacher
thread access/replies and AM-03 homepage teaser/archive remain unimplemented.
No package data, answer key, score, attempt result, retake behavior, deployment,
or publication was changed.

## Changes

- Added a provider-neutral Ask Miko application contract and an OpenAI Responses
  adapter using existing feedback-provider configuration and `store: false`.
- Added the Test Center question-conversation and append-only message migration.
  The attempt foreign key uses `ON DELETE RESTRICT`, matching indefinite
  conversation retention. The migration has not been applied to a database.
- Added owner/role/completion/missed-question authorization, server-side pinned
  package and key resolution, Listening transcript grounding, Reading passage
  grounding, exact Structure sentence text and an A-D-to-underlined-phrase map,
  retryable saved learner turns, effective teacher-reset review source
  selection, and server validation that rejects keyed letters or exact keyed
  option text before reply persistence. The Test Center prompt is versioned as
  `ask-miko-test-center.2026-11-22.v2` for the underline-aware context.
- Removed keyed answer fields from candidate attempt state, attempt-history
  page props, and learner review UI. Learner response/outcome summaries remain.
- Added the Ask Miko thread control to incorrect/omitted question detail with
  the saved-attempt and personal-information notice.
- Updated the Ask Miko naming extension and regenerated the full identifier
  inventory.

## Checks completed

- `node scripts/generate-naming-inventory.mjs` — wrote 29,622 identifier
  entries.
- `node_modules/.bin/tsc --noEmit` — passed.
- `node_modules/.bin/eslint apps/protefl-center/src/adapters/postgres-diagnostic.ts src/application/ask-miko.ts src/adapters/feedback/openai-ask-miko-provider.ts src/adapters/feedback/ask-miko-provider-factory.ts src/app/api/test-center/ask-miko/route.ts src/components/test-center/ask-miko-thread.tsx src/components/test-center/diagnostic-test.tsx` — passed.
- `git diff --check` — passed.
- `node_modules/.bin/next build` — passed; `/api/test-center/ask-miko` was
  included in the optimized route output.

## Pending evidence and limits

- Automated tests were not run in this pass. AM-01 acceptance remains pending
  for wrong/omitted behavior across all sections, access denials, complete
  candidate payload key absence, no result mutation, provider payload/privacy,
  safe-failure retry, and reopening from a learner journey.
- No live provider request or AI output evaluation was performed. The key-leak
  guard is a server-side lexical check backed by explicit prompt constraints;
  it cannot prove that every semantic paraphrase is withheld without output
  evaluation.
- No database migration application, container build, deployment, or
  classroom/learner journey was performed. `pnpm` is unavailable in this
  environment; the local compiler, linter, inventory generator, and Next.js
  build binaries were used directly.
- The notice states that the conversation is visible to the assigned teacher,
  as agreed. The teacher read/reply interface is AM-02 and is not yet present,
  so teacher visibility is not delivered by this AM-01 slice alone.

## Privacy and rollback

The provider request includes the current question, options, learner response,
private keyed option, source context, and visible conversation text, with no
learner, account, candidate, assignment, attempt, resource, conversation, or
session identifiers. Provider storage is disabled. Application logs do not
receive prompt, key, transcript, learner message, or provider reply values.
Conversation rows remain linked to the attempt indefinitely.

Before migration application, rollback is a code revert. If the migration has
been applied later, preserve the conversation tables and their data when
rolling back application code; dropping them would destroy indefinitely
retained learner evidence. No live data was changed by this work.

## State

AM-01 remains in progress pending the acceptance evidence above. AM-02 and AM-03
remain proposed. No external provider was contacted and no release action was
taken. Pre-existing user-owned output files remain unstaged and untouched.
