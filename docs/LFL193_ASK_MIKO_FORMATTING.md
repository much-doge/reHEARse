# LFL-193 — Ask Miko formatting

Draft, 15 December 2026 · grill round 1. Planning only; no implementation or deployment approval.

## Owner request
Make replies readable and consistent on the homepage, in learner question review and in teacher views. Teach Miko how to use formatting, not only how to display it. Explore Markdown and Mermaid. Do not assume either a mandatory template or a chart per answer.

## Evidence and existing decisions
The reported teacher thread displays literal emphasis and list markers. `src/components/ask-miko-chat-timeline.tsx:118` wraps messageText in a paragraph. The homepage teaser, learner thread and teacher thread use this timeline; teacher forum and individual review reuse the teacher thread. The admin anonymous-conversation reader is separate. `src/adapters/feedback/openai-ask-miko-provider.ts` has two system prompts and a string replyText. D054/055 separate public and private context; D058/059 preserve natural Indonesian teaching and English evidence; D060/061/064 preserve continuity, progress and chat interaction. LFL-159 protects conversational follow-through. LFL-192 protects Teaching first load.

## Proposal, not yet accepted
1. Define one supported Markdown subset and examples for both prompts. Prefer a direct answer when asked, short explanations, emphasis for corrections and lists for genuine alternatives. Hints stay hints. No mandatory headings. Example: **A. length** → *long*. A noun needs an adjective here: *a long career*.
2. Share message rendering and typography, not conversation data. Keep stored source, IDs, schema, retrieval, retries and permissions unchanged. Preserve test blanks, literal punctuation, line breaks and English quotes. Do not execute raw HTML, fetch images or widen approved link policy. Preserve author labels and teacher guidance. No model switch, grading changes or Clippy redesign.
3. Consider local, isolated, lazy Mermaid flowcharts only when explanation benefits. No remote diagram service, active links, user configuration or external assets. Bound size, complexity and render time. Provide an equivalent explanation as text; malformed syntax or a missing renderer must not fail a turn, expose internal errors or hide surrounding text.
4. Prove parity using the same de-identified example on homepage, learner, teacher forum and teacher review at desktop and phone widths. Test old and new messages, incorrect Markdown, unsafe input, retry, scroll, copy, keyboard access, diagram failure and absence of diagram downloads for plain chat. Verify both prompts and real provider responses independently; run pnpm check and existing live gates before release. Keep rollout reversible without rewriting history.

## Open choices
- Which authors get formatting? Distinguish a Miko reply read by a teacher from a teacher-authored reply.
- How much detail when the learner asks only for the answer?
- Should diagrams be proactive, requested only, or deferred? Which teaching example matters first?
- Follow-up: historical rendering, optional admin reader, formatting controls, visual examples and acceptance before implementation.
