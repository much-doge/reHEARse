# LFL-128 — Ask Miko implementation tickets

Status: AM-01 through AM-04 are implemented and deployed to PCT128 under
LFL-142. Local acceptance and production health/access checks are recorded.
AM-03 semantic acceptance failed on an owner-provided live homepage transcript
(LFL-143). The shared medium-reasoning / 4,000-token trial under D057/LFL-144
is deployed and its three synthetic provider observations are recorded; broad
quality acceptance remains open. D058 changes homepage AI instructions to
Bahasa Indonesia while preserving English source excerpts, superseding
visitor-language matching. D059 records the accepted welcome, scope redirect,
contextual framing, and natural scaffolded narration; the owner authorized
implementation and deployment under LFL-145. The homepage v3 and Test Center
v4 release is deployed; bounded synthetic canaries and health checks passed.
Broad AM-03 quality acceptance and human mobile, keyboard, screen-reader, and
classroom review remain open; see the LFL-145 receipt.
LFL-147 adds the accepted Test Center provider-context overflow policy: a
server-created extractive continuity summary for older turns plus recent
verbatim turns, while the saved conversation remains complete and indefinite.
LFL-148 adds the accepted shared Telegram-like question-chat treatment for
learner and teacher surfaces; it changes presentation and keyboard interaction
only, not the Ask Miko contracts or persistence policy. AM-05 is deployed to
PCT128 from source commit `fb84423`; human visual, keyboard, and screen-reader
review remains pending.
Human mobile, keyboard, screen-reader, and classroom review remain distinct
acceptance gates.

## AM-13: Preserve conversational intent and teaching follow-through

**Work ID:** LFL-159. **Decision:** D070. **Status:** Deployed to PCT128 on 2026-11-24; five synthetic provider canaries passed. Authenticated learner/teacher and classroom review remain pending.

**Outcome:** Make Miko honor the learner's latest conversational act and
requested support level, fulfill an immediately preceding offer when accepted,
and use role-native provider history so follow-ups continue rather than replay
the item explanation.

**Must preserve:** direct answers when the learner asks for them; flexible,
creative pedagogy without a fixed template; complete source and item grounding;
teacher guidance; append-only saved history; provider input bounds; source
fidelity and language policy; `store: false`; content-free logs; access,
retry, retention, timeout, and candidate DTO boundaries; no application output
ceiling.

**Acceptance evidence:** both owner-supplied failure transcripts become
canonical semantic cases; deterministic tests prove native role order, current
message exactly once, teacher/summary labelling, compaction, privacy, and prompt
contract; bounded `store: false` live canaries cover clue-only, offer
acceptance, difficulty, direct answer, and learner correction; full project
checks, naming inventory, review, receipt, and authorized release evidence pass.

See the complete implementation handoff in
[`LFL159_ASK_MIKO_CONVERSATIONAL_FIDELITY_PLAN.md`](./LFL159_ASK_MIKO_CONVERSATIONAL_FIDELITY_PLAN.md).

## AM-12: Rotate Miko's witty waiting voice

**Work ID:** LFL-158. **Decision:** D069. **Status:** Deployed to PCT128 in the LFL-159 app-only release; human timing/voice review remains pending.

**Outcome:** Give Miko at least fifteen distinct waiting messages per interface
language and rotate the four staged messages across successive generated-reply
turns on the homepage and in learner review.

**Must preserve:** the shared chat timeline across homepage, learner, and
teacher views; truthful teacher-save copy; elapsed-time staging; accessibility
and reduced-motion behavior; optimistic message visibility; retry behavior;
the 90-second timeout; and all provider, authorization, persistence, and
retention boundaries.

**Acceptance evidence:** at least fifteen English and fifteen Indonesian Miko
lines are reachable; consecutive turns begin with different lines; the four
elapsed-time phases remain deterministic; teacher progress remains teacher
copy; focused tests, full project checks, naming inventory, diff check, and
review pass.

## AM-09: Narrow Test Center Miko's answer-key guard

**Work ID:** LFL-154. **Decision:** D066. **Status:** Superseded by LFL-155
and D067 on 2026-11-23; see the LFL-155 receipt.

**Outcome:** Let Miko quote and analyze all option language, including words
from the keyed option, without discarding a pedagogically useful reply. Reject
only explicit disclosure of the keyed letter or an explicit statement or
instruction identifying the keyed option as the answer.

**Must preserve:** the hidden candidate-facing key boundary, structured and
non-empty provider reply validation, Bahasa Indonesia instruction with
original English source text, complete question/conversation context, no
application output ceiling, 90-second timeout, bounded input, `store: false`,
content-free logs, saved retryable learner turn, ownership and teacher access,
and unchanged attempt/result data.

**Acceptance evidence:**

- A reply may naturally use or grammatically analyze `a wide range` without
  failing merely because it is the keyed phrase.
- “The answer is B”, “choose B”, “the correct answer is a wide range”, and
  equivalent Indonesian direct disclosures are rejected.
- The Test Center prompt expressly allows quoting/comparing every option and
  asks Miko to avoid only direct key disclosure, with no fixed narrative shape
  or response length.
- Focused tests, full lint/typecheck/tests/build, naming inventory, diff check,
  and code review pass. Deployment and authenticated learner retry are recorded
  as distinct evidence.

## AM-10: Let Test Center Miko answer directly with full teaching

**Work ID:** LFL-155. **Decision:** D067. **Status:** In progress.

**Outcome:** When a learner asks for the answer during completed Test Center
review, Miko may state the answer and keyed letter plainly, then explain the
source evidence and reasoning in a substantial, pedagogical, narratively
engaging way. Miko may also answer directly whenever that is the clearest
response to the learner.

**Must preserve:** no answer key in candidate-facing DTOs before permitted
review; server-side authorization; source-grounded content; Bahasa Indonesia
instruction with English source preserved; structured non-empty provider
contract; no app-defined output ceiling; append-only saved turns, retry state,
context bounds, timeout, `store: false`, and content-free logs.

**Acceptance evidence:** explicit direct-answer output is persisted without a
content censor; the provider prompt asks for an engaging explanation after a
direct answer; malformed or empty provider envelopes remain rejected; full
checks, inventory, review, and the authorized app-only release pass.

## AM-08: Open and align Ask Miko in student answer review

**Work ID:** LFL-153. **Status:** Implemented and deployed to PCT128 on
2026-11-23; see the [receipt](./LFL153_STUDENT_ASK_MIKO_REVIEW_RECEIPT.md).

**Outcome:** When a learner opens completed-answer review, immediately show the
first incorrect or omitted question with its Ask Miko conversation and composer
open. Keep the conversation visible by default for subsequent missed-question
selections. Match the homepage chat's light, polished card, message area, and
composer treatment. In student review only, mark a selected incorrect option in
a clear red tone instead of using the green correct/active-selection treatment.

**Must preserve:** D054's hidden answer key and missed-question eligibility;
learner/assigned-teacher access and saved history; D061's shared message order,
scrolling, and keyboard behavior; D064's shared animation and reduced-motion
behavior; English Test Center controls; and all current package/attempt data.

**Acceptance evidence:**

- Opening answer review selects the first missed question and renders its chat
  and composer without requiring an extra Ask Miko button click.
- Selecting another incorrect/omitted question keeps that question's chat
  open; correct questions do not show Ask Miko.
- The student review's wrong selected option has a distinct red state. A
  correct selected option and all active-test option states retain their
  existing treatment; the answer key is not introduced to the candidate view.
- Student and homepage chat cards have consistent visual hierarchy, spacing,
  card treatment, composer, and message area at desktop and mobile widths.
- Changed-path lint, typecheck, relevant tests, production build, code review,
  identifier inventory, and `git diff --check` pass. Deployment is recorded
  separately and excludes unrelated in-progress work.

## AM-06: Flexible Test Center Miko narration and responsive wait state

**Work ID:** LFL-150. **Decision:** D063. **Status:** Approved for
implementation by the owner's request on 2026-11-23.

**Outcome:** Let Miko choose a natural teaching approach in Test Center item
threads, without fixed response order or stylistic formulas. Show the
submitted learner turn immediately and provide an animated typing state while
the provider responds. Remove application-defined generated-output token and
character ceilings from Ask Miko in both homepage and Test Center contexts.

**Must preserve:** D054's no-key invariant and server guard; Bahasa Indonesia
instruction; verbatim English source text; teacher guidance in conversation
context; complete saved thread; ownership and assigned-teacher authorization;
the user's input and provider-context bounds; provider timeout; validated
reply shape; `store: false`; and content-free operational logs.

**Acceptance evidence:**

- The prompt permits Miko to choose direct explanation, context, examples,
  clues, questions, or another useful approach without forced headings/order.
- Existing key-leak canaries still reject the keyed letter and exact option;
  ordinary explanation remains allowed.
- Ask Miko provider requests omit `max_output_tokens`, and long replies are not
  rejected by an app output length ceiling or either persisted message constraint.
- The learner's turn appears during the request; accessible animated typing
  ends on success or failure; a saved failed turn can be retried without
  duplication.
- Provider error logs contain only a safe category, with no message text,
  question context, key, attempt or learner identifier.
- Update prompt version, migration, tests, naming dictionary, and complete
  identifier inventory together. Deployment and live learner journey remain
  separate gates unless authorized.

Parent spec: [LFL-128 Ask Miko plan](./LFL128_ASK_MIKO_PLAN.md)

Canonical language and identifiers: [root glossary](../GLOSSARY.md),
[project naming dictionary](./NAMING_DICTIONARY.md), [complete identifier
inventory](./NAMING_INVENTORY.tsv), and [Ask Miko naming
extension](./ASK_MIKO_NAMING_DICTIONARY.md). Update these records before any
code change introduces, changes, or removes identifiers.

These are repository-local tickets. No external tracker has been configured
or changed. Each ticket needs its own Work ID and verification receipt when
implementation begins.

## AM-07: Lively, consistent Ask Miko chat and 90-second response window

**Work ID:** LFL-151. **Decision:** D064. **Status:** Implemented and
deployed to PCT128 on 2026-11-23; see the [LFL-151
receipt](./LFL151_ASK_MIKO_WAITING_UX_RECEIPT.md).

**Outcome:** Use one shared chat timeline and message/progress treatment in
the homepage teaser, learner item conversation, and teacher item conversation.
Give Ask Miko a dedicated 90,000 ms default provider timeout. Make waiting
feel animated and characterful with honest, changing progress phrases.

**Acceptance evidence:**

- All three surfaces use the same reusable timeline, role-aligned bubbles,
  animated progress bubble, responsive behavior, and reduced-motion rules.
- Existing language, role labels, endpoints, authorization, retry/recovery,
  learner-message optimism, privacy copy, and answer-key boundaries remain.
- Miko progress copy changes at elapsed-time milestones, remains accessible,
  and does not claim source retrieval or provider-internal progress. Homepage
  copy is Indonesian; Test Center interface/status copy is English. Teacher
  reply sending uses the same treatment but accurately describes the teacher
  action.
- `ASK_MIKO_TIMEOUT_MS` defaults to `90000`, has a documented upper bound,
  and does not change generic feedback/Clippy timeout behavior.
- Unit/component checks cover timeout default/override/validation and progress
  phrase progression; code review confirms the shared reduced-motion styles
  and all-surface use. Full project
  lint, typecheck, tests, build, generated identifier inventory, and diff
  checks pass.
- No Cloudflare configuration changes are included.

Canonical names: [Ask Miko naming extension](./ASK_MIKO_NAMING_DICTIONARY.md).

## AM-01: Tutor learners in completed Test Center review

**What this enables:** A learner can ask Ask Miko about an incorrect or omitted
question in their completed assigned attempt, keep the key hidden, and reopen
the saved conversation later.

**Blocked by:** None. D054/D055, the naming baseline, and Package 1 readiness
are recorded. The owner authorized AM-01 implementation on 2026-11-22.

**Status:** Local application/provider/route and synthetic PostgreSQL checks
passed; deployed to PCT128 under LFL-142. Semantic AI output review and
classroom use remain pending. LFL-147's provider-context overflow slice is
deployed with LFL-148 to PCT128; its runtime evidence is recorded in the
LFL-147 and LFL-148 receipts.

**Out of scope:** Homepage teaser and archive, teacher replies, answer-key
reveal, score/result changes, retakes, package edits, and audio delivery to the
provider.

**Acceptance evidence:**

- Add the provider-neutral Ask Miko contract and narrow tutor port using the
  exact names and versions in the Ask Miko naming extension. Enable only
  `toefl_itp_level_1`; keep learner tutor policies separate from teacher-only
  `ClippyProvider`. Use the configured provider and `store: false`.
- Expose Ask Miko only for incorrect or omitted questions in a completed
  assigned attempt. Do not add it to active attempts or correctly answered
  questions.
- Resolve learner, assignment, attempt, package version, question, answer
  outcome, source context, options, and key on the server after ownership and
  completion checks. The learner request cannot supply key material, resource
  identifiers, candidate identifiers, or another learner's attempt.
- Keep `correctOptionLetter` and `correctOptionText` out of candidate-facing
  DTOs, attempt-state API responses, and page props. Preserve the learner's
  selected option and existing result summary. Resolve the key only for the
  server-side Ask Miko provider context and authorized teacher review.
- Send the exact relevant English question/passage or reviewed Listening
  transcript, options, selected response or omission, key, and ordered visible
  conversation history. For Structure error-identification items, preserve the
  exact sentence and map each A-D option to its exact underlined source phrase.
  Send no learner, account, candidate, assignment,
  attempt, resource, conversation, or session identifiers; send no audio bytes.
- Show an append-only conversation associated with the attempt and question.
  Keep it for the lifetime of the attempt (indefinitely under the current
  policy). Store only visible learner and Ask Miko turns; provider payloads,
  prompts, keys, and raw provider responses stay out of operational logs.
- Write the explanatory body in Bahasa Indonesia. Keep Test Center controls in
  English and preserve quoted question, passage, transcript, and language
  examples verbatim in English. Address the learner directly; give clues,
  reasoning, a parallel example, and concepts or approved further reading.
- Start with a concise frame about the concept's role in communication, then
  connect the question to the source clue and narrate the reasoning in natural,
  connected prose. Adapt depth to complexity. For Reading, relate the clue to
  the passage's broader point and quote the shortest sufficient original
  English excerpt, adding neighboring text when needed. For Listening, ground
  the explanation in the reviewed transcript excerpt and question cue. If the
  available source cannot establish the context, say what is missing rather
  than inventing it.
- Ask Miko must not name the correct letter or reproduce the exact keyed
  option, including under direct-answer requests or prompt injection. Validate
  output before display or persistence. Unsafe output is discarded; a provider
  or validation failure preserves the learner message and offers retry without
  changing the attempt, result, or exchange history.
- Verify Listening, Structure, and Reading; wrong and omitted responses;
  access denial; key absence from all candidate payloads and rendered views;
  no score/result/attempt mutation; no provider identifiers/audio; safe failure
  and retry; and saved conversation reopening.
- When a long Test Center thread would exceed the provider's 80,000-byte input
  boundary, send a bounded `context_summary` for older turns plus recent
  verbatim turns, preserving teacher guidance, source context, and the current
  learner message exactly once. Do not persist the summary or alter the full
  saved transcript. If the base question context and current message cannot
  fit, return the existing safe input-size failure and leave the turn retryable.

## AM-02: Let assigned teachers join the learner conversation

**What this enables:** The assigned teacher can append a clearly labeled,
learner-visible reply in the same question conversation; the learner can reply
and sees an in-app unread marker.

**Blocked by:** AM-01.

**Status:** Local route and synthetic PostgreSQL checks confirm assigned
access, append-only/idempotent teacher reply, shared follow-up context, and
unread marker transitions. Deployed to PCT128 under LFL-142.

**Out of scope:** Teacher editing/deleting prior turns, cohort analytics,
email/WhatsApp notices, separate teacher-only notes, and changes to Ask Miko's
answer-key rule.

**Acceptance evidence:**

- Use existing assigned-cohort, attempt, and role authorization at every
  teacher conversation read/write boundary. Deny unassigned teachers and
  unrelated learners.
- Append teacher and learner messages in order without editing or deleting
  prior turns. Label author roles in the shared view.
- The teacher decides whether their own visible reply reveals the answer.
  Include teacher replies as explicitly labeled instructor guidance in later
  Ask Miko context, while Ask Miko still may not name the keyed letter or exact
  option text.
- Show an in-app “New teacher reply” indicator when a teacher message is newer
  than the learner's last read time. Clear it when the learner opens the
  conversation. Do not add an email or WhatsApp notification.
- Verify teacher and learner shared replies across refresh and a later visit,
  unread state transitions, append-only behavior, access denial, and no cohort
  analytics or attempt/result mutation.

## AM-03: Add the public teaser and transcript archive

**What this enables:** A homepage visitor can try Ask Miko for three successful
exchanges in a browser session, and an authorized admin can review each
anonymous transcript until its one-year expiry.

**Blocked by:** AM-01's provider-neutral tutor contract.

**Status:** Local store/worker acceptance confirms the three successful-
exchange cap, retry after provider failure, one-year expiry, admin archive
entry, and scheduled deletion. Deployed to PCT128 under LFL-142. Semantic
quality acceptance failed on the owner-provided production interaction in
LFL-143: Ask Miko confidently selected and defended the wrong option after the
learner corrected it. The one-item medium-reasoning trial (LFL-144) produced
an incomplete initial homepage reply, followed by a coherent correction
response; it is diagnostic only. Keep AM-03 open until the bounded reviewed
evaluation set and correction/retry behavior pass the recorded acceptance
checks.

**Out of scope:** Accounts, class enrollment, other course profiles including
IELTS, audio/image/file uploads, transcript export, teacher access, and learner
analytics.

**Acceptance evidence:**

- Keep TOEFL ITP Level 1 as the main homepage focus, while allowing Miko to
  respond naturally to adjacent or ordinary questions when useful. For pasted
  TOEFL multiple-choice exercises he may identify the answer and should make
  supporting evidence clear. This remains separate from the Test Center
  no-answer rule.
- Show a static Bahasa Indonesia welcome before the first visitor prompt,
  introducing Miko and its TOEFL ITP Level 1 support. This is homepage-only,
  makes no provider call, and consumes no teaser exchange. The Test Center
  keeps its question-specific empty state without a generic welcome.
- Show the provider/storage notice and reminder not to enter personal
  information before the first prompt. A prompt and Ask Miko reply form one
  `teaser exchange`; only a successfully completed exchange consumes the
  session's three-exchange limit.
- Enforce the limit server-side across refreshes using the server-managed
  `ask_miko_teaser_session` cookie and `teaserSessionHash` from the naming
  extension. A provider failure leaves the current exchange retryable and does
  not consume the cap. At three successful exchanges, disable further prompts
  and show the `/register` and WhatsApp invitation at
  `https://wa.me/6281228133278`, explaining that registration is not class
  enrollment and class access requires the manually issued code.
- Store each visible anonymous transcript in reHEARse, separate from learner
  accounts. Start its one-year retention clock when its first transcript
  record is created; show `retentionExpiresAt` in the admin archive. After
  expiry, the transcript is no longer readable and its content is removed;
  do not expose export controls.
- Restrict raw teaser transcript list/detail access to authorized admin users.
  Deny learner, teacher, and unauthenticated access. Provider requests contain
  no browser-session or account identifier and use `store: false`.
- Verify refresh/cap behavior, unresolved exchange retry, Bahasa Indonesia
  instruction with verbatim English excerpts,
  input type and size bounds, expiry/removal, notice copy, admin access,
  denied roles, and provider storage configuration.

## AM-04: Integrate Ask Miko and complete the learner usability pass

**What this enables:** The homepage teaser, learner question threads, assigned-
teacher replies, and admin transcript archive work as a coherent Ask Miko
experience, with clear and usable flows on desktop and mobile.

**Dependencies:** AM-01, AM-02, and AM-03 source implementations and their
separate access/data policies. AM-01 through AM-03 acceptance verification
remains a release gate. The owner authorized AM-04 source integration on
2026-11-22 while those runtime journeys remain pending; this does not mark the
dependencies accepted.

**Status:** Source integration and the desktop homepage visual are recorded in
LFL-141/LFL-142; route, storage, and synthetic role behavior are locally
verified. Deployed to PCT128. Mobile visual inspection, keyboard-only and
screen-reader review, and classroom acceptance remain human gates.

**Out of scope:** New tutoring behavior, new course profiles, changing answer-
key policy, teaser limits, retention, provider storage, role access, enrollment,
or adding unrelated Test Center features. Do not merge the distinct homepage,
learner-attempt, teacher, and admin data/access policies.

**Acceptance evidence:**

- Walk the joined user journeys from homepage teaser to its three-exchange
  limit and registration/WhatsApp invitation; from a completed learner attempt
  into an incorrect/omitted question thread and back to the attempt; and from a
  teacher reply to the learner's unread marker, reply, and read state. Verify
  the admin archive remains separate and admin-only.
- Keep the Ask Miko name and visual cues consistent while making context clear:
  public teaser, learner's saved question conversation, teacher reply, and
  admin-only anonymous archive. Never display one context's conversation in
  another context.
- Review first-use, loading, empty, waiting, provider-failure, unsafe-reply,
  retry, saved/reopened, unread, and teaser-limit states. Messages must remain
  understandable and recoverable without duplicate turns or lost input.
- Review responsive layout at narrow phone and desktop widths; keyboard-only
  use; visible focus; labeled controls; and screen-reader announcements for new
  messages, loading, failures, retry state, unread replies, and the disabled
  teaser composer.
- Preserve the agreed language behavior: Test Center controls in English,
  Ask Miko's Test Center explanations in Bahasa Indonesia with English source
  quotations, and homepage AI instruction in Bahasa Indonesia with English
  source text quoted verbatim.
- Recheck that learner keys remain hidden, the teacher retains assigned
  access only, the teaser limit and expiry remain server-enforced, provider
  requests contain no identity/session IDs, and no feature changes attempt,
  score, or result data.
- Record the observed desktop/mobile and role-based journeys, accessibility
  findings, unresolved usability issues, and final UI changes in an AM-04
  receipt. No deployment or classroom verification claim without that evidence.

## AM-05: Make Test Center Ask Miko conversations feel like chat

**What this enables:** Learners and assigned teachers can read and continue an
Ask Miko question conversation through a familiar, role-separated chat surface
instead of generic stacked cards.

**Blocked by:** None. D061 and the LFL-148 plan are accepted. This slice is
presentation-only and keeps the existing APIs and persistence.

**Acceptance evidence:**

- Apply the same chat treatment to learner and teacher views: You/learner
  bubbles on the right; Miko and teacher bubbles on the left; clear labels; no
  avatars; readable long-message wrapping.
- Keep the message stream as the only scroll region. Follow the latest message
  on open/new reply only when already near the bottom; preserve an upward
  reader position.
- Attach the auto-growing message composer to the chat panel. Enter creates a
  newline; Shift+Enter sends; the Send button remains keyboard-, pointer-, and
  touch-usable. Preserve existing retry and disabled states.
- Verify desktop and narrow mobile rendering, visible focus, semantic log and
  composer labels, and unchanged API/persistence behavior. Record source,
  focused UI tests, full checks, and known visual/accessibility limits in an
  LFL-148 receipt. Do not claim classroom verification here.

## AM-06: Give homepage Miko flexible tutoring and responsive wait/retry UX

**What this enables:** Homepage visitors can receive natural, adaptive help
without a rigid redirect or response template and can see their message and
Miko's activity while a reply is being prepared.

**Decision:** D062 accepted; Work ID LFL-149. This slice changes only the
homepage provider instructions and teaser interaction. Keep Bahasa Indonesia
instruction, exact English source text, three successful exchanges, anonymous
saved conversations and retry behavior, one-year retention, and current
provider boundary. Test Center prompt and key policy do not change.

**Acceptance evidence:**

- Keep TOEFL ITP Level 1 as the homepage's main focus while allowing natural
  answers to adjacent or ordinary questions. Briefly explain limits only when
  Miko cannot help. Remove the blanket unrelated-question redirect.
- Let Miko choose context, clues, reasoning, examples, and check-ins as useful.
  Do not require an opening frame or a fixed answer position. Preserve answer
  and evidence behavior for pasted multiple-choice exercises.
- Show the visitor's message immediately after submission and animated dots
  with `Miko sedang mengetik…` until the current non-streaming request returns
  the complete reply. Respect reduced-motion preferences.
- If generation fails after the message is saved, show retry inline beneath
  that visitor message, stop the typing state, and retry the same exchange
  without duplicate messages or teaser-count consumption.
- Review TOEFL, multiple-choice correction, adjacent/general, unsupported, and
  multi-turn cases; accessible status announcements; failure/retry behavior;
  and reduced-motion preference. Record exact evidence and remaining semantic
  acceptance limits in an LFL-149 receipt.

## Proposed dependency order

```text
AM-01 ──> AM-02 ──┐
   └────> AM-03 ──┴──> AM-04
```

The learner Test Center slice establishes the course-profile tutor contract;
teacher collaboration and the public teaser can then use it as separate
contexts with independent persistence and access policies. AM-04 joins and
reviews those completed surfaces without collapsing their separate policies.
AM-02 and AM-03 were authorized on 2026-11-22. The owner authorized AM-04
implementation under Work ID LFL-141 after requesting exact teaser expiry
deletion first. Its integrated journey/accessibility acceptance remains pending
until evidence is available.

## AM-11: Give public Ask Miko ten exchanges per 72-hour browser chat

**Work ID:** LFL-157. **Decision:** D068. **Status:** Deployed to PCT128 on
2026-11-24. See the [LFL-157 receipt](./LFL157_ASK_MIKO_SESSION_RECEIPT.md).

**Outcome:** Allow ten successful prompt/reply exchanges in each public Ask
Miko browser chat. Start a new chat 72 hours after the first prompt in the
current chat. Keep each expired chat in the admin-only anonymous archive under
the existing one-year retention policy.

If a visitor prompt was saved but Miko's reply failed, its retry expires with
that chat at 72 hours. The prompt and failure remain in the old admin archive;
the new chat starts empty. Failed provider requests and retries do not consume
one of the ten successful exchanges. The owner confirmed this behavior on
2026-11-24.

**Must preserve:** Server-enforced session lifetime and exchange count;
refresh-safe session identity; no visitor account link; `store: false`;
content-free logs; private admin-only archive; one-year retention measured
from the first saved prompt; existing retry behavior during the active 72-hour
chat; and all learner/Test Center conversation limits and answer-key rules.

**Acceptance evidence:**

- Ten successful replies are allowed; the eleventh prompt is blocked until a
  new 72-hour chat begins. Failed replies do not consume an exchange.
- The 72-hour lifetime starts with the first saved prompt, survives page
  refreshes, and is enforced on the server. An already-open page also moves to
  a fresh empty chat when the lifetime ends.
- Expiry creates a new public conversation without deleting or reusing the
  old one. Both remain isolated in the admin archive until their respective
  one-year retention deadlines.
- A pending failed reply expires with its old chat, subject to confirmation of
  the stated assumption.
- Migration is additive and preserves existing session/transcript rows and
  their retention deadlines. No attempt, score, or Test Center data changes.
- Focused session/count/retry tests, `pnpm check`, production container build,
  app-only PCT128 deployment, and live health/session-boundary checks are
  recorded in the receipt. Human classroom verification remains separate.

Parent spec: [AM-11 implementation and deployment plan](./LFL157_ASK_MIKO_SESSION_PLAN.md).
