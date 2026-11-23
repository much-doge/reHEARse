# LFL-150 — Flexible Test Center Miko and live response UX

Status: deployed to PCT128 with LFL-151 on 2026-11-23. Source commit:
`fee40d3`; release commit: `d8bb81c`. Deployment evidence is recorded in the
[LFL-151 receipt](./LFL151_ASK_MIKO_WAITING_UX_RECEIPT.md).

## Incident review

The owner's screenshot showed a saved learner prompt, an empty-looking
conversation while generation was pending, and the generic retry notice. A
read-only PCT128 check found one completed attempt and one Ask Miko thread for
the supplied assignment: one learner message, no Miko reply, and one pending
learner turn. Message text and account data were not queried.

PCT128 was running `gpt-5-nano`, medium reasoning, a 4,000 output-token cap,
and a 30-second timeout. The previous application mapped all provider errors
to `provider_unavailable` and emitted no safe provider error code. A sanitized
12-hour app-log scan found no matching Ask Miko error codes. The specific
provider failure therefore cannot be determined from the available logs; it
could not be attributed to the output cap or timeout with confidence.

The code review found that Test Center's system prompt still mandated a
concept-first frame, fixed progression, quote-length rules, and low text
verbosity. The learner component also waited for the whole server response
before displaying the saved learner turn and used a static status outside the
message stream. The homepage already used adaptive narration, an immediate
visitor bubble, and animated typing. D062 was explicitly homepage-only.

## Outcome

- D063 removes fixed response order, required labels, prescribed quote length,
  low text verbosity, and app-defined output-token and output-character
  ceilings for both Ask Miko contexts. Provider/model ceilings still apply.
- Bahasa Indonesia instruction, original English study text, teacher guidance
  in the conversation, and the server-side no-key guard remain. Miko does not
  reveal the keyed letter or exact keyed option.
- The learner's prompt appears immediately. An accessible animated typing
  bubble appears in the chat and stops on success or failure. Saved-turn retry
  is attached beneath the learner's message. Reduced-motion preferences
  disable the dot animation.
- Provider failures now log only `ask_miko_generation_failed`, the context
  kind, and a sanitized failure category. No prompt, item, answer, transcript,
  chat, learner ID, attempt ID, or provider payload is logged.
- Migration 053 removes the two Ask Miko message-length checks. A read-only
  production schema check confirmed the exact constraint names before adding
  the migration. Existing conversation and teaser rows are not rewritten.

## Code review

### Intent

- The old Test Center prompt imposed the rigid narration that the owner
  objected to. It is replaced with adaptive, conversational guidance under
  `ask-miko-test-center.2026-11-23.v6`.
- The prior 4,000-token provider ceiling and 6,000-character schema/storage
  checks could terminate or reject longer responses. The Ask Miko provider no
  longer sends `max_output_tokens`; application and storage output-size checks
  are removed. The existing 4,000-character learner input cap, 80,000-byte
  provider-request bound, and provider timeout remain.
- The student's empty waiting canvas was caused by not rendering the saved
  turn until the API returned. Optimistic rendering and an in-chat typing
  bubble address that gap.

### Standards and safety

- `replyGivesKey` and D054's keyed-answer prohibition remain in the server
  path. Failure logs contain only an allowlisted safe category and context
  kind.
- Provider requests remain non-stored, authorized, item-bound, and without
  learner or attempt identifiers. Existing question context and conversation
  continuity behavior are unchanged.
- The increased potential reply size can increase provider usage and saved
  transcript volume. Model/provider limits remain; this change removes only
  the application's output ceilings.
- No live provider retry was issued for the saved learner turn.

## Verification

- `corepack pnpm run lint` — passed.
- `corepack pnpm run typecheck` — passed.
- `corepack pnpm run test` — 65 files, 273 tests passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.
- `node scripts/generate-naming-inventory.mjs` — 30,967 identifier entries.
- `git diff --check` — passed.
- `corepack pnpm run check` could not invoke its nested bare `pnpm` command in
  this shell. Its lint, typecheck, full test suite, and build steps were run
  individually with `corepack pnpm`; all passed.
- PCT128 read-only checks confirmed the model settings, pending saved turn,
  absence of prior provider error codes, and migration constraint names.

## Deployment and remaining review

The app and migration 053 were deployed together under LFL-151. The app is
healthy, access boundaries and data preservation were checked, and the current
Ask Miko timeout is 90 seconds. No authenticated learner retry or provider
canary was issued; the original provider failure remains undiagnosed. Human
visual, screen-reader, keyboard, and classroom review remain unverified.
