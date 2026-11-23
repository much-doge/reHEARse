# LFL-153 — Student Ask Miko review experience

Status: source complete on 2026-11-23; deployment pending.

## Outcome

Opening completed-answer review now selects the first incorrect or omitted
question. Its saved Ask Miko conversation and composer appear open immediately;
there is no extra initial Ask Miko button. Selecting a different missed item
opens that item's conversation. Correct answers remain ineligible for Ask Miko.

The student chat card, notice, timeline, message bubbles, and composer now use
the homepage's lighter card, palette, spacing, and rounded treatment. In the
completed student review, a selected incorrect option is red; a correct
selection and active test selections retain their prior green treatment. This
presentation state is derived from the learner's selected option and existing
review outcome and does not add answer-key data to the candidate interface.

## Preservation

- D054 missed-question eligibility and hidden answer key remain unchanged.
- Saved conversations, assigned-teacher visibility, message order, unread
  markers, retries, keyboard behavior, and provider payloads are unchanged.
- No database migration or attempt/package mutation is part of this change.
- Only the student review's selected wrong option receives the red review state.

## Verification

- `corepack pnpm lint` — passed.
- `corepack pnpm typecheck` — passed.
- `corepack pnpm test` — 66 files and 283 tests passed.
- `corepack pnpm build` — passed.
- Naming inventory regenerated: 31,441 entries.
- `git diff --check` — passed.
- The aggregate `pnpm check` wrapper could not run because `pnpm` is not on
  this shell's PATH; each of its four constituent checks was run through
  Corepack and passed.

Authenticated browser and classroom review have not been performed.

## Deployment

Pending. Release will be an app-only overlay on the current PCT128 production
release. PostgreSQL and the Ask Miko retention scheduler must remain untouched.

## Rollback

Restore the previously active PCT128 app image and release tree. No database
rollback is required.
