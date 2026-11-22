# LFL-139 — AM-03 public Ask Miko teaser and transcript archive

Status: source implementation checkpoint. Local acceptance and deployment are
recorded in the later [LFL-142 receipt](./LFL142_ASK_MIKO_ACCEPTANCE_RECEIPT.md);
live provider output has not been evaluated. Its visitor-language matching
behavior below was superseded by D058/LFL-144: current homepage AI instruction
is Bahasa Indonesia with original English source text preserved.

## Scope and changes

Implemented a text-only homepage tutor for TOEFL ITP Level 1, a three-successful-
exchange browser-session cap, and an admin-only anonymous transcript archive.
The homepage shows the provider/storage notice and personal-information reminder
before its composer. At this checkpoint it was instructed to reply in the
visitor's language; D058/LFL-144 supersedes that behavior. For pasted
multiple-choice exercises it may identify the answer and gives explicit hints
about where to find supporting evidence. D055 and the ticket were corrected to
match the owner's original selection; the stricter no-answer policy remains
limited to D054's Test Center context.

- Added the provider-neutral `homepage_teaser` request variant with its own
  prompt version and context-specific instruction. Provider calls continue to
  use `store: false`; the provider receives no account ID, session cookie, or
  session hash.
- Added `migrations/050_ask_miko_homepage_teaser.sql` for separate anonymous
  session, conversation, and visible-message records. The first visitor turn
  starts a one-year expiry. Failed generation preserves the visitor turn for
  retry and does not increment `exchange_count`; the successful exchange cap is
  enforced under a server-side session lock.
- Added the HTTP-only session cookie, hashed server-side, and the homepage
  teaser UI. At the limit, the composer is disabled and the visitor sees
  `/register` and the configured WhatsApp link, with a note that account
  registration is not class enrollment and access requires a manually issued
  code.
- Added an admin-only archive list and transcript detail page with expiry
  dates and no export controls. Learner, teacher, and unauthenticated pages
  cannot read raw teaser content.
- Expired transcripts are denied by every read path and request-time cleanup
  remains a fallback. LFL-140 adds a restartable database-clock scheduler for
  physical deletion at the recorded expiry; migration/deployment and timed
  runtime evidence are tracked separately. Do not claim production cleanup
  until those gates pass.
- Updated the LFL-128 spec, ticket, D055, naming extension, and identifier
  inventory.

## Checks and pending evidence

- `node scripts/generate-naming-inventory.mjs` — wrote 30,304 identifier
  entries to `docs/NAMING_INVENTORY.tsv`.
- `node_modules/.bin/tsc --noEmit` — passed.
- Scoped ESLint over the changed TypeScript/TSX files — passed with no errors.
- `git diff --check` — passed.
- `node_modules/.bin/next build` — passed; the homepage, teaser API, and both
  admin archive routes appear in the optimized route output.
- Automated tests were not run in this pass. No tests were added.
- The migration is not applied. Provider output evaluation, three-exchange
  refresh and retry journey, notice/limit/registration flow, anonymous session
  boundary, retention expiry/removal, admin-only access, migration/container
  verification, and classroom acceptance remain pending.

## Privacy and rollback

The anonymous transcript is associated with a digest of the session cookie and
has no learner/account relation. Visitor text and visible Ask Miko replies are
stored in the reHEARse database for the agreed one-year period; only admins can
read raw transcript content. The provider receives the visitor text and
visible prior turns with `store: false`, without identity or session IDs.

Before migration application, rollback is a source revert. After application,
preserve unexpired transcripts when rolling back the UI or provider code;
removing the tables would destroy still-retained visitor records. Expired-row
cleanup is allowed as the D055 retention deletion.

AM-03 is source-complete; its acceptance verification remains pending. AM-01
and AM-02 acceptance also remain pending. AM-04 was later authorized under
LFL-141; see `docs/LFL141_AM04_ASK_MIKO_INTEGRATION_RECEIPT.md` for that
separate source implementation and its remaining acceptance gates.
