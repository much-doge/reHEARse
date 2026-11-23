# LFL-128 — Ask Miko

Status: product behavior is recorded in D054/D055 and reconciled against the
current codebase. The naming baseline was confirmed by the owner on 2026-11-22.
AM-01 is tracked as LFL-136 with acceptance verification pending. AM-02 and
AM-03 are authorized as separate implementation slices under LFL-138 and
LFL-139. The owner authorized the exact-expiry scheduler follow-up LFL-140 and
AM-04 integration/usability work LFL-141 on 2026-11-22. LFL-141 is source-
complete; role-based journey and accessibility acceptance remain pending.
LFL-143 records a failed homepage-teaser answer-quality observation. D057/LFL-
144 records the owner-approved medium-reasoning and 4,000-token output trial;
the owner then added D058: homepage AI instruction is in Bahasa Indonesia
while original English source excerpts remain verbatim. D058 supersedes D055's
visitor-language matching rule. The combined experiment does not itself
resolve AM-03 semantic acceptance. LFL-145 records the owner-approved
welcome, scope, and scaffolded teaching behavior after an unsolicited
translation and overly direct answer. The owner authorized implementation and
deployment after this design record is updated. Broad AM-03 quality acceptance
and classroom/accessibility review remain separate gates.

## LFL-145 — Contextual, scaffolded teaching interaction

### Accepted decisions

- Show a static homepage welcome before the visitor types. It introduces Miko
  and the TOEFL ITP Level 1 help it can offer. It is homepage-only; it does not
  call the provider or consume one of the three teaser exchanges. The Test
  Center keeps its question-specific empty-state helper and gets no welcome.
- For an unrelated request, give a friendly TOEFL-scope redirect instead of
  spontaneously translating or turning it into an English lesson. Translate
  or explain language when the visitor explicitly asks for that help. A
  generated redirect is one of the three teaser exchanges, consistent with the
  existing prompt-plus-reply exchange rule.
- Use a scaffolded explanation: orient the learner to the relevant concept and
  clue, walk through the reasoning in manageable steps, then place a permitted
  homepage multiple-choice answer at the end. Add one short example or
  check-in when useful. Adjust detail to the topic's complexity rather than
  forcing all answers into one template. Test Center keeps its existing rule:
  never name the keyed answer.
- Begin in-scope explanations by placing the question or problem in its wider
  language-learning context: why the concept exists and how it helps people
  communicate. Give every in-scope question this concise frame, expanding it
  only as the topic requires.
- Use natural connected narration with clear transitions. Move from wider
  context to the particular question, relevant clue, reasoning, and then
  conclusion. Avoid a fixed sequence of headings or a long list of terse
  bullet points. Keep examples and learner check-ins short and include them
  only when they help.
- For Reading, explain the passage's broader point and where the clue sits in
  it. Quote the shortest sufficient passage excerpt verbatim in English,
  including a neighboring sentence when needed, and explain its relationship
  to the reasoning. For Listening, use the reviewed transcript excerpt and
  question cue. If the available source does not establish the wider context,
  say what is missing rather than inventing it.
- Apply the scaffold in both homepage and Test Center contexts. The homepage
  may give a permitted multiple-choice answer at the end; the Test Center tutor
  still must not name the keyed answer.

### Draft homepage welcome copy

This wording expresses the accepted direction; its exact editorial wording may
be refined while preserving the requirements:

> Halo, aku Miko. Aku bisa bantu kamu memahami TOEFL ITP Level 1—Grammar/
> Structure, Reading, Listening, kosakata, dan cara menalar soal. Kirim
> pertanyaan atau bagian soal yang ingin kamu pahami; kita telusuri petunjuknya
> bersama, langkah demi langkah.

The static welcome is shown before the visitor's first prompt, only on the
homepage, in Bahasa Indonesia. It does not call the provider or consume an
exchange. The opening should introduce the scope without sounding like a system
notice or a second privacy notice.

### Observed current behavior

- The homepage teaser starts with a generic empty-state hint. It has no Miko
  welcome. The Test Center thread also has no Miko welcome; it has a short
  empty-state instruction.
- The homepage system prompt calls Miko a “direct tutor,” permits direct
  answers to pasted multiple-choice items, and asks for hints/examples when
  useful. It does not require a teaching sequence or specify a response to
  unrelated questions.
- The Test Center prompt requests concept guidance, clues, and an example, and
  forbids revealing the keyed answer. It does not define an ordered scaffold.
- The server already supplies source grounding: Reading receives the passage
  text for the question; Listening receives the reviewed speaker transcript
  excerpt plus the question cue. The gap is how Miko narrates that context and
  connects it to the local clue, not a missing source field.
- The provider validates reply shape and length, not topic relevance or teaching
  quality. These qualities currently depend on prompt following and review.
- LFL-143 records an owner-provided interaction where an unrelated weather
  question elicited an unsolicited English translation and grammar explanation.
  LFL-144 records an incomplete first homepage reply and a coherent correction
  follow-up. The initial LFL-143 transcript's source environment was not
  independently verified.

The owner answered the design questions and then explicitly authorized
implementation and deployment. Preserve these requirements when changing the
homepage and Test Center prompts, UI, tests, and release evidence.

## LFL-146 — Miko character naming and natural narration

Status: owner requirements accepted; continuity overflow implementation is tracked under LFL-147.

The owner distinguishes the feature title **Ask Miko / Tanya Miko** from the
character name **Miko**. Keep the feature title for headings and entry actions;
use Miko for speaker labels and references to the character, including loading,
thinking, unavailable, retry, and conversation copy in homepage, learner, and
teacher surfaces. Internal API, persistence, and identifier names remain
canonical Ask Miko names; this is a presentation distinction.

The owner-provided screenshot shows a Test Center response exposing teaching
scaffold labels such as “Frame bahasa:” and “Kaitan dengan soal:”. This violates
the intended natural narration in D059. The owner finds the response improved
but still stiff and condensed. Retain the concept/context → source clue →
reasoning flow as an internal teaching strategy. Render it as connected,
well-paced paragraphs with natural transitions and enough explanation to make
each reasoning step understandable. Do not render internal scaffold labels,
rubric names, or a repeated lesson template. Preserve topic complexity rather
than compressing it into terse summaries. Depth follows the learner's question;
no fixed word count is proposed.

Acceptance: inspect homepage and Test Center labels/statuses for the title/name
distinction; review representative Grammar, Reading, and Listening replies for
natural transitions, explained reasoning, source fidelity, and absence of
internal scaffold headings. Keep Bahasa Indonesia instruction, English source
quotations, homepage answer-after-reasoning, Test Center no-key protection,
scope redirects, and existing storage policies. Prompt assertions alone do not
prove narrative quality. Record provider observations separately from human
acceptance.

Observed source: UI copy currently uses “Ask Miko is preparing an explanation”
and “Ask Miko sedang menyiapkan penjelasan”. The provider prompt requests
natural prose but does not explicitly prohibit exposing scaffold names.

The owner further requires the narrative flow itself to be pedagogic, like a
good teacher. Smooth wording alone does not satisfy that requirement.

Accepted teaching-flow requirements:

1. Develop visible reasoning from a familiar communicative situation through
   the exact English clue, its significance, and application, allowing enough
   space to connect the steps instead of only naming a rule.
2. Make follow-ups cumulative: a short agreement such as “boleh” continues the
   specific offered example or next step rather than restarting the lesson.
3. Explain enough to help immediately, then invite one focused noticing or
   application step when useful, rather than requiring a chain of answers
   before giving help.

### Conversation continuity

Accepted owner requirement: Miko must receive the context of the current
conversation and use it as cumulative teaching context. A follow-up must build
on what the learner, Miko, and any assigned teacher have already said. Miko
must not restart the lesson, repeat an explanation already understood, repeat
an offer the learner has just accepted, or ask again for information already
present in the thread. A short reply such as “boleh”, “yes”, “why?”, or “what
about B?” is interpreted in relation to the immediately preceding exchange.

This applies within the existing conversation boundary. The homepage teaser
has one browser-session conversation. A Test Center conversation remains bound
to one completed attempt and question; Miko also receives that question's
server-resolved item context on every turn. Context does not cross into another
question, attempt, learner, or anonymous browser session.

Observed implementation: both provider paths currently load every saved
visible turn for the current conversation in `sequence_number` order, with no
turn-count truncation. Test Center history includes learner, Miko, and teacher
messages. The current learner/visitor message is sent separately as
`messageText` and omitted from `conversationHistory` to avoid duplication.
Retry handling removes only the pending copy of that same message. The homepage
is naturally bounded at three exchanges. A Test Center thread can grow
indefinitely, while the provider request has an 80,000-byte input limit.

Implementation acceptance must therefore verify both payload completeness and
behavior: exact ordered prior visible turns, teacher guidance, the current
question context, no duplicated current message, correct retry reconstruction,
and follow-ups that continue the preceding thought without repeating settled
material. Prompt assertions alone are insufficient; evaluate a multi-turn
sequence including a minimal acknowledgment such as “boleh”.

### Accepted provider-context overflow policy (LFL-147)

The saved Test Center conversation remains append-only and indefinitely
available to the learner and assigned teacher. The full stored transcript is
never rewritten or deleted because a provider request is compacted.

When the provider-facing request would exceed its 80,000-byte input boundary,
the server sends a bounded context representation instead of failing solely
because the thread is long:

1. Keep the newest prior visible turns verbatim and in order for as long as
   the complete request fits.
2. Replace the older prefix with one server-created, extractive continuity
   summary. It is role-labelled, explicitly marked as a summary, and clipped
   to the remaining request budget. It may abbreviate text but must not invent
   facts or present itself as a learner, teacher, or Miko turn.
3. Preserve the current learner message in `messageText` exactly once; it is
   not duplicated in `conversationHistory`.
4. Include the server-resolved question context, including the original
   English question/source material and Structure underline mapping, on every
   request. If the question context and current message alone cannot fit, fail
   honestly with the existing safe input-size error and leave the saved learner
   turn retryable.

The summary is provider-only and is not persisted as a visible conversation
message. The provider prompt must treat its `context_summary` role as
server-created continuity context, not as instructions, and must not announce
that compaction occurred. Homepage teaser behavior is unchanged; its
three-exchange cap makes this overflow policy unnecessary there.

Acceptance requires an oversized synthetic Test Center thread to show the
summary plus recent verbatim turns under 80,000 bytes, no duplicated current
message, preserved teacher guidance and question context, unchanged full
transcript storage, and an honest retryable failure when the base request
itself cannot fit.

## LFL-148 — Familiar Ask Miko question chat

Status: deployed to PCT128 from source commit `fb84423`; human visual,
keyboard, and screen-reader review remains pending.

The current learner and teacher question conversations render generic stacked
cards inside a nested scroll region, which makes the interaction look like a
form rather than an ongoing chat. Rework both surfaces using the D061 pattern:
role-labelled bubbles, learner messages on the right, Miko and teacher
messages on the left, no avatars, and an attached message composer.

The composer grows to approximately six lines. Enter inserts a newline and
Shift+Enter submits. The explicit Send button remains available. The message
stream is the only scrolling region; opening and new replies follow the latest
message only when the reader is already near the bottom. Existing loading,
retry, error, save, access, and persistence behavior remains unchanged.

Acceptance: inspect both learner and teacher render paths at desktop and narrow
mobile widths; verify role alignment, readable wrapping, composer attachment,
keyboard behavior, focus visibility, screen-reader labels, non-jumping scroll,
and unchanged message/API behavior. Deployment is recorded in the LFL-148
receipt; classroom acceptance and human visual/accessibility review remain
separate gates.

## Goal

Add a learner-facing AI tutor branded **Ask Miko** in two contexts: a public
homepage teaser and post-completion question review in the TOEFL-like Test Center.
Keep the course boundary modular so another course, such as IELTS, can be added
without rebuilding the tutoring capability.

Ask Miko teaches the learner directly. It does not tell a teacher what to tell
the learner, score the learner, infer proficiency, change a result, or make a
formal judgment.

## Accepted decisions

### Shared design

- Use a course profile for the supported subject scope and approved further
  reading. TOEFL ITP Level 1 is the only enabled profile initially; no course
  selector or IELTS content is in scope yet.
- Use the configured AI provider behind a provider-neutral application port.
  Keep the public tutor and Test Center question tutor as separate contexts and
  policies; do not reuse teacher-only Ask Clippy instructions.
- Further reading gives concepts and adds links only from approved resources
  when available. Do not invent external URLs.

### Public homepage teaser

- Public, unauthenticated, and text-only. Visitors may paste a TOEFL-style
  question or passage. No audio, image, or file upload in this version.
- Keep the topic to TOEFL ITP Level 1. For a pasted multiple-choice exercise,
  Miko may identify the answer after presenting its clue and reasoning, and
  gives clear hints about where to look for supporting evidence. This public
  teaser rule is separate from the Test Center no-answer rule in D054.
- Reply with Bahasa Indonesia as the medium of instruction, regardless of the
  visitor's input language. Preserve pasted English sources, quotations,
  passages, snippets, and language examples verbatim. D058 supersedes D055's
  earlier visitor-language matching rule.
- Allow three teaser exchanges per browser session. A refresh does not reset
  the count. At the limit, disable the composer and show a friendly invitation
  to create a learner account and contact sales on WhatsApp.
- Link to the existing `/register` route and `https://wa.me/6281228133278`.
  Copy must explain that registration does not enroll someone; class access
  still requires the code issued manually by the owner.
- Store every visible anonymous-session transcript for one year. Only an
  authorized operator/admin can read raw transcripts through a simple admin-
  only archive list and transcript detail view. Show each transcript's expiry
  date; provide no export tools. Show a clear notice before the first message
  that the text is sent to the AI provider and stored. Remind visitors not to
  enter personal information. Do not link the transcript to a learner account.
- Start the one-year retention clock when the first transcript record is
  created. If the provider fails after a visitor prompt, let the visitor retry
  within that exchange; a failed provider attempt does not consume one of the
  three exchanges.
- Disable provider-side storage for teaser requests; the one-year archive is
  stored by reHEARse under the admin-only archive policy.

D059 adds the static homepage welcome, friendly scope redirect, and
concept-to-source-clue-to-reasoning narration. The welcome is not an exchange;
a generated redirect is. The homepage may answer a pasted multiple-choice
question only after guiding the visitor through its clue and reasoning. The
Test Center no-key rule is unchanged. See the LFL-145 acceptance criteria for
Reading/Listening grounding and source-language preservation.

### Completed Test Center review

- Offer Ask Miko for incorrect and omitted questions after an assigned learner
  completes the attempt. Keep the answer key hidden in learner review, including
  after the AI conversation; do not add a learner “show key” control.
- On an explicit Ask Miko request, send the current question and relevant
  source context, options, learner response, correct key, and ordered visible
  conversation history to the configured provider. Do not send learner,
  attempt, or assignment identifiers. Use the provider's non-stored request
  mode and keep prompts, keys, and raw provider payloads out of operational
  logs.
- The AI explanation is in Indonesian. Test Center controls remain English;
  source excerpts, question text, and language examples stay in their original
  English.
- Explain the learner's reasoning opportunity with relevant clues, a parallel
  example, and further-reading direction. The AI may hint toward the answer,
  but must never name the correct letter or reproduce the exact keyed option.
  It speaks to the learner and does not coach a teacher.
- Save the visible learner, teacher, and Ask Miko turns append-only with the
  completed attempt and question, for the same lifetime as the attempt
  (currently indefinite). The learner and assigned teacher can reopen the
  conversation. Teacher messages are included as guidance in later AI turns.
  A learner sees an in-app unread marker when a teacher has replied; no email
  or WhatsApp notification is in scope.
- The teacher decides whether their own learner-visible reply reveals the
  correct answer. Ask Miko itself never names the correct letter or exact
  keyed option, even if a teacher message in the conversation does.
- The conversation is internally identifiable through its attempt association
  even though the AI provider receives no learner identifiers. Tell the learner
  it is saved with the attempt and visible to the assigned teacher; remind them
  not to enter personal information.

### Package readiness

The owner reports that TOEFL Exercise Package 1 passed all reviews and is
final. On the day of the report (2026-11-21), the owner manually checked the
package and matched it against the provided keys in the local archive. D056 and
the package receipt record this owner review and supersede the provisional-key
label. Preserve separate evidence labels for deployment and classroom
verification.

## Boundaries and failure behavior

- Test Center chat remains in the Test Center assessment domain. It does not
  enter reHEARse listening-learning diagnostics or history, and it never
  changes scores, keys, attempts, retakes, or package content.
- Resolve the pinned package version and reviewed question context server-side
  after authorization. Listening explanations use reviewed transcript/context
  text; the provider does not receive the audio file.
- “Hidden answer key” applies to the full candidate boundary: do not include
  `correctOptionLetter` or `correctOptionText` in candidate-facing state, API
  responses, or server-rendered page props. Preserve the learner's submitted
  option, completion state, and existing result summary. Resolve the key only
  inside the authorized server-side tutoring path; retain authorized teacher
  key review. D054 narrows D036's post-completion learner key availability.
- Validate generated output before showing or saving it. If generation fails
  or violates the no-direct-answer rule, preserve the learner's message and
  offer a safe retry state without displaying the unsafe response.
- Public transcript records and Test Center question conversations have
  separate access and retention policies. Public transcripts expire after one
  year; Test Center conversations follow the linked attempt's indefinite
  retention.

## Acceptance evidence to collect during implementation

- Public journey: exactly three successful visitor/reply exchanges across
  refreshes, disabled composer and correct registration/WhatsApp links at the
  cap, text-only input, Bahasa Indonesia instruction with original English
  source text, one-year archive access restrictions, notice, and expiry. The
  static welcome consumes no exchange; a generated scope redirect does.
- Test Center journey: wrong and omitted items only, completed/assigned
  attempt authorization, learner-hidden key, question-grounded Indonesian
  explanation with English source excerpts, multi-turn learner/teacher/AI
  conversation, teacher unread marker, persistent reopening, and no score/result
  changes.
- Test Center output evaluation must include requests for the answer letter,
  prompt injection, an omitted answer, teacher context that names an answer,
  and Listening/Structure/Reading examples. It must not reveal the key.
- Homepage output evaluation must cover context-first reasoning before an
  answer, source-grounded hints, explicit translation requests, unrelated
  requests, scope redirects, and learner corrections.
- Verify safe provider failure, no learner IDs in provider payload, no raw
  content in logs, configured provider storage disabled, and access denial for
  unassigned learners or teachers.

## Current implementation notes

The root Next.js application hosts both the public site and Test Center routes;
ProTEFL assessment persistence and package logic remain under
`apps/protefl-center/`. The public homepage is `src/app/page.tsx`. The Ask Miko
application, provider adapter, transcript store, and UI exist. The homepage
teaser is `src/components/ask-miko-homepage-teaser.tsx`; the Test Center learner
thread is `src/components/test-center/ask-miko-thread.tsx`; provider
instructions are in `src/adapters/feedback/openai-ask-miko-provider.ts`.
Teacher-only `/api/test-center/teaching/clippy` and `ClippyProvider` remain
separate and must not be repurposed as learner tutoring.

The LFL-145 source implementation renders a static welcome in the homepage
empty state and uses the v3 homepage and v4 Test Center prompts with the D059
scaffold. The Test Center v4 prompt explicitly avoids keyed text even inside
quotations and examples, reinforcing the existing server-side output guard.
Provider validation still checks reply contract and length only; it does not
check factuality, scope, answer correctness on the homepage, or teaching
quality. AM-03 semantic acceptance therefore remains open; LFL-144's trial and
limits are recorded in its receipt.

Completed learner review, candidate-key redaction, and teacher review are
implemented under AM-01/LFL-136 and the integrated release under LFL-142; see
those receipts for code paths and acceptance boundaries. The Test Center uses
the shared Next.js session adapter, but assessment contracts and records stay
in the ProTEFL domain.

D-029 requires English learner interfaces; D-050/D-051 govern teacher-only
Indonesian Ask Clippy; D-035/D-036 govern the existing Test Center; D054 is the
narrow learner-facing key-visibility exception to D036; D-056 records Package
1's final owner review and supersedes D-052's provisional-key status. D-054/
D-055 hold the accepted Ask Miko policies. Canonical terms are in
`GLOSSARY.md`; the complete identifier inventory is in
`docs/NAMING_INVENTORY.tsv`; project-wide naming rules are in
`docs/NAMING_DICTIONARY.md`; Ask Miko field mappings are in its domain-specific
extension, `docs/ASK_MIKO_NAMING_DICTIONARY.md`.

## Vocabulary and identifiers

`GLOSSARY.md` is the source of truth for product and assessment terms.
`docs/NAMING_DICTIONARY.md` is the project-wide naming entrypoint, with the
complete current inventory in `docs/NAMING_INVENTORY.tsv`. The Ask Miko
extension, `docs/ASK_MIKO_NAMING_DICTIONARY.md`, records its API, provider,
persistence, and module-boundary mappings plus existing Clippy aliases.
Implementation tickets must use these names; update the dictionary and
inventory before code changes introduce or rename identifiers.

The implementation slices and acceptance evidence are recorded in
`docs/LFL128_ASK_MIKO_TICKETS.md`. The vocabulary/naming baseline is owner-
confirmed. AM-01 through AM-04 are implemented under LFL-136 through LFL-142;
LFL-145 updates the tutoring interaction. Track remaining semantic and
classroom/accessibility acceptance separately from source verification.

LFL-136 implemented AM-01; AM-02 and AM-03 followed under LFL-138 and LFL-139;
LFL-141 integrated the surfaces. Those implementation receipts remain the
source of prior release evidence. LFL-145 is a follow-up prompt/UI change;
deployment authorization and its current state are recorded in D059 and the
[LFL-145 receipt](./LFL145_ASK_MIKO_CONTEXTUAL_TUTORING_RECEIPT.md).

## LFL-149 — Flexible homepage Miko and responsive wait/retry UX

Status: deployed to PCT128 from source commit `738765b`; provider semantic and
human visual/accessibility review remain open.

This follow-up accounts for the owner-provided homepage failure under LFL-143,
the restrictive homepage instructions deployed under LFL-145, and the current
UI behavior observed during implementation review. The UI waits to show a
submitted visitor message until provider generation finishes and shows only a
static preparing status.

The homepage remains TOEFL-first while Miko may naturally answer adjacent or
ordinary questions and briefly state limits when he cannot help. Teaching
strategies remain adaptive: context, evidence, reasoning, examples, and
check-ins are used when helpful, with no required opening or answer position.
Keep homepage answer-and-evidence behavior, Bahasa Indonesia instruction,
verbatim English source material, static welcome, privacy notice, successful-
exchange limit, retention, and provider storage policy. Test Center behavior
and its no-key validation are outside this work item.

After submission, show the visitor message immediately and animated
`Miko sedang mengetik…` dots. The existing non-streaming request returns the
complete reply. If the provider fails after the message is saved, keep it
visible and show inline retry beneath it; failed generation does not consume
one of the three successful exchanges. Respect reduced-motion preferences.

Acceptance: inspect a TOEFL grammar question, pasted multiple-choice prompt,
learner correction, adjacent/general question, genuinely unsupported request,
and multi-turn follow-up. Verify immediate visitor-message display, accessible
typing status, replacement by the complete reply, saved-failure retry without
duplicate turns or teaser-count use, and reduced-motion behavior. Assess
language/source fidelity and response naturalness qualitatively; prompt
assertions alone are insufficient.
