# LFL-148 — Ask Miko question chat

Status: deployed to PCT128. Source commit: `fb84423`. Deployment date:
2026-11-23.

## Outcome

The learner and assigned-teacher Test Center Ask Miko conversations now use a
familiar chat presentation. The feature title remains **Ask Miko**, while the
tutor message author is **Miko**. Learner messages sit on the right; Miko and
teacher messages sit on the left. Messages have clear role labels, readable
wrapping, no avatars, and distinct but restrained colors.

The message stream is the only scrolling region. It follows the newest message
when opened or updated while the reader is already near the bottom, and does
not move a reader who has scrolled upward. The message composer is visually
attached to the chat panel, grows to approximately six lines, and keeps an
explicit Send control. Enter creates a newline; Shift+Enter submits. The
existing save, retry, error, access, provider, and persistence behavior is
unchanged.

## Changed boundaries

- `src/components/test-center/ask-miko-thread.tsx`: learner chat markup,
  role labels, scroll anchoring, composer auto-grow, and keyboard handling.
- `src/components/test-center/teacher-ask-miko-thread.tsx`: matching teacher
  chat behavior and keyboard handling.
- `src/components/test-center/diagnostic-test.css` and
  `src/components/test-center/resources.css`: responsive bubbles, attached
  composers, narrow-screen layout, focus rings, reduced-motion behavior, and
  messages-only scrolling.
- `GLOSSARY.md`, the Ask Miko naming extension, D061, the LFL-148 plan/ticket,
  the change ledger, and the generated identifier inventory record the shared
  vocabulary and acceptance boundary.
- No API, persistence, provider, retention, authorization, attempt, result,
  or deployment configuration changed.

## Verification

- `corepack pnpm run lint` — passed.
- `corepack pnpm run typecheck` — passed.
- `corepack pnpm run test` — 65 files, 273 tests passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.
- `node scripts/generate-naming-inventory.mjs` — regenerated 30,931 complete
  identifier entries.
- `git diff --check` — passed.

## Deployment evidence

- Target: PCT128, Compose project `rehearse`, public host
  `https://rehearse.najala.org`.
- Release: `/opt/rehearse/.releases/fb84423`, cloned from the active release
  and overlaid only with the seven reviewed LFL-148/LFL-147 runtime files.
- Image: `rehearse-app:1de97fa`, digest
  `sha256:db00bd97bad0b2a5ce7790532ecfb8b14559b165e5d5bb9dfa22a31be4e9bb51`.
- Backup: `/opt/rehearse/.backups/lfl148-before-20261123.dump`, 4,433,033
  bytes, mode 600; `pg_restore --list` passed.
- App-only recreation completed. PostgreSQL container
  `b8d72c028dc252b4d53fb7df208e51ca9d0c7af99ea6d87fb7618095603b03e3` and
  retention scheduler container
  `dbe454009acb673497d74089e1f1538973fac3285304b8af04c9fa6d2b34468d` were
  unchanged.
- LAN and public `/api/health` returned the expected `health.v1` OK response.
- Signed-out boundaries remained intact: teaching page `307`, learner Ask
  Miko API `401`, teacher Ask Miko API `401`.
- Rollback: recreate the app from the preserved prior release
  `/opt/rehearse/.releases/5c6048ecd9fee67e87006f8bebb27af910225890` and its
  prior image `rehearse-app:5c6048ecd9fee67e87006f8bebb27af910225890`.

## Code review

- **Intent:** Both learner and teacher surfaces use the accepted D061 bubble
  alignment and composer rules. The current message contracts and API calls are
  untouched. Shift+Enter calls the existing send path; ordinary Enter remains
  available for multiline teaching questions. Message scroll anchoring uses a
  near-bottom threshold and preserves an upward reading position.
- **Standards and safety:** The components remain client-only where browser
  state is required. The visible log and composer retain semantic labels and
  keyboard focus. No new provider call path, stored data, personal data, or
  answer-key exposure was introduced. Reduced-motion styling avoids forcing
  smooth scrolling for users who request less motion.
- **Known limitation:** Deployment is verified at the HTTP/container boundary,
  but this environment has no browser automation fixture for an authenticated
  completed Test Center attempt. Human visual, keyboard, and screen-reader
  review remain open acceptance gates.

## Rollback

No schema or data rollback is required. Recreate the app from the preserved
prior release and image listed above; the source commit remains available for
the next source-level change.
