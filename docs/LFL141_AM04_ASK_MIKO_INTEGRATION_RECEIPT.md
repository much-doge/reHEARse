# LFL-141 — AM-04 Ask Miko integration and usability pass

Status: source integration checkpoint. Local acceptance and production release
are recorded in the later [LFL-142 receipt](./LFL142_ASK_MIKO_ACCEPTANCE_RECEIPT.md).
Mobile, keyboard, screen-reader, and classroom review remain unverified.

## Scope and changes

AM-04 connects the homepage teaser, learner question conversation, assigned-
teacher replies, and admin archive while preserving their separate storage,
role, retention, and provider boundaries. The owner authorized this work on
2026-11-22 after the source implementation for LFL-140 exact-expiry scheduling.

- Added homepage navigation and a hero shortcut to the Ask Miko section, plus
  an admin-only archive link in the signed-in admin homepage footer.
- Updated archive page language to call saved visitor/Ask Miko exchanges
  conversations. Added a glossary note distinguishing this text chat from a
  listening transcript; legacy internal “transcript” identifiers remain for
  compatibility.
- Added explicit first-use empty states and polite loading, waiting, and message
  log announcements across homepage, learner, and teacher conversation views.
  The existing focus-visible treatment remains in place. Small-screen layouts
  stack the learner and teacher conversation headers and action controls.
- Added `clientMessageId` to learner and teacher message requests and the visible
  conversation DTO. Migration 052 persists the idempotency key with a
  conversation/role-scoped unique index. Learner transport recovery reloads the
  saved conversation and offers retry for the same pending turn. Repeated
  teacher submissions with the same key return the existing saved message.
  Provider history still contains only visible message roles and text; the
  idempotency key is not sent to Ask Miko.
- Updated the Ask Miko naming dictionary, generated identifier inventory, AM-04
  ticket, plan, and change ledger.

## Verification and limits

- `node_modules/.bin/tsc --noEmit` — passed.
- Scoped ESLint over changed TypeScript/TSX implementation files — passed.
- `node scripts/generate-naming-inventory.mjs` — wrote 30,458 identifier
  entries to `docs/NAMING_INVENTORY.tsv`.
- `git diff --check` — passed.
- `node_modules/.bin/next build` — passed; the homepage, teaser API, learner and
  teacher APIs, and admin archive routes appear in the production route output.
- Automated tests were not added or run.
- Browser-based desktop/mobile journeys, keyboard-only inspection, screen-reader
  review, database-backed duplicate/recovery behavior, and provider canaries
  were not run. AM-01 through AM-03 role-based acceptance remains pending.
  Migration 052 is unapplied; no deployment or classroom verification is
  claimed.

The exact-expiry scheduler remains separately recorded in LFL-140. Migration
051 and the scheduler service must be deployed before timed physical deletion is
active; request-time expiry denial remains in place meanwhile.

AM-04 source integration proceeded at the owner's explicit direction while
AM-01 through AM-03 acceptance evidence remains pending. This is not a waiver of
the release acceptance gate recorded in the ticket.

## Privacy, access, and rollback

The homepage archive remains limited to admins and retains its one-year expiry
policy. Test Center conversations remain attached to completed attempts and
visible only to their learner and assigned teacher under existing server
checks. No score, result, or attempt data changes. `clientMessageId` is an
opaque retry key, not identity; it is persisted only for visible Test Center
messages and excluded from provider history.

Before migration 052 is applied, rollback is a source revert. After application,
retain the additive column and unique index while rolling back application code;
removing them would break retry-safe message submission. LFL-140 migration 051
and its scheduler remain a separate rollout.
