# LFL-193 — Ask Miko formatting

## 2026-12-18 — Racing Rosé and quoted box labels

PCT128 via tailscale0, /opt/rehearse/.releases/lfl197-b5d96aa, app b5d96aa sha256:e88d16434b81f03b20ac9670cda5059726a786cd5427d447fb759c2e482b4514, source 4e40a91607456afdaf83b0bc38984d6d375796186dcba2f9da7999d8e7779f12. Rollback /opt/rehearse/.releases/lfl196-25d0a43 with explicit lfl196. Verified pre-lfl197-b5d96aa.dump checksum and decode. No schema change, head 065, recent activity 0. PostgreSQL and scheduler unchanged. Disposable DB with lfl195 tools matched migrations, async 202 at 172ms, reply at 4203ms, queue empty. Live provider and hosted smoke passed before and after. Public home/login/health/diagram asset 200, Teaching redirect 307/API 401. Public Chromium synthetic embedded quote graph changed from code to themed image. First immediate API POST after navigation lost session on reload; subsequent warmed browser 202/reload showed Listening diagram. Reading edge with parentheses still fell back; quoting the edge alone rendered. Authenticated classroom not retested.

## 2026-12-16 16:19 WIB — hosted Mermaid follow-up

PCT128 via tailscale0, app only: /opt/rehearse/.releases/lfl196-25d0a43, commit 25d0a43, image sha256:c6c8d267a4fbdb0e3e20c299c7dd59b26e6468de5f42ed013b84a742dd4b0d06. Source SHA-256 cee855539ff3a3d4190e751dc99edc08b7f16b5eece8b45984ff522fc85fcc89. Rollback: /opt/rehearse/.releases/lfl195-8a3a620, explicit lfl195. Pre-switch dump .backups/pre-lfl196-25d0a43.dump decoded and checksum verified. No schema change (065); recent activity 0, PostgreSQL and scheduler unchanged. Isolated DB async 202 → one pair, queue empty. Live provider and public teaser passed before/after. Public health/home/login/diagram JS 200, signed-out Teaching 307/API 401. Chromium synthetic response on public home: raw code before, 213×1045 image after. Real anonymous Listening Part B request: 202, reload, image height 370, no raw code fallback. Private roles/classroom not retested.

15 December 2026 · Owner accepted the four-round consolidated plan. Additional latency requirements below. Separate owner authorization to deploy immediately followed; see receipt below.

## Hosted deployment · 15 December 2026, 21:13:42 WIB

- PCT128 `/opt/rehearse/.releases/lfl195-8a3a620`: copied lfl194 and verified all 33 changed source paths against the approved `8a3a620ca84e230cee4eedb100d22dc768436ac4` archive. App `sha256:238acc470f29d4fb7550f8ce8ceeba79087e5b10fd0513d519c6d2bbbbf4e15e`, tools `sha256:b21eece79e55f72a1e01576a06a1df47a24e5c56941832a6cb6fb1ebfce5589b`. Candidate isolated DB reached 065 via mounted release migrator and previous tools runtime; live 202 → formatted Indonesian reply 6.205 s. New tools image carried matching SQL and applied only 065 to production.
- Pre-switch `/opt/rehearse/.backups/pre-lfl195-8a3a620-2110.dump` (0600, 6,601,978 bytes, SHA sidecar verified, full pg_restore decode). One recent in-progress attempt, last signal 21:07:10 WIB; owner explicitly requested immediate deployment after being informed of activity. Classroom impact unknown. First switch rolled back automatically because I probed the wrong guest loopback binding. Confirmed `docker port` and HTTP 200 at 192.168.8.63:3001 before repeating only app recreation. PostgreSQL and retention scheduler IDs/start times unchanged. Rollback: retained `/opt/rehearse/.releases/lfl194-c298e9e`, explicit lfl194 app only, retain additive 065. No dev1 or GitHub changes.
- Healthy lfl195, live gpt-5.4-nano and hosted teaser passed. Public health/root/login/diagram 200, Teaching 307, private APIs 401, admin 404 signed out. Chromium 390 px: 202 and bold response after reload 31.004 s; separate no-reload 202 in 1.057 s, reply in 5.409 s. Both fit viewport. Samples include browser/network time, not provider percentiles. No pending job at queue check. Authenticated hosted journeys, participant continuity and sustained timing not verified.

## Owner request
Make replies readable and consistent on the homepage, in learner question review and in teacher views. Teach Miko how to use formatting, not only how to display it. Explore Markdown and Mermaid. Do not assume either a mandatory template or a chart per answer.

## Evidence and existing decisions
The reported teacher thread displays literal emphasis and list markers. `src/components/ask-miko-chat-timeline.tsx:118` wraps messageText in a paragraph. The homepage teaser, learner thread and teacher thread use this timeline; teacher forum and individual review reuse the teacher thread. The admin anonymous-conversation reader is separate. `src/adapters/feedback/openai-ask-miko-provider.ts` has two system prompts and a string replyText. D054/055 separate public and private context; D058/059 preserve natural Indonesian teaching and English evidence; D060/061/064 preserve continuity, progress and chat interaction. LFL-159 protects conversational follow-through. LFL-192 protects Teaching first load.

## Owner decisions — round 1, 15 December 2026

- 1A: Format Miko replies and teacher-authored messages wherever shown. Learner and anonymous visitor text stays literal, including asterisks and blanks.
- 2A plus owner amendment: adapt depth to the request and give the learner a reason to continue (“bait”). Both prompts should invite a relevant next turn, not just deliver a monologue. Preserve LFL-159: if the learner accepts, deliver what was offered instead of repeating the invitation. This already appears explicitly in the review prompt; cover the homepage too.
- 3A: Support Mermaid in this phase. Miko may proactively diagram a useful relationship and respond to explicit requests. Do not require diagrams on every turn.
- 4B: Polish message content, bubbles, spacing, hierarchy and readability across all requested surfaces. Preserve composer and navigation behavior.

### Deferred by owner — 4C, not dropped
After reviewing the first phase on desktop and mobile, revisit the full chat experience as a separate plan: composer, formatting toolbar and conversation navigation. No delivery date, ticket or implementation approval implied.

## Implementation and acceptance baseline
1. Define one supported Markdown subset and examples for both prompts. Prefer a direct answer when asked, short explanations, emphasis for corrections and lists for genuine alternatives. Hints stay hints. No mandatory headings. Example: **A. length** → *long*. Use the adjective *long* to describe duration in *a long career*. Offer: “Kalau pakai *length*, bagaimana susunan frasanya?” On “gimana?”, show *the length of her career* and contrast the two meanings.
2. Share message rendering and typography, not conversation data. Keep stored source, IDs, schema, retrieval, retries and permissions unchanged. Preserve test blanks, literal punctuation, line breaks and English quotes. Do not execute raw HTML, fetch images or widen approved link policy. Preserve author labels and teacher guidance. No model switch, grading changes or Clippy redesign.
3. Render Mermaid locally, isolated and on demand; cover all diagram families that pass safety, accessibility and mobile readability checks, not a flowchart-only allowlist. No remote diagram service, active links, user configuration or external assets. Bound size, complexity and render time. Provide an equivalent explanation as text; malformed syntax or a missing renderer must not fail a turn, expose internal errors or hide surrounding text.
4. Prove parity using the same de-identified example on homepage, learner, teacher forum and teacher review at desktop and phone widths. Test old and new messages, incorrect Markdown, unsafe input, retry, scroll, copy, keyboard access, diagram failure and absence of diagram downloads for plain chat. Verify both prompts and real provider responses independently; run pnpm check and existing live gates before release. Keep rollout reversible without rewriting history.

## Owner decisions — round 2, 15 December 2026

- 1A: Normally offer one specific next step related to the explanation. Skip when brevity is requested, the exchange is ending or the public quota is exhausted. Do not withhold the answer. Test “yes” and “gimana?” as follow-ups.
- 2C and 3A: Support every Mermaid family that passes security and readability checks, including teacher-authored blocks typed manually. No toolbar this phase. Record tested support and fallbacks rather than promising every syntax works.
- 4A: Include all historical Miko and teacher messages, not just future ones. Always carry history forward, append never overwrite. Render stored source in place; if a migration becomes necessary, use additive, reversible records, not destructive conversion. Preserve identities, ordering, permissions, original text and retention. Never resurrect expired public chats.
- 5A: The private admin reader shows formatted messages and an original-text toggle for audit. Keep source literal. Never share private archive content across viewers.
- Opening a thread must expand the corresponding card in place, not a panel at the top. Apply to both the teacher forum and admin archive list. The forum currently mounts selected above topics and focuses its heading; the archive links to a detail route. Keep existing direct URLs usable. Do not jump on open, async load, diagram completion or close. Preserve a keyboard-accessible trigger and visible position. Never silently discard an unsent teacher reply or move the active card while the user is reading it.

## Owner decisions — round 3, 15 December 2026

- 1B: Use the visual bubble design across surfaces, not a switch between compact and visual. Emphasize corrections, English examples, grouping and legible inline emphasis. Keep answer length adaptive; a short answer need not contain a diagram. The A/B controls were for the mockup only.
- 2B: Multiple cards can remain open simultaneously without an artificial cap. Opening another card must not close others or lose drafts. Keep panels, drafts, loading, errors, retries and reply targets keyed by conversation. Opening is lazy; do not fetch every thread on page load.
- 3A: Show diagrams inline; activate to enlarge with zoom and pan. Support touch, keyboard-accessible controls, reset and close. Return focus and reading position to the original diagram.
- 4C: Natural follow-up invitations with occasional contextual quick replies. For example, after contrasting long and length: “Coba kasih contoh”, “Aku mau coba sendiri”, “Kasih soal serupa”. Do not bolt the same three choices onto every answer. This is a scoped exception to deferring the composer redesign, not approval for 4C from round 1.

## Owner decision — round 4, 15 December 2026

C: Send a selected quick reply immediately only when the composer is empty. Never overwrite an existing draft. Proposed guard: disable quick replies while any draft is present, including whitespace or ongoing text composition. Keep the draft editable; re-enable only when empty and otherwise eligible.

## Consolidated acceptance for review

- Same visual rendering for Miko and teacher content across homepage, learner review, both teacher entry points and private admin archive. Proposed Markdown subset: emphasis, strong, strikethrough, headings, quotes, lists, tables and code. Scope author-label styles separately from inline bold. Verify that learner and visitor text stays literal.
- On a single eligible tap, send exactly the selected text through the normal submission path once. Rapid double taps, stale buttons, pending requests, reloads and retry recovery must not duplicate turns. With a draft present, verify zero sends, zero quota consumption and unchanged text. Confirm one successful public exchange counts once. Staff cannot act as learners.
- Verify the prompt, preservation, access, fallback and performance checks above. Separate local test evidence from live provider, authenticated browser and deployment evidence.

Test lower cards in a long list with two drafts open, slow loads, a failed send and a successful reply that changes the sort key. Verify no jump or cross-thread send, including when a diagram closes. Confirm mobile enlarged diagrams remain legible without widening the chat. The earlier mockup tested layout only, not Mermaid or real sends.

Proposed: actionable suggestions only on the latest eligible visitor/learner turn following Miko, never on behalf of the learner from staff views. Suppress during pending sends, retries and exhausted sessions. No automatic sends on render or reload, no lost drafts or duplicate exchanges. Optional suggestions must fail independently of the answer. Check the existing strict provider schema before choosing a representation.

## Response time and reliability — owner amendment, 15 December 2026

Owner accepted witty bilingual wait notices at 0/10/30/60/90 seconds. Only promise safe navigation after durable acknowledgement. Prioritize a timely answer, allow more reasoning where useful, and explicitly notify the learner when a reply takes longer. Aim for a completed answer per accepted turn. Do not imply guaranteed availability or fabricate a successful response when the provider fails.

Observed on hosted lfl194: gpt-5.4-nano, medium, ASK_MIKO_TIMEOUT_MS=90000. Timeline already changes phrases after 10/30/60 seconds. Four synthetic direct calls from the app container using homepage instructions, strict reply schema and store:false: short long/length explanation medium 3697 ms, high 3292 ms; clause analysis plus Mermaid medium 2614 ms, high 3542 ms. All HTTP 200 completed with nonempty text. Both diagram answers contained a Mermaid fence, not a rendering test. Single samples per case/setting, not user-visible timings or quality evidence. No runtime configuration changed.

Proposed engineering targets, not measured guarantees: medium default, trial high for complex analysis only. Compare correctness, completion rate and end-to-end p50/p95 on matched questions before rollout. Aim for ordinary answers within 10 s and complex within 30 s. Add explicit in-chat delay notices at 30/60 s rather than only playful phrases, without asserting unverified progress. Preserve submitted text, prevent duplicate sends, and distinguish waiting from a confirmed failure. For waits beyond the HTTP window, implement owner-approved persistent background generation for pending turns with bounded retries, deduplication, reattachment on reload and a terminal recoverable error. Do not silently extend production timeouts or change unrelated providers. Validate disconnect, retry, session expiry, authorization and single quota charge before claiming resilience.

## Local verification · 15 December 2026 (not a deployment)

- `pnpm check` exited 0: lint, typecheck, 692 passed / 4 skipped, Next production build, live hosted synchronous teaser. Isolated PostgreSQL migration 065 and separate job tests 2/2 (competing workers, retry success, exhaustion and same-message recovery). Elapsed phase restored on reattach; saved copy requires acknowledgement.
- Chromium 390/1200, synthetic database and delayed local provider: homepage 202 then reload, diagram enlargement, draft protection and quick send, admin original toggle, learner review, individual teacher conversation and two forum drafts. Empty queue after journeys. Real synthetic provider probes separate from browser: homepage medium/high 3.293/7.502 s; Test Center v10 hint HTTP 200 completed 4.483 s. Not percentile measurements.
- 18:31 WIB laptop alarm: original cause unknown (reason discarded). Rechecks: public visitor → Miko replies from laptop and PCT128; in-container live provider passed. One SSH banner timeout later, successful retry; not proof of alert cause. Local watchdog now reports allowlisted reasons and time, retries ambiguous transport once; simulated HTTP, missing reply, transport, timeout, redaction and quiet live success checked. No production setting change.

### Follow-up · isolated resilience and UI checks

- Node 24 bookworm-slim container running the standalone output from 35f41d0 (not the Alpine release image), isolated PostgreSQL and synthetic provider: interrupted the container after claim, restarted, reloaded and observed the pending state. Advanced only the test job lease rather than waiting 315 seconds: two messages, one exchange, zero jobs. With a test-only 120 s timeout and 98 s fixture, Chromium observed notices at 1/11/31/61/91 s, reloaded at 91 s, showed saved state, then one reply. Clearing the learner cookie during polling removed the protected transcript at 390 and 1200 px; sign-in restored history. This is not a server-side grant revocation test.
- Forum Refresh previously closed both open cards (0 visible). Keep page identity independent of refresh, reload authorized messages with cancellation and preserve drafts. Final Chromium 390/1200: two open cards with distinct drafts after Refresh; individual teacher, homepage and admin smoke passed.
- Fix escaped viewBox parsing (undefined dimensions) and sequence arrows. At both widths, synthetic flowchart, sequence, pie and state diagrams had numeric image dimensions. Invalid syntax and external click examples stayed text, no request to the example target. Keyboard pan moved 40 px and Escape restored focus.
- A run with local fixture exports failed eight assertions including linked-worktree copies (origin/model mismatch). After removing the fixture environment, `pnpm check` exited 0, 692 passed / 4 skipped including linked-worktree copies, build and hosted teaser passed.
- Still open: server-side grant revocation, full failed-send/reorder, touch and assistive technology checks, release-image verification. Require separate approval, backup, migration 065 and candidate async canary. Roll back by draining work and reverting the app only; retain additive schema and original transcripts.
