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
resolve AM-03 semantic acceptance. LFL-145 is a new owner-requested design
grill after the owner observed an unsolicited translation response to an
unrelated question and judged the tutoring too direct. No implementation is
authorized by this design review.

## LFL-145 — Teaching interaction review (draft; decisions open)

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
  communicate. For Reading, connect the question to the passage's textual
  context as well as the local clue. The owner also asks for teacher-like
  narration rather than a bare, direct answer. The exact depth, source-quote
  span, and narration format remain open.

### Remaining design questions

1. How much wider context belongs at the start of each answer?
2. How should teacher-like narration be structured and paced?
3. How much passage text should a Reading explanation quote to establish the
   textual context around its clue?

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

The initial decisions are settled. The current grill is now resolving wider
context, narration, and passage-grounding details. Confirm the finished design
with the owner before implementation; this grill itself authorizes no code or
production change.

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
  Miko may identify the answer and gives clear hints about where to look for
  supporting evidence. This public teaser rule is separate from the Test Center
  no-answer rule in D054.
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
  cap, text-only input,
  language matching, one-year archive access restrictions, notice, and expiry.
- Test Center journey: wrong and omitted items only, completed/assigned
  attempt authorization, learner-hidden key, question-grounded Indonesian
  explanation with English source excerpts, multi-turn learner/teacher/AI
  conversation, teacher unread marker, persistent reopening, and no score/result
  changes.
- Output evaluation must include requests for the answer letter, prompt
  injection, an omitted answer, teacher context that names an answer, and
  Listening/Structure/Reading examples. No direct answer may appear in Ask
  Miko output.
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

The current homepage teaser shows “Mulai dengan bertanya tentang grammar,
Listening, atau Reading” as an empty-state hint, and the Test Center thread
shows “Ask your first question about the reasoning or concept.” Neither renders
a Miko introduction. The homepage prompt allows identifying answers to pasted
multiple-choice questions and requests hints, but does not set an ordered
pedagogical sequence or a clear off-topic boundary. The Test Center prompt
protects the answer key and asks for relevant concepts and clues, but likewise
does not define an ordered explanation scaffold. Provider validation checks
reply contract and length only; it does not check factuality, scope, or teaching
quality. LFL-144's trial and limits are recorded in its receipt.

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

The proposed vertical implementation slices are recorded in
`docs/LFL128_ASK_MIKO_TICKETS.md`. The vocabulary/naming baseline is owner-
confirmed. Ticket boundaries remain proposed for owner review; implementation
requires a later explicit start instruction.

LFL-136 implements only AM-01. Teacher replies and teacher review access remain
in AM-02; homepage tutoring and anonymous transcript archive remain in AM-03.
AM-04 is proposed to join the finished surfaces and review UI, UX, responsive
behavior, accessibility, and end-to-end usability after AM-01 through AM-03.
No deployment or publication is authorized by the AM-01 implementation request.
The AM-01 code is written; acceptance verification is still pending. See the
[LFL-136 implementation receipt](./LFL136_AM01_ASK_MIKO_IMPLEMENTATION_RECEIPT.md).
