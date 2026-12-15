# LFL-193 — Ask Miko formatting

Draft, 15 December 2026 · grill round 2. Planning only; no implementation or deployment approval.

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

## Proposed implementation and acceptance (not approved)
1. Define one supported Markdown subset and examples for both prompts. Prefer a direct answer when asked, short explanations, emphasis for corrections and lists for genuine alternatives. Hints stay hints. No mandatory headings. Example: **A. length** → *long*. Use the adjective *long* to describe duration in *a long career*. Offer: “Kalau pakai *length*, bagaimana susunan frasanya?” On “gimana?”, show *the length of her career* and contrast the two meanings.
2. Share message rendering and typography, not conversation data. Keep stored source, IDs, schema, retrieval, retries and permissions unchanged. Preserve test blanks, literal punctuation, line breaks and English quotes. Do not execute raw HTML, fetch images or widen approved link policy. Preserve author labels and teacher guidance. No model switch, grading changes or Clippy redesign.
3. Render Mermaid locally, isolated and on demand; start with flowcharts, including clause trees. No remote diagram service, active links, user configuration or external assets. Bound size, complexity and render time. Provide an equivalent explanation as text; malformed syntax or a missing renderer must not fail a turn, expose internal errors or hide surrounding text.
4. Prove parity using the same de-identified example on homepage, learner, teacher forum and teacher review at desktop and phone widths. Test old and new messages, incorrect Markdown, unsafe input, retry, scroll, copy, keyboard access, diagram failure and absence of diagram downloads for plain chat. Verify both prompts and real provider responses independently; run pnpm check and existing live gates before release. Keep rollout reversible without rewriting history.

## Open choices — round 2
- Invitation frequency and exceptions (closure, explicit brevity, exhausted public turns).
- Diagram vocabulary and first teaching example; whether teachers can author diagrams.
- Apply safe formatting to historical Miko/teacher replies without rewriting them? Include separate admin reader?
- Visual examples and owner acceptance before implementation.
