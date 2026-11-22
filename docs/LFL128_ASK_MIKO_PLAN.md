# LFL-128 — Ask Miko

Status: planning; grill active; no implementation.

## Goal

Add a learner-facing AI tutor branded **Ask Miko** in two contexts: a public
homepage teaser and post-completion item review in the TOEFL-like Test Center.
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
  Keep the public tutor and Test Center item tutor as separate contexts and
  policies; do not reuse teacher-only Ask Clippy instructions.
- Further reading gives concepts and adds links only from approved resources
  when available. Do not invent external URLs.

### Public homepage teaser

- Public, unauthenticated, and text-only. Visitors may paste a TOEFL-style
  question or passage. No audio, image, or file upload in this version.
- Keep the topic to TOEFL ITP Level 1. For multiple-choice practice, Miko gives
  clear hints about where to look and how to reason, without naming the option.
- Reply in the visitor's language. The homepage remains Indonesian marketing
  copy; a visitor may ask in English or Indonesian.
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

### Completed Test Center review

- Offer Ask Miko for incorrect and omitted questions after an assigned learner
  completes the attempt. Keep the answer key hidden in learner review, including
  after the AI conversation; do not add a learner “show key” control.
- On an explicit Ask Miko request, send the current item and relevant source
  context, options, learner response, correct key, and prior visible thread
  turns to the configured provider. Do not send learner, attempt, or assignment
  identifiers. Use the provider's non-stored request mode and keep prompts,
  keys, and raw provider payloads out of operational logs.
- The AI explanation is in Indonesian. Test Center controls remain English;
  source excerpts, question text, and language examples stay in their original
  English.
- Explain the learner's reasoning opportunity with relevant clues, a parallel
  example, and further-reading direction. The AI may hint toward the answer,
  but must never name the correct letter or reproduce the exact keyed option.
  It speaks to the learner and does not coach a teacher.
- Save the visible learner, teacher, and Ask Miko turns append-only with the
  completed attempt and item, for the same lifetime as the attempt (currently
  indefinite). The learner and assigned teacher can reopen the thread. Teacher
  messages are included as guidance in later AI turns. A learner sees an
  in-app unread marker when a teacher has replied; no email or WhatsApp
  notification is in scope.
- The teacher decides whether their own student-visible reply reveals the
  correct answer. Ask Miko itself never names the correct letter or exact
  keyed option, even if a teacher message in the thread does.
- The chat is internally identifiable through its attempt association even
  though the AI provider receives no learner identifiers. The learner should
  be told the thread is saved with the attempt and visible to the assigned
  teacher; remind them not to enter personal information.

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
- Resolve the pinned package version and reviewed item context server-side
  after authorization. Listening explanations use reviewed transcript/context
  text; the provider does not receive the audio file.
- Validate generated output before showing or saving it. If generation fails
  or violates the no-direct-answer rule, preserve the learner's message and
  offer a safe retry state without displaying the unsafe response.
- Public transcript records and Test Center item threads have separate access
  and retention policies. Public transcripts expire after one year; Test
  Center threads follow the linked attempt's indefinite retention.

## Acceptance evidence to collect during implementation

- Public journey: exactly three visitor prompts across refreshes, disabled
  composer and correct registration/WhatsApp links at the cap, text-only input,
  language matching, one-year archive access restrictions, notice, and expiry.
- Test Center journey: wrong and omitted items only, completed/assigned
  attempt authorization, learner-hidden key, item-grounded Indonesian
  explanation with English source excerpts, multi-turn learner/teacher/AI
  thread, teacher unread marker, persistent reopening, and no score/result
  changes.
- Output evaluation must include requests for the answer letter, prompt
  injection, an omitted answer, teacher context that names an answer, and
  Listening/Structure/Reading examples. No direct answer may appear in Ask
  Miko output.
- Verify safe provider failure, no learner IDs in provider payload, no raw
  content in logs, configured provider storage disabled, and access denial for
  unassigned learners or teachers.

## Current implementation notes

The existing homepage is `src/app/page.tsx`. The existing Test Center has
teacher-only Ask Clippy and post-completion learner review; the learner review
currently displays the correct answer. D-029 requires English learner
interfaces, D-050/D-051 govern teacher-only Indonesian Ask Clippy, D-035/D-036
govern Test Center answer visibility, and D-052 records Package 1's prior
provisional Listening key. D-054/D-055 record the accepted Ask Miko policies.

No application changes have been made. The decision frontier recorded so far
is empty. Review this plan and the decision records with the owner, then wait
for shared-understanding confirmation before beginning implementation under
the repository workflow.
