# LFL-153 — Student Ask Miko review experience

Status: deployed to PCT128 on 2026-11-23.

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

The release `/opt/rehearse/.releases/3fdb164-lfl153` was built as an app-only
overlay on the source tree identified by the running app's Compose labels,
`/opt/rehearse/.releases/62bba56-on-d8bb81c`. Only these three runtime files
were overlaid: `ask-miko-thread.tsx`, `diagnostic-test.css`, and
`diagnostic-test.tsx`. The overlay archive SHA-256 is
`45b1cbfb339de5ef6df52778b6e0d3209ea8d4f9000b7267a20f89d2f72fdc87`.

Production Compose validation and the PCT128 app image build passed. The image
is `rehearse-app:3fdb164-lfl153`, digest
`sha256:c4d131869e90c4fedd9a7892fe01a29a9f56e5795e3a37972c6bcad5b23968f9`.
Only the app container was recreated; it is healthy with zero restarts.
PostgreSQL stayed at container
`b8d72c028dc252b4d53fb7df208e51ca9d0c7af99ea6d87fb7618095603b03e3`, and the
Ask Miko retention scheduler stayed at
`dbe454009acb673497d74089e1f1538973fac3285304b8af04c9fa6d2b34468d`; both
have zero restarts. No migration or database write was performed. LAN and
public HTTPS `/api/health` returned `health.v1` OK; the signed-out Test Center
route retained its expected `307` sign-in redirect.

The first staging build used a different existing release directory that
lacked the shared timeline component and failed before deployment. Inspection
of the live container's Compose labels identified the complete source tree;
the failed scratch release was retained separately, production was untouched,
and the corrected production build passed.

The browser check reached the sign-in page because no authenticated browser
session was available. The authenticated learner page, mobile layout, and
classroom use remain unverified.

## Rollback

Restore `rehearse-app:62bba56-on-d8bb81c` using
`/opt/rehearse/.releases/62bba56-on-d8bb81c`. No database rollback is required.
