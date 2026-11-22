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
resolve AM-03 semantic acceptance.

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
`apps/protefl-center/`. The public homepage is `src/app/page.tsx`. No Ask Miko
application route, conversation store, or UI exists yet. The only AI pilot is
the teacher-only `/api/test-center/teaching/clippy` route and its separate
`ClippyProvider` contract; it must not be repurposed as the learner tutor.

Completed learner review is rendered by
`src/components/test-center/diagnostic-test.tsx`. It currently renders the
correct answer in full and in section-retake review. The authenticated route at
`src/app/api/test-center/diagnostic/run/[attemptId]/route.ts` serializes
`diagnosticAttemptState` from
`apps/protefl-center/src/adapters/postgres-diagnostic.ts`, whose result data
includes the key. Implementation must redact keys from candidate DTOs/page props as well as
remove visible key text; changing markup alone would not satisfy D054. Teacher
review is separate in `src/components/test-center/resources.tsx` and retains
server-side key access. The Test Center uses the shared Next.js session
adapter, but assessment contracts and records stay in the ProTEFL domain.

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
