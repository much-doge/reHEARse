# LFL-216 · Ask Miko route and surface inventory

This source inventory supplements the LFL-216 implementation criteria and the
earlier source audit in `LFL215_ASK_MIKO_AUDIT.md`. It records routes and code
placement. It does not assert that the current production site is running this
source revision.

## Count

There are **four Ask Miko API route paths**, each with `GET` and `POST` handlers.
Three paths can generate model replies: the public homepage teaser, completed
Test Center learner review, and Learning Station learner help. The Test Center
teacher route reads and appends **human teacher messages** to learner question
conversations; it does not call a model. Learning Station's `kind: "report"`
POST is also deterministic progress reporting, not a model reply. The two
`/admin/ask-miko` pages are server-rendered archive views, not extra API paths.

| API path | Methods | App placement and actor | Model-generated? | Main scope |
| --- | --- | --- | --- | --- |
| `/api/ask-miko/teaser` | `GET`, `POST` | Public homepage `#ask-miko`; anonymous visitor starts or continues a teaser and sends a free-form question | Yes, on `POST` | Cookie-scoped public conversation |
| `/api/test-center/ask-miko` | `GET`, `POST` | Completed Test Center answer review; signed-in learner opens an incorrect or omitted question and asks about it | Yes, on `POST` | Learner-owned completed attempt, section and question |
| `/api/test-center/teaching/ask-miko` | `GET`, `POST` | Test Center teacher forum and per-question staff view; assigned teacher/admin reads a thread or posts a human reply | No | Authorized resource, candidate, completed attempt, section and question |
| `/api/learning-station/ask-miko` | `GET`, `POST` | Learning Station lesson materials, guided example and sentence practice; assigned learner opens the stage thread and asks in free text | Yes, for `kind: "ask"`; `kind: "report"` stays deterministic | Learner, unit, lesson revision and stage; Practice also pins one owned run/question |

## Surface detail

### Public homepage teaser

`src/app/page.tsx` exposes the teaser from the hero/footer. The
`AskMikoHomepageTeaser` client component loads its cookie-scoped thread with
`GET`, sends free-form text with `POST`, and polls the same route while the
shared generation queue works. The homepage prompt (`ask-miko-homepage...v5`)
speaks Indonesian and covers TOEFL ITP plus ordinary adjacent questions. It
grounds on the visitor's message and ordered conversation; it does not resolve
a private course package. The public surface has a 72-hour session, ten
successful exchanges and one-year transcript retention. The `/admin/ask-miko`
archive is restricted to administrators. See `src/app/page.tsx`,
`src/components/ask-miko-homepage-teaser.tsx`,
`src/app/api/ask-miko/teaser/route.ts`,
`src/adapters/feedback/ask-miko-teaser-store.ts`, and
`src/app/admin/ask-miko/`.

### Completed Test Center learner review

`AskMikoThread` appears in completed answer review for incorrect and omitted
questions. It reads and submits against `/api/test-center/ask-miko` and stores
one thread per eligible learner-owned completed attempt, section and question.
The server adapter resolves the pinned test content and answer data. The
provider may receive the exact question, passage or reviewed transcript, every
option, Structure underlining and keyed answer, plus ordered conversation
history and teacher guidance. The learner UI asks Miko to keep clues short of
the keyed answer unless the learner explicitly asks for the answer; this
review happens after submission. The prompt is Indonesian while quoted test
material remains English. The model reply is saved with the question thread,
which the assigned teacher may also see. These Test Center records and keys do
not enter Learning Station context. See
`src/components/test-center/diagnostic-test.tsx`,
`src/components/test-center/ask-miko-thread.tsx`,
`src/app/api/test-center/ask-miko/route.ts`,
`apps/protefl-center/src/adapters/postgres-diagnostic.ts`, and
`src/adapters/feedback/openai-ask-miko-provider.ts`.

### Test Center teacher collaboration

`/test-center/teaching` lists learner question threads; resource attempt review
also embeds the same staff thread. `GET` reads the selected learner question or
lists topics. `POST` calls `appendTeacherAskMikoMessage` with the signed-in
teacher/admin and assignment-scoped resource, candidate, attempt and question.
The teacher's human reply is visible to the learner and is included as labeled
guidance in later Test Center model turns. The route does not invoke Ask Miko's
provider. It shares the Test Center question conversation, not the Learning
Station conversation. See
`src/app/api/test-center/teaching/ask-miko/route.ts`,
`src/components/test-center/teacher-ask-miko-forum.tsx`,
`src/components/test-center/teacher-ask-miko-thread.tsx`, and
`apps/protefl-center/src/adapters/postgres-diagnostic.ts`.

### Learning Station learner help

LFL-216 replaces the previous `subjectTutor` authored-response index picker.
The learner page mounts `StationHelp` for Explore, Guided and Practice. `GET`
loads the saved conversation under `learning-station-ask-miko-read.v1`.
`POST` accepts a free-form `learning-station-ask-miko-request.v1` turn or the
existing deterministic report request. Replies use the shared provider and
queue, are validated against `ask-miko-provider-reply.v1`, and persist under
`learning-station-ask-miko-conversation.v1` and
`learning-station-ask-miko-message.v1`.

The current English prompt version is
`ask-miko-learning-station.2027-01-03.v2`; migration 074 allows both this and
the historical v1 on immutable stored replies. Explore and Guided receive only
blocks selected for that stage, the current message and scoped conversation
history. Before Practice Reveal, the provider receives the lesson objective,
only the general `purpose` and `transfer` blocks, a generic unreleased-practice
prompt, and the server-derived saved response state. The exact item prompt and
sentence, selected words, feedback, current learner message and prior dialogue
are withheld. The original learner turn and complete visible thread remain
saved for the learner; synchronous and queued generation use the same redacted
provider boundary. This fail-closed state gives a general free-form clue and
does not claim to reason from item-specific evidence. After Reveal, saved item
context is eligible. The sentence and answer basis enter provider input only
when the learner explicitly asks for the answer; an explicit clue request
continues to omit them. The server also rejects the normalized answer and a
tested non-contiguous answer restatement before persistence, though this
lexical check cannot prove detection of every semantic paraphrase. Provider
history is ordered and bounded when eligible; any extractive continuity
summary is provider-only while the learner's saved transcript remains
complete. Server-generated learner, ownership, run and instance IDs do not
enter provider requests.

Learning Station conversations are append-only, have no automatic expiry, and
have no teacher/admin projection. All reads and writes require a learner
session, active station assignment and ownership validation. Practice scope is
rechecked before generation and persistence. The old deterministic progress
report remains separate from model generation. See
`src/components/learning-station/subject-station.tsx`,
`src/components/learning-station/station-help.tsx`,
`src/app/api/learning-station/ask-miko/route.ts`,
`src/adapters/learning-station/ask-miko-context.ts`,
`src/adapters/learning-station/ask-miko-store.ts`, and migrations
`073_learning_station_ask_miko.sql` and
`074_learning_station_ask_miko_prompt_v2.sql`.

## What is shared and what is different

| Concern | Shared implementation | Surface-specific behavior |
| --- | --- | --- |
| Provider/runtime | One provider-neutral `AskMikoProvider`, `createAskMikoProvider`, JSON reply validation, and OpenAI Responses adapter. All four handlers are dynamic Node.js routes in the same Next application. There is no separately deployed tutor service. | Each model-generating surface builds a separate context and prompt. The teacher route never calls the provider. |
| Provider configuration | The provider factory reads the shared `FEEDBACK_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_API_URL`, timeout and reasoning-effort settings. Responses requests use `store: false`. | The homepage and Test Center use `ask-miko-provider-request.v1` with course profile metadata; Learning Station uses `ask-miko-learning-station-provider-request.v1` without a TOEFL course profile. Prompt versions and answer policies differ. |
| Generation and UI | Public teaser, Test Center learner review and Learning Station use the shared generation queue and native ordered dialogue. Learning Station and Test Center learner threads now use the same `AskMikoPanel`, chat timeline and composer. | Homepage keeps its separate Indonesian teaser UI and cookie/retention behavior. Test Center speaks Indonesian and is tied to a submitted assessment question. Learning Station is English-only and grounded in the current lesson stage, with an additional answer-release gate and fail-closed pre-Reveal provider context. |
| Authorization | Server boundaries validate caller and scope; all route responses are private/no-store. | Homepage uses a hashed HTTP-only cookie and public rate limiting. Test Center learner access is tied to the signed-in learner's completed attempt. Teacher collaboration requires teacher/admin authorization and assignment ownership. Learning Station requires learner role, current assignment and, for Practice, owned run/question checks plus the existing per-learner rate limit. |
| Conversation visibility and retention | Messages preserve ordered conversation history for continuity; provider output is validated before it is rendered. | Homepage transcripts expire after one year. Test Center threads are attached to assessment evidence and visible to the assigned teacher. Learning Station threads are learner-only, append-only and have no automatic expiry. |
| Versioning and response contract | Generated replies use the shared `ask-miko-provider-reply.v1`; async jobs persist a pending learner turn and provide a retry path. | Homepage request/view use their teaser contracts. Learning Station request, read, conversation, message and prompt contracts are versioned. The existing Test Center learner HTTP request schema itself has no request `contractVersion`, even though the provider and stored message are versioned. The teacher route is human-message DTOs rather than a model request. Error envelopes and status details remain route-specific. |

### HTTP shapes and error differences

| Path | Successful response shape | Relevant failure behavior |
| --- | --- | --- |
| `/api/ask-miko/teaser` | `GET` and `POST` return `{ teaser }`; async `POST` returns `202` and a polling view. | Public rate limit is `429`; expired session and exchange limit are `409`. Synchronous provider failure is `503` with `provider_unavailable`; after an accepted async request, exhausted background retries leave the saved message pending and GET exposes its retry ID. |
| `/api/test-center/ask-miko` | `GET` and `POST` return `{ conversation }`; async `POST` returns `202`. | Missing/ineligible question returns `404`; a pending unanswered turn blocks a new turn with `409 retry_required`. Synchronous provider failure is `503`; after an accepted async request, exhausted background retries leave the saved message pending and GET exposes its retry ID. |
| `/api/test-center/teaching/ask-miko` | Topic `GET` returns the topic list; thread `GET` and human `POST` return `{ conversation }`. | A non-staff caller receives `404` after authentication; inaccessible questions return `404`; service errors return `503 conversation_unavailable`. |
| `/api/learning-station/ask-miko` | Versioned read `GET` returns `{ conversation }`; versioned model `POST` returns `{ conversation }` or async `202`. The deterministic report retains its own response. | Role/assignment/scope failures are denied; stale question scope is `404`; rate limit is `429`. Synchronous provider failure is `503` with the saved pending conversation; after an accepted async request, exhausted background retries leave the saved message pending and GET exposes its retry ID. |

The JSON reply contract shared by model routes is validated before render and
storage. OpenAI Responses uses `store: false`; server logs omit message text,
prompt, learner content, credentials and raw provider output. Learning Station
keeps complete visible history in PostgreSQL and only compacts provider input
when required by the shared 80,000-byte limit. The homepage history compaction
gap listed below is a known difference.

## Deployment and evidence limits

The four source routes declare dynamic Node.js execution and live inside the
single reHEARse Next app image described by `compose.production.yaml`. Test
Center domain adapters are under `apps/protefl-center/` but execute through
the same app; this is a code/package boundary, not a separate deployment.
Homepage archive pages are server-rendered admin views. This LFL-216 candidate
was checked locally against a separate synthetic database and a controlled
fake provider. No production provider request, production route request,
production migration, deploy or classroom test was made. The production
runtime's current SHA/configuration was not inspected in this LFL-216 work, so
this report does not claim which revision is live.

The earlier LFL-215 audit also recorded inherited issues outside the LFL-216
scope: the shared provider timeout ends before response-body consumption; the
homepage can exceed the provider input limit after enough long history; the
public teaser checks its body size after reading the body; and public
idempotency does not yet identify an uncertain client send. These surfaces
were not changed here. The new Learning Station path uses the shared provider's
80,000-byte bound and bounded provider-only history compaction.
