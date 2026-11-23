# LFL-151 — Lively shared Ask Miko chat and 90-second response window

Status: source-complete. Production deployment is not recorded by this
receipt.

## Incident evidence

The supplied screenshot shows an Ask Miko learner turn saved without a reply,
followed by the retryable `provider_unavailable` state. A read-only PCT128
inspection found healthy app image `rehearse-app:738765b`, model
`gpt-5-nano`, and `OPENAI_TIMEOUT_MS=30000`. A sanitized two-hour log scan
found no `ask_miko_generation_failed` event. The live image predates that
content-free failure logging, so the screenshot's precise provider error is
unknown. The 30-second timeout is a confirmed configuration weakness and a
plausible cause, not a proven diagnosis of that individual request.

## Implemented

- Ask Miko now reads its own `ASK_MIKO_TIMEOUT_MS`, defaults to 90,000 ms,
  accepts up to 300,000 ms, and no longer inherits the shorter general
  `OPENAI_TIMEOUT_MS`. General feedback and Clippy timeouts remain unchanged.
- Added the dedicated setting to development/production Compose configuration
  and `.env.example`.
- Homepage, Test Center learner, and Test Center teacher views now share
  `AskMikoChatTimeline`, common role-aligned message bubbles, progress bubble,
  responsive layout, arrival/copy animation, and reduced-motion behavior.
- Miko's warm status phrases progress at 0, 10, 30, and 60 seconds, in
  Indonesian on the homepage and English in Test Center. The copy is
  characterful without pretending Miko is using hidden tools or seeing live
  provider stages. Teacher reply saving uses the same visual treatment with
  honest teacher-action language.
- Learner and visitor prompts remain visible immediately. Teacher replies now
  also appear immediately while saving; failure retains the existing
  idempotent retry behavior.
- D064, AM-07, the Ask Miko naming extension, and the generated identifier
  inventory record the implementation.

## Code review

### Intent

- One reusable timeline now supplies the same message and wait presentation to
  all three requested surfaces. Surface-specific labels, language, endpoints,
  roles, privacy messages, and retries stay with their existing callers.
- The animated status sequence and 90-second timeout match the owner's
  decisions. The progress language makes no claims about model-internal work.

### Standards and safety

- The change does not modify provider payloads, persistence, retention,
  authorization, Test Center question eligibility, or D054's no-key guard.
- Generic feedback and Clippy continue to use `OPENAI_TIMEOUT_MS`.
- Reusable progress state cleans up timers/animation frames; reduced-motion
  preferences disable decorative motion; chat auto-scroll stops following
  when a reader has scrolled upward.
- The latest inventory was generated in a source-only snapshot to avoid
  including concurrent uncommitted work outside LFL-151.

## Verification

- `corepack pnpm run lint` — passed.
- `corepack pnpm run typecheck` — passed.
- Focused Ask Miko provider factory and chat phrase tests — 6 passed,
  including timeout default/override/maximum-bound rejection and staged copy.
- `corepack pnpm run test` — 66 files, 283 tests passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.
- Development Compose configuration validation — passed.
- Production Compose config could not be validated locally because the
  protected production environment variables are not present in this
  workspace; no secret values were read or printed.
- Generated identifier inventory and `git diff --check` — passed.

## Remaining evidence

- PCT128 has not been updated by this receipt. No provider-backed canary or
  authenticated learner retry was issued. The individual failure cause
  remains unconfirmed until a request on the safe-logging release reports its
  allowlisted failure category.
- Responsive visual, keyboard, screen-reader, and classroom review remain
  separate acceptance gates.
