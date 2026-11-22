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
| Tutor context | `AskMikoContextKind` / `contextKind` | `homepage_teaser` or `test_center_question_review` |
| Course profile | `CourseProfileId` / `courseProfileId` | Initial value: `toefl_itp_level_1` |
| Message author | `AskMikoMessageRole` / `messageRole` | `visitor`, `learner`, `teacher`, or `ask_miko` |
| Conversation | `AskMikoConversation` / `conversationId` | One saved homepage session or one completed Test Center question conversation |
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
| Grounding material | `sourceContext` | Relevant English passage or reviewed transcript text; never audio bytes |
| Answer options | `options` | Option-letter to exact source-text mapping |
| Prior turns | `conversationHistory` | Ordered visible messages without internal IDs |
| Record creation time | `createdAt` | Server-assigned creation time for a conversation or message |
| Teaser count | `exchangeCount` | Number of used public teaser exchanges for the session |
| Teaser limit | `teaserExchangeLimit` | Three exchanges per browser session |
| Teaser retention period | `teaserRetentionPeriod` | One year from creation of the first transcript record |
| Anonymous session token digest | `teaserSessionHash` | Server-only hash used to carry the public session cap across refreshes |
| Retention deadline | `retentionExpiresAt` | Public transcript expiry, calculated from the agreed retention clock start |
| Prompt contract version | `promptVersion` | Versioned identifier for the context-specific tutor instructions |
| Data contract version | `contractVersion` | Versioned identifier for the provider request or reply shape |
| Teacher reply indicator | `hasUnreadTeacherReply` | Computed learner-view state; true when a teacher reply is newer than the learner's last read time |
| Learner read time | `lastLearnerReadAt` | Server-assigned time used to compute the unread teacher-reply indicator |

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
  question context. It contains no learner, candidate, account, assignment,
  attempt, resource, conversation, or teaser-session identifiers.
- `AskMikoProviderReply`: validated reply with
  `contractVersion: "ask-miko-provider-reply.v1"` and `replyText`.
- `AskMikoMessage`: persisted visible turn with `messageId`, `conversationId`,
  `messageRole`, `messageText`, and `createdAt`. A Test Center conversation
  also carries `attemptId`, `section`, `questionNumber`, `packageVersion`, and
  `lastLearnerReadAt`; `hasUnreadTeacherReply` is derived, not an independently
  stored flag. A public teaser conversation carries `courseProfileId`,
  `exchangeCount`, and `retentionExpiresAt`. The one-year
  `teaserRetentionPeriod` clock begins at `createdAt`. Failed provider
  attempts do not increment `exchangeCount`; retries remain within the same
  exchange.

Provider-specific role names and envelope fields stay inside the provider
adapter. The provider request uses `store: false` in both contexts. AI output
and prompt versions are recorded separately from conversation identifiers.
Use `ask-miko-homepage.2026-11-22.v1` and
`ask-miko-test-center.2026-11-22.v1` as the initial `promptVersion` values;
increment `vN` when the prompt behavior changes materially.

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
