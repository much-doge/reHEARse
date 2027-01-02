# Ask Miko naming dictionary

Status: canonical planning vocabulary for LFL-128. New cross-boundary names
must follow this dictionary; an implementation may amend it before changing a
contract. This is feature-scoped and does not authorize renaming unrelated
reHEARse or Test Center code.

The root [glossary](../GLOSSARY.md) defines domain meanings. The project-wide
[naming dictionary](./NAMING_DICTIONARY.md) and
[identifier inventory](./NAMING_INVENTORY.tsv) are authoritative for the full
codebase, including locals. This extension gives the additional Ask Miko
contract mappings and intentional legacy aliases.

## Identifier style

- TypeScript types and interfaces use `PascalCase`; functions, values, and
  JSON properties use `camelCase`.
- SQL tables and columns use `snake_case`, following the existing migrations.
- Enum values and versioned contract identifiers use lowercase `snake_case`
  and dotted `vN` contract versions.
- Environment variables use uppercase `SCREAMING_SNAKE_CASE`. Reuse the
  existing feedback-provider configuration; do not add an Ask Miko-specific
  model variable unless a ticket records a concrete need.

## Canonical domain identifiers

| Concept | Canonical code name | Values or meaning |
|---|---|---|
| Tutor context | `AskMikoContextKind` / `contextKind` | `homepage_teaser`, `test_center_question_review`, or `learning_station` |
| Course profile | `CourseProfileId` / `courseProfileId` | Initial value: `toefl_itp_level_1` |
| Message author | `AskMikoMessageRole` / `messageRole` | `visitor`, `learner`, `teacher`, or `ask_miko` for visible persisted turns |
| Provider context role | `AskMikoProviderTurnRole` / `messageRole` | Visible message roles plus `context_summary`, a provider-only server-created continuity summary of older turns |
| Conversation | `AskMikoConversation` / `conversationId` | One saved homepage session, completed Test Center question, or scoped Learning Station stage conversation |
| Message | `AskMikoMessage` / `messageId` | One append-only turn in a conversation |
| Message text | `messageText` | Exact visible text for a visitor, learner, or teacher turn |
| AI reply text | `replyText` | Learner-facing text returned by Ask Miko |
| Assessment section | `section` | `listening`, `structure`, or `reading` |
| Assessment question | `questionNumber` | One-based number within its section |
| Pinned assessment package | `packageVersion` | Server-resolved package version used by the completed attempt |
| Learner's choice | `selectedOptionLetter`, `selectedOptionText` | Both are null when the question was omitted |
| Keyed choice | `correctOptionLetter`, `correctOptionText` | Server-resolved values; never part of learner-facing DTOs |
| Response classification | `responseOutcome` | `incorrect` or `omitted`; server-derived |
| Question wording | `questionText` | Original question prompt, preserving source wording |
| Underlined grammar choices | `underlinedTextByOption` | Structure error-identification source phrase keyed by its printed A-D underline; server/provider context only |
| Grounding material | `sourceContext` | Relevant English passage or reviewed transcript text; never audio bytes |
| Answer options | `options` | Option-letter to exact source-text mapping |
| Prior turns | `conversationHistory` | Ordered visible messages without internal IDs |
| Conversation continuity | `conversationHistory` plus current `messageText` | Complete current-thread teaching context: prior visible turns in order, with the current turn sent once; never crosses conversation boundaries. For an oversized Test Center request, older turns may be represented by one provider-only `context_summary` turn while the saved transcript remains complete |
| Record creation time | `createdAt` | Server-assigned creation time for a conversation or message |
| Teaser count | `exchangeCount` | Number of used public teaser exchanges for the session |
| Teaser limit | `teaserExchangeLimit` | Ten successful exchanges per fixed browser session |
| Teaser session period | `teaserSessionPeriod` | Seventy-two hours from the first saved visitor prompt; page refreshes do not extend it |
| Teaser session expiry | `sessionExpiresAt` | Server-provided deadline used to refresh an open public chat into a fresh session |
| Expired teaser session | `sessionExpired` | Server-only read status telling the route to rotate an expired public browser token |
| Teaser retention period | `teaserRetentionPeriod` | One year from creation of the first transcript record |
| Anonymous session token digest | `teaserSessionHash` | Server-only hash used to carry the public session across refreshes and rotate it at expiry |
| Retention deadline | `retentionExpiresAt` | Public transcript expiry, calculated from the agreed retention clock start |
| Prompt contract version | `promptVersion` | Versioned identifier for the context-specific tutor instructions |
| Data contract version | `contractVersion` | Versioned identifier for the provider request or reply shape |
| Teacher reply indicator | `hasUnreadTeacherReply` | Computed learner-view state; true when a teacher reply is newer than the learner's last read time |
| Learner read time | `lastLearnerReadAt` | Server-assigned time used to compute the unread teacher-reply indicator |
| Learner retry target | `retryMessageId` | Existing learner message retried after a provider/validation failure; prevents duplicate learner turns |
| Tutor port | `AskMikoProvider` | Provider-neutral application boundary for learner-facing Ask Miko requests |
| Private item context | `AskMikoQuestionContext` | Server-resolved item, attempt outcome, key, and source grounding; never returned to the candidate |
| Test Center conversation row | `ask_miko_question_conversation` | One conversation for a completed attempt and missed question |
| Visible message row | `ask_miko_conversation_message` | One append-only learner, teacher, or Ask Miko visible turn |
| Learner-visible message contract | `AskMikoVisibleMessage` | DTO fields: `messageId`, optional `clientMessageId` for safe retry recovery, `messageRole`, `messageText`, `createdAt` |
| Conversation read model | `AskMikoConversationView` | Candidate DTO with `conversationId`, `packageVersion`, and ordered `messages` |
| Learner-turn operation | `askMikoLearnerTurn` | Saves a learner turn, requests/validates Ask Miko output, and returns only visible turns |
| Conversation read operation | `readAskMikoConversation` | Owner-authorized read of a missed item thread on a completed attempt |
| Provider adapter | `OpenAIAskMikoProvider` | OpenAI Responses implementation of the provider-neutral `AskMikoProvider` port |
| Provider factory | `createAskMikoProvider` | Reads existing `FEEDBACK_PROVIDER` and `OPENAI_*` configuration; adds no Ask Miko-specific provider settings |
| Ask Miko failure log event | `ask_miko_generation_failed` | Content-free operational event with only context kind and allowlisted failure category |
| Effective review source | `reviewAttemptIdForQuestion` | Uses the completed teacher-reset attempt that supplied a displayed effective result; otherwise uses the current attempt |
| Learning Station stage | `stage` | `explore`, `guided`, or `practice`; server-derived lesson revision is recorded in the scope |
| Learning Station conversation scope | `LearningStationAskMikoScope` | One learner, unit, stage, lesson revision, and, for Practice, one owned `runId` plus `instanceId` |
| Learning Station saved conversation | `LearningStationAskMikoConversation` / `learning_station_ask_miko_conversation` | Append-only learner-only dialogue; no teacher projection or cross-question history |
| Learning Station message row | `learning_station_ask_miko_message` | Append-only `learner` or `ask_miko` turn with `learning-station-ask-miko-message.v1` |
| Learning Station practice context | `AskMikoLearningStationContext` | Current authored lesson material plus only server-saved evidence for the scoped question; no unsaved draft or ownership identifiers |
| Released practice answer | `answerRelease` | Present in provider input only for an explicit answer request after the existing reveal event; a saved response alone does not release the key |
| Learning Station request contract | `learning-station-ask-miko-request.v1` | Versioned POST request for free-form help; session supplies learner identity |
| Learning Station read contract | `learning-station-ask-miko-read.v1` | Versioned GET query scope for a stage and, in Practice, one run and question |
| Learning Station conversation contract | `learning-station-ask-miko-conversation.v1` | Ordered saved learner and Miko turns returned by GET and POST |
| Learning Station provider request | `ask-miko-learning-station-provider-request.v1` | Provider-neutral variant with authored stage context and native ordered dialogue; excludes learner and run identifiers |
| Learning Station prompt | `ask-miko-learning-station.2027-01-03.v2` | English-only instructional policy; before Reveal the provider gets only safe lesson context, saved response state and a generic clue instruction; explicit answer requests get a clue until release |
| Legacy station tutor | `subjectTutor` / `subject-tutor.v2` | Retired by LFL-216; the authored-response index picker is not called by a route or UI |

## Contract names

- `AskMikoTeaserRequest`: public request with `messageText`; browser session
  identity comes from the server-managed `ask_miko_teaser_session` cookie, not
  a caller-supplied ID. Store only its digest as `teaserSessionHash`.
- `AskMikoQuestionRequest`: Test Center request with `attemptId`, `section`,
  `questionNumber`, and `messageText`. The server resolves the learner,
  assignment, package version, question, response, and key after authorization.
- `AskMikoProviderRequest`: provider-neutral request with
  `contractVersion: "ask-miko-provider-request.v1"`, `contextKind`,
  `courseProfileId`, `messageText`, `conversationHistory`, and the applicable
  question context for homepage and Test Center. Learning Station uses the
  separate `ask-miko-learning-station-provider-request.v1` variant without a
  TOEFL course profile. Provider requests contain no learner, candidate,
  account, assignment, attempt, run, instance, resource, conversation, or
  teaser-session identifiers.
- For Structure error-identification questions, `AskMikoQuestionContext`
  includes the exact `questionText` plus `underlinedTextByOption`, a map from
  A-D to each exact underlined English phrase. Other question kinds omit this
  map. Do not flatten away the underline-to-option relationship.
- `AskMikoProviderReply`: validated reply with
  `contractVersion: "ask-miko-provider-reply.v1"` and `replyText`.
- `AskMikoProviderError`: safe provider failure with a non-content error code.
- `AskMikoProviderTurn`: provider-facing `messageRole` and `messageText` sent
  as ordered conversation context; no internal identifiers are included. A
  `context_summary` role is server-created, extractive, provider-only context
  for older turns and is never persisted or shown as a visible author.
- Learning Station `Explore` uses only the current unit's purpose,
  illustration, example, and materials blocks. `Guided` uses purpose, example,
  and practice blocks. Practice uses the pinned question prompt, server-saved
  answer/revision/uncertainty outcome, submitted words, and already released
  feedback. Its sentence and answer release are included only for an explicit
  answer request after the existing reveal event. The current authored unit
  revision is used for lesson stages; a pinned Practice question carries its
  own content revision. A revision mismatch omits current unit blocks from
  that Practice payload rather than mixing revisions.
- In Practice, an unsaved selection is browser state and is never read by the
  route. An unreleased Practice sentence and answer are omitted from provider
  context; a direct answer request gets them only after the existing explicit
  Reveal event. A saved response alone does not release the key. Before
  persistence, replies without `answerRelease` are checked against the withheld
  answer phrase and its substantive terms. A clue request never gets the answer
  field. Provider input stays under the shared 80,000-byte bound; visible
  transcript remains complete while only oversized provider history may be
  extractively compacted. OpenAI Responses storage remains disabled (`store:
  false`).
- Learning Station turns use the same `FEEDBACK_PROVIDER`, `OPENAI_API_KEY`,
  `OPENAI_MODEL`, `OPENAI_API_URL`, timeout, and reasoning-effort configuration
  as the other Ask Miko flows. The existing generation queue records this as a
  third message scope. A generated turn stores the shared provider name/model
  metadata and versioned message/prompt identifiers. The learner can read only
  their exact authorized scope; teachers and admins have no chat projection.
  Messages have no automatic expiry and remain append-only with Learning
  Station evidence. Provider failure keeps the learner message pending for a
  same-message retry and creates no Miko reply.
- Failed Ask Miko generation leaves the last learner message pending. A retry
  supplies its `retryMessageId`; the server retries that same turn and does not
  append a duplicate learner message. A new learner turn is rejected while a
  prior turn has no saved Ask Miko reply.
- The learner API is `POST /api/test-center/ask-miko` with `attemptId`,
  `section`, `questionNumber`, `messageText`, and optional `retryMessageId`;
  `GET /api/test-center/ask-miko` reads the same attempt/question thread.
- `ask_miko_question_conversation` stores `attempt_id`, `section`,
  `question_number`, `package_version`, `course_profile_id`, and `created_at`.
  `ask_miko_conversation_message` stores `conversation_id`, `sequence_number`,
  `message_role`, `message_text`, `contract_version`, optional AI-only
  `prompt_version`, `provider_name`, `model_name`, and `created_at`.
- `AskMikoMessage`: persisted visible turn with `messageId`, `conversationId`,
  `messageRole`, `messageText`, and `createdAt`. A Test Center conversation
  also carries `attemptId`, `section`, `questionNumber`, `packageVersion`, and
  `lastLearnerReadAt`; `hasUnreadTeacherReply` is derived, not an independently
  stored flag. A public teaser conversation carries `courseProfileId`,
  `exchangeCount`, and `retentionExpiresAt`. The one-year
  `teaserRetentionPeriod` clock begins at `createdAt`. Failed provider
  attempts do not increment `exchangeCount`; retries remain within the same
  exchange.

AM-02 teacher collaboration uses `AskMikoTeacherConversationView`,
`readTeacherAskMikoConversation`, `appendTeacherAskMikoMessage`,
`staffActorId` at the teacher authorization boundary, and learner-state
`unreadAskMikoQuestions` keyed by `section:questionNumber`. Persist
`teacher_actor_id` only on teacher-authored turns. `last_learner_read_at` is
the per-conversation read marker; derive
unread status from teacher-message timestamps rather than storing a boolean.
Teacher reply requests use `clientMessageId` for idempotency across transport
retries; it is not sent to Ask Miko and is persisted as `client_message_id`.
Learner turns use the same identifier to recover an uncertain request without
duplicating the learner turn or Ask Miko reply. Migration 052 adds the field and
its conversation/role-scoped uniqueness constraint.

AM-03 public teaser contracts use `AskMikoTeaserRequest` with
`ask-miko-teaser-request.v1`, and `AskMikoTeaserView` with
`ask-miko-teaser-view.v2`; visible transcript records use
`AskMikoTeaserMessage`. `AskMikoTeaserArchiveEntry`, `askMikoTeaserTurn`,
`readAskMikoTeaserArchive`,
`readAskMikoTeaserTranscript`, and server-only `teaserSessionHash`. Persist
anonymous records in `ask_miko_teaser_session`,
`ask_miko_teaser_conversation`, and `ask_miko_teaser_message`. Use
`ask_miko_teaser_session` as the HTTP-only browser cookie name,
`teaserExchangeLimit` as the successful exchange cap, and
`teaserSessionPeriod` / `sessionExpiresAt` for the fixed 72-hour session
deadline, and `teaserRetentionPeriod` / `retentionExpiresAt` for one-year
transcript expiry. The session deadline is based on the database session's
`created_at`, not the most recent request. Failed turns expire with the public
session while remaining in the admin archive. Never send the cookie value or
`teaserSessionHash` to the provider.
The `ask-miko-retention-scheduler` Compose service runs
`scripts/ask-miko-retention-scheduler.mjs`; the
`ask_miko_teaser_retention_schedule` PostgreSQL notification wakes it when an
expiry is inserted or changed. The worker deletes with the database clock and
holds no transcript content in memory.

Provider-specific role names and envelope fields stay inside the provider
adapter. The provider request uses `store: false` in both contexts. AI output
and prompt versions are recorded separately from conversation identifiers.
Use `ask-miko-homepage.2026-11-22.v1` for the initial homepage prompt. D058
supersedes its visitor-language matching behavior and establishes
`ask-miko-homepage.2026-11-22.v2`: Bahasa Indonesia instruction with source
English preserved verbatim. D059 establishes
`ask-miko-homepage.2026-11-22.v3` for the context-first, scaffolded teaching
flow and scope redirect, and
`ask-miko-test-center.2026-11-22.v4` for its context-first, scaffolded
teaching flow and explicit avoidance of keyed answer text in all quotations
and examples. D060 adds provider-only `context_summary` handling, so the Test
Center prompt becomes `ask-miko-test-center.2026-11-22.v5`. D059 first
established Test Center v3; LFL-145's canary review led to v4. The Test Center
prompt moved to v2 when explicit underline-to-option grounding was added before
its first provider use. D063 establishes
`ask-miko-test-center.2026-11-23.v6` for adaptive, natural Test Center
narration while retaining the no-key rule and removing app-defined generated
output token and character ceilings. D066 establishes
`ask-miko-test-center.2026-11-23.v7`, allowing natural quotation and analysis
of every option while retaining the direct-disclosure guard. D067 supersedes
that guard and establishes `ask-miko-test-center.2026-11-23.v8`, which permits
direct answers followed by substantial pedagogical explanation. Previous
prompt versions remain valid historical provenance for saved messages.
Increment `vN` when prompt behavior changes materially. D062 supersedes the
homepage behavior of D059 and establishes
`ask-miko-homepage.2026-11-23.v4` for TOEFL-first flexible answers and adaptive
teaching. D063 supersedes Test Center v5 behavior.

## Existing names and compatibility mappings

The current teacher-only Clippy contract remains unchanged. Its names are
legacy to that feature and must not be reused in new Ask Miko contracts:

| Existing name | Existing meaning | Ask Miko name |
|---|---|---|
| `question` | Numeric Test Center question number in the Clippy request | `questionNumber` |
| `response` | Selected option letter | `selectedOptionLetter` |
| `selectedResponse` | Exact selected option text | `selectedOptionText` |
| `prompt` | Question wording | `questionText` |
| `hint` | Teacher-facing Clippy output | `replyText` for learner-facing Ask Miko output |
| `correctAnswer` | Keyed option letter in a review result | `correctOptionLetter` |

The existing teacher review boundary also uses `candidateActorId`,
`staffActorId`, and `resourceId`. Keep those names where required by that
legacy boundary. New learner Ask Miko requests use authenticated ownership of
`attemptId`; they do not accept a caller-provided candidate or resource ID.
Provider payloads never receive those identifiers.

## Provider context fields

For `test_center_question_review`, use these explicit fields:

- `section`, `questionNumber`, and `questionText`;
- `sourceContext` with only the relevant English source text;
- `options`, mapping option letters to exact source text;
- `responseOutcome`, either `incorrect` or `omitted`;
- `selectedOptionLetter` and `selectedOptionText`, null for an omission;
- `correctOptionLetter` and `correctOptionText` for private grounding; and
- `conversationHistory`, where each turn has `messageRole` and `messageText`.

For `homepage_teaser`, use `courseProfileId`, `messageText`, and
`conversationHistory`. Neither provider context includes a session or account
identifier. Storage names follow the same words with SQL `snake_case`, such as
`question_number`, `message_role`, `message_text`, and `retention_expires_at`.

## Change rule

Before adding another public, persisted, provider, or cross-module name, search
this dictionary and the adjacent code. Reuse the canonical name when the
meaning is the same. If a compatibility boundary requires an alias, add the
mapping here and explain the boundary in the spec or ticket before coding.

## Presentation name (LFL-146)

Use **Ask Miko / Tanya Miko** for the feature title and **Miko** for the
character, message author, and character status. Internal Ask Miko identifiers
remain unchanged. See the LFL-146 section of the Ask Miko plan.

## Chat presentation names (LFL-148)

Use **Ask Miko chat** for the learner/teacher Test Center conversation surface
and **message composer** for its text-entry/send control. Keep the feature title
**Ask Miko** in headings and actions, but label the character's message author
as **Miko**. Learner Ask Miko chat uses the shared panel, timeline, and message
composer across Learning Station and completed Test Center review. Teacher
discussion remains a distinct human-reply surface. Enter inserts a newline;
Shift+Enter submits a message.

## Shared chat and waiting presentation (LFL-151)

`AskMikoPanel` is the shared learner-facing panel around the conversation
timeline and message composer. It standardizes the heading, privacy/context
notice, bordered conversation area, composer layout, send button, narrow-screen
stacking, and reduced-motion treatment for Learning Station and Test Center
review. Surface descriptions and visibility rules stay specific to their
conversation: Learning Station is private to that learner; Test Center review
is visible to the assigned teacher.

### Witty turn rotation (LFL-158)

| Meaning | Canonical identifier | Notes |
| --- | --- | --- |
| Zero-based count selecting the current waiting-message set | `progressTurnIndex` | Derived from visible initiating learner/visitor or teacher turns; it is presentation state, not persisted conversation metadata. |
| Helper argument selecting a waiting-message set | `turnIndex` | Fourth argument of `askMikoProgressPhrase`; defaults to zero for compatibility. |
| Character-driven Miko wait-message pool | `phrases[locale].miko` | Contains at least fifteen reachable lines in both `en` and `id`; phrases are playful character copy, not provider telemetry. |

## Conversational fidelity (LFL-159)

| Meaning | Canonical term | Notes |
| --- | --- | --- |
| What the learner is doing with the latest message | learner conversational act | Examples: requesting a clue, requesting the answer, accepting Miko's offer, expressing difficulty, challenging a claim, or requesting elaboration. Do not call this learner intent inference in persisted data; it is an in-request teaching interpretation. |
| Amount or kind of help the learner explicitly asks for | requested support level | A clue is narrower than a direct answer. The learner may change the requested support level in a later turn. |
| Exercise, example, comparison, explanation, or other action Miko proposed in its immediately preceding turn | offered next action | It is represented by the visible conversation, not a new persisted state field. An affirmative learner follow-up asks Miko to perform it. |
| Provider input represented as ordered `system`, `user`, and `assistant` messages | native dialogue turns | Learner turns map to `user`, Miko turns to `assistant`; teacher guidance and continuity summaries stay explicitly labelled context. |
| Typed Responses API input message | `AskMikoProviderInputMessage` | Adapter-level message with a supported role and string content; not persisted or exposed as an application DTO. |
| Build the exact provider input from a request | `buildAskMikoProviderInput` | Preserves the homepage wire shape and builds native dialogue turns for Test Center. |
| Check actual serialized provider input size | `fitsAskMikoProviderInput` | Measures the same input array sent to the provider against `MAX_INPUT_BYTES`. |

The current Test Center prompt version is
`ask-miko-test-center.2026-11-24.v9`. Historical prompt versions remain valid
values in saved Ask Miko messages.

Use `AskMikoChatTimeline` for the shared cross-surface message list and
`AskMikoChatMessage` for normalized visible turns. A timeline message uses
`messageId`, `messageRole` (`learner`, `visitor`, `teacher`, or `ask_miko`),
and `messageText`; callers retain surface-specific contracts and labels.
Use `pendingKind` (`miko` or `teacher`) to choose truthful progress language,
and `locale` (`en` or `id`) for the surface's interface language. The staged
copy is elapsed-time UX, not provider progress. `ASK_MIKO_TIMEOUT_MS` controls
only the Ask Miko provider adapter, defaults to `90000`, and is independent of
`OPENAI_TIMEOUT_MS` used by general feedback and Clippy providers. Set its
documented maximum to `300000`.

## LFL-193 — pending generation and presentation

- `ask_miko_generation` is a transient work record referencing exactly one saved visitor or learner message. `accepted_at` starts the waiting clock; `available_at` is the next claim time or lease expiry, not a completion estimate. `tries` counts claims, not billable exchanges.
- `Prefer: respond-async` opts a POST into durable acceptance. `generatingSince` is the ISO timestamp of an active job returned with the authorized transcript. A pending saved message without an active job exposes `retryMessageId` instead. The reply schema remains `ask-miko-provider-reply.v1`.
- `ask-miko-homepage.2026-12-15.v5` and `ask-miko-test-center.2026-12-15.v10` identify the new prompt instructions. `MikoRich` presents approved roles, not stored HTML. `nextSteps` derives optional local actions from a final offer, not from executable model output.
