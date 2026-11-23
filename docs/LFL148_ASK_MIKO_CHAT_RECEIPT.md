# LFL-148 — Ask Miko question chat

Status: source_complete. Source commit will be recorded after the feature
commit. Not deployed; deployment remains a separate release gate.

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
- **Known limitation:** This environment has no browser automation fixture for
  an authenticated completed Test Center attempt, so final visual and real
  keyboard/screen-reader review remain release gates. Local production build
  and static review passed.

## Rollback

Revert the LFL-148 source commit. No schema or data rollback is required.
