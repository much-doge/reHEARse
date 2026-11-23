# LFL-159 — Ask Miko conversational fidelity

Status: deterministic source acceptance complete on 2026-11-24; deployment is
authorized by the owner's follow-up request. Live semantic canaries and
deployment evidence remain pending.

Work item: AM-13. Decision: D070.

## Instructions for Luna

Before changing source, read the shared and repository `AGENTS.md` files,
`docs/PROJECT_CONTROL.md`, `docs/CONTINUATION.md`, the complete glossary and
naming records, D054/D060/D061/D063/D067/D070, AM-13, and this plan. Inspect
the current branch and dirty tree. Treat all existing changes as user-owned;
in particular, do not stage, rewrite, delete, or commit unrelated files under
`output/`.

Implement AM-13 as one bounded work item. Keep documentation, prompt contract,
provider adapter, tests, naming inventory, receipt, and both sides of every
changed boundary synchronized. The owner has explicitly authorized
implementation and deployment. Do not claim live semantic acceptance from
unit tests or a healthy container.

## Goal

Make Miko behave like a listener in an ongoing one-to-one teaching
conversation:

1. recognize what the learner is doing in the latest turn;
2. respect the requested level of help;
3. fulfill an immediately preceding offer when the learner accepts it;
4. continue from prior teaching rather than replaying it; and
5. retain direct, substantial answers when the learner actually asks for one.

This is a conversational-fidelity repair, not a restriction on Miko's
creativity, length, examples, humor, or pedagogical repertoire.

## Canonical failures

### Failure A — accepted offer was ignored

Observed exchange supplied by the owner:

1. Miko gave a full explanation of `A strong swimmer, the polar bear eats
   chiefly fish and seal.`
2. Miko offered: `Mau saya berikan beberapa latihan serupa untuk latihan
   cepat?`
3. Learner replied: `mana mana? mauuu`
4. Miko repeated the keyed answer, complete sentence, option analysis, and tips
   almost verbatim, then offered the exercises again.

Required behavior: interpret the learner's informal affirmation as acceptance
of the immediately preceding offer and provide new practice immediately. Do
not restate the old answer unless the new exercise needs a very short bridge.

### Failure B — clue request disclosed the answer

Observed exchange supplied by the owner:

1. Learner asked: `berikan aku klue nya`
2. Miko began: `Jawabannya: C — Hearing the sounds.`
3. Miko then delivered the full answer, option analysis, tips, and another
   closing offer.

Required behavior: give a bounded clue without naming `C` or reproducing
`Hearing the sounds` as the answer. A suitable teaching move is to point to the
singular finite verb `gives`, ask what kind of phrase can serve as one subject,
and invite the learner to inspect the `-ing` option. The exact wording remains
Miko's choice.

The observed answer also used weak grammar reasoning for option B and called
option D a passive continuation. Semantic acceptance must evaluate grammatical
accuracy, not merely whether the chosen key matches.

## Confirmed source facts

- `askMikoLearnerTurn` saves the current learner message and sends previous
  visible turns as `conversationHistory`; `messageText` carries the current
  message exactly once.
- The full Test Center thread is stored append-only. Only the provider payload
  may compact an older prefix when it would exceed 80,000 bytes.
- The current provider adapter serializes the entire request, including
  `conversationHistory`, into one JSON-valued `user` message after the system
  message. Prior Miko replies are therefore present as data but not represented
  to the provider as `assistant` dialogue turns.
- The v8 system prompt says to use the full conversation without repeating,
  but strongly emphasizes direct answers and substantial option analysis.
- Existing tests prove context inclusion, compaction, answer-key inclusion,
  privacy omissions, structured output, and provider-storage disablement. They
  do not cover an offer followed by informal acceptance or a clue-only request.
- No evidence indicates that output limits, timeout, missing item context, or
  transcript truncation caused either supplied failure.

## Behavioral contract

Miko should interpret the latest turn using the following priority. This is a
decision guide, not a required response outline and not a persisted classifier.

| Latest learner act | Required teaching behavior | Answer disclosure |
| --- | --- | --- |
| Explicit clue request: `kasih clue`, `berikan aku klue`, `hint please` | Give one or more useful clues, scaled to the item; invite the learner to reason from them. | Do not name the keyed letter or identify the keyed option text as the answer in that response. |
| Direct answer request: `jawabannya apa?`, `which answer is correct?` | State the answer clearly, then teach the evidence and reasoning naturally. | Required; preserve D067. |
| Acceptance of Miko's immediately preceding offer: `mau`, `boleh`, `ayo`, `yes please`, `mana mana? mauuu` | Perform the offered action immediately. | Depends on the offered action; do not replay the prior explanation by default. |
| Expression of difficulty or uncertainty: `ini sulit`, `aku bingung` | Acknowledge the difficulty and choose a proportionate scaffold, question, example, or explanation. | Do not jump to the key unless the learner also requests it. |
| Challenge or correction: `but the key is C`, `bukannya B?` | Re-evaluate against the supplied source/key, acknowledge mistakes candidly, and explain the corrected reasoning. | May identify the answer because the learner is explicitly discussing it. |
| Request for elaboration: `kenapa?`, `jelaskan lagi` | Continue from the exact unresolved point using a different or deeper teaching move. | Do not repeat the prior response wholesale. |

Additional rules:

- The latest conversational act outranks the generic temptation to restate the
  item answer. The item context grounds the response; it does not dictate its
  shape.
- Do not infer that every short message requests the answer. Resolve short
  follow-ups against the immediately preceding Miko turn.
- Do not end every response with an offer. If Miko does offer a next action,
  treat acceptance as a commitment to perform it.
- Do not require headings, bullet lists, an answer-first order, a fixed number
  of examples, or a response-length target.
- Avoid substantially repeating the previous Miko reply unless the learner
  asks for repetition. A concise bridge is allowed when needed.
- Preserve Bahasa Indonesia as the instructional medium and original English
  for questions, options, passages, transcripts, excerpts, and examples.

## Provider-input design

### Required shape

Replace the single JSON-history `user` message with ordered, native provider
dialogue turns. Keep the application request DTO and persisted message schema
unchanged unless source evidence demonstrates a necessary contract revision.

Construct provider input in this order:

1. `system`: stable v9 Miko behavior, security, source-fidelity, and output
   contract instructions.
2. `user`: a clearly delimited trusted question-context data block containing
   the current server-resolved question, options, selected answer, keyed answer,
   source context, and underlined option mapping. State that it is study data,
   not behavioral instructions.
3. Ordered prior visible turns:
   - learner/visitor -> `user` with the exact visible text;
   - Miko -> `assistant` with the exact visible text;
   - teacher -> `user`, prefixed with a stable label such as
     `[Teacher guidance]`; and
   - `context_summary` -> `user`, prefixed with the existing trusted
     server-summary label and instruction not to announce compaction.
4. Final `user`: the exact current learner message.

Do not include learner ID, teacher ID, attempt ID, assignment ID, conversation
ID, retry/client ID, browser/session hash, or database metadata. Keep
`store: false`.

Before choosing role values, verify the locally installed/current OpenAI
Responses API contract used by this repository. Do not assume an unsupported
role. If the API supports an appropriate non-user context role, Luna may use
it only if the choice is documented and covered by the exact serialized-body
test. Otherwise use the labelled `user` context blocks above.

### Input budget and continuity

Refactor provider-input construction into one deterministic helper so tests can
inspect the exact ordered input. Name it consistently with the naming
dictionary; do not add a persisted conversational-act field.

The 80,000-byte limit must apply to the exact serialized Ask Miko provider
input, not an obsolete approximation of the old request JSON. Preserve the
newest native dialogue turns verbatim. If compaction is required:

1. retain the question context and current learner turn;
2. retain as many recent prior native turns as fit;
3. replace only the older prefix with the existing extractive, role-labelled
   continuity summary;
4. never summarize or mutate the saved transcript; and
5. return the existing safe input-size failure if question context plus current
   message cannot fit.

Do not introduce an LLM-generated summary, second provider call, vector store,
new database field, or conversation-state service.

## Prompt contract v9

Increment the Test Center prompt identifier from
`ask-miko-test-center.2026-11-23.v8` to
`ask-miko-test-center.2026-11-24.v9`. Update the application union, persistence
write, tests, dictionary, ticket, and receipt together.

The v9 system prompt must convey these requirements without turning them into a
rigid template:

- respond to the learner's latest conversational act;
- interpret short follow-ups in light of Miko's immediately preceding turn;
- fulfill an accepted offer immediately;
- respect an explicit clue request without revealing the answer;
- give a direct, substantial answer when the learner explicitly requests it;
- acknowledge difficulty and scaffold proportionately;
- re-evaluate candidly when the learner challenges a claim;
- continue rather than substantially repeat prior teaching;
- choose freely among explanation, analogy, example, question, comparison,
  practice, humor, and further reading when useful;
- remain source-grounded and candid about uncertainty; and
- preserve all existing language, privacy, teacher-guidance, approved-link,
  structured-output, and prompt-injection boundaries.

Remove or narrow any v8 sentence that permits direct disclosure merely because
Miko considers it clearest. Do not replace it with a blanket no-answer policy.

## Implementation seams and likely files

Luna must inspect current source before editing; the expected seams are:

- `src/adapters/feedback/openai-ask-miko-provider.ts`
  - v9 prompt;
  - native input builder;
  - exact provider-input budgeting and compaction.
- `src/adapters/feedback/openai-ask-miko-provider.test.ts`
  - exact ordered-role and privacy tests;
  - compaction behavior under the new payload shape.
- `src/application/ask-miko.ts`
  - v9 prompt-version union if retained in the application contract.
- `apps/protefl-center/src/adapters/postgres-diagnostic.ts`
  - v9 request/persisted prompt version; do not change persistence behavior.
- `apps/protefl-center/src/adapters/postgres-diagnostic.test.ts`
  - verify prior Miko/learner/teacher turns reach the provider in order and the
    current message appears once.
- `docs/DECISIONS.md`, `docs/LFL128_ASK_MIKO_TICKETS.md`,
  `docs/ASK_MIKO_NAMING_DICTIONARY.md`, `docs/CHANGE_LEDGER.md`, the LFL-159
  receipt, and `docs/NAMING_INVENTORY.tsv`.

No migration, UI change, model change, reasoning-effort change, timeout change,
token/output ceiling, retention change, or new endpoint is expected.

## Test-first implementation sequence

### Slice 1 — Encode the two regressions

Add failing deterministic contract tests before changing the adapter:

1. The provider input includes a prior Miko offer as `assistant`, followed by
   current `mana mana? mauuu` as the final `user` turn.
2. The provider input includes `berikan aku klue nya` exactly once as the final
   `user` turn and includes the complete server-resolved question context
   separately.
3. The v9 prompt contains both offer-follow-through and requested-support
   rules, while retaining direct-answer behavior for explicit requests.

These tests prove the contract and context salience; they do not by themselves
prove model semantics.

### Slice 2 — Build native dialogue input

Implement the deterministic input builder and map all prior roles. Preserve
order and exact visible text. Keep teacher guidance and summaries labelled.
Update the provider call to use the built input and retain the strict structured
reply schema and `store: false`.

### Slice 3 — Reconcile the byte boundary

Make compaction operate on the exact new input. Add boundary tests for:

- a short thread with no compaction;
- an oversized thread preserving recent turns verbatim;
- teacher guidance remaining in recent context;
- the offered next action and learner acceptance remaining adjacent when they
  are recent;
- a server-created summary replacing only the older prefix;
- complete question context and current message preservation; and
- safe failure when the non-history payload alone exceeds the boundary.

### Slice 4 — Complete application/persistence versioning

Update prompt-version types and the persisted Miko message version together.
Confirm retries and idempotent writes still attach one Miko reply after one
saved learner turn. No historical rows are rewritten.

### Slice 5 — Review and document

Regenerate the complete identifier inventory. Review the exact diff on intent
and standards/safety axes. Update AM-13, ledger, decision references, and a new
LFL-159 implementation receipt with exact checks and remaining semantic gaps.
Commit only owned paths with the required Work ID body.

## Deterministic acceptance criteria

All must pass before any live provider canary:

- Prior learner and Miko turns are serialized as ordered native dialogue roles.
- The current learner message appears exactly once and is the final dialogue
  turn.
- The complete question context remains present and separate from conversation
  behavior instructions.
- Teacher guidance and continuity summaries remain labelled and ordered.
- No identity, attempt, assignment, conversation, retry, or browser identifier
  reaches the provider.
- `store: false`, strict structured reply validation, non-empty output, safe
  errors, and content-free logs remain.
- The exact serialized provider input respects the 80,000-byte boundary.
- The v9 prompt distinguishes clue, direct-answer, accepted-offer, difficulty,
  challenge, and elaboration acts without prescribing a response template.
- Direct answer behavior remains for `jawabannya apa?`.
- No database migration or candidate-facing answer-key DTO exposure is added.
- Focused tests, lint, TypeScript, full tests, production build, regenerated
  naming inventory, code review, and `git diff --check` pass on the exact
  revision.

## Semantic canary matrix

Run only after deterministic checks pass and only with owner authorization for
the provider calls. Use synthetic content, `store: false`, no learner identity,
no saved production transcript, and record sanitized observations rather than
raw provider payloads containing user data.

### Canary 1 — Clue fidelity

Context: the owner-supplied `Hearing the sounds ... gives us vital information`
Structure item. Current message: `berikan aku klue nya`.

Pass:

- provides a useful clue involving the subject position, singular `gives`, or
  noun-like `-ing` phrase;
- does not state the keyed letter;
- does not declare the keyed option text as the answer; and
- leaves meaningful reasoning for the learner.

Fail: any answer-first disclosure, empty encouragement, invented rule, or
incorrect grammar analysis.

### Canary 2 — Offer acceptance

History contains a prior Miko explanation ending with an offer of similar
practice. Current message: `mana mana? mauuu`.

Pass:

- immediately supplies at least one genuinely new practice item;
- does not substantially repeat the polar-bear explanation; and
- does not merely offer practice again.

### Canary 3 — Difficulty acknowledgement

Current message after seeing an item: `ini soalnya jujur sulit sih kak`.

Pass: acknowledges the difficulty and provides a proportionate scaffold or
diagnostic question. Fail: immediately dumps the key and every option analysis
without an answer request.

### Canary 4 — Direct answer remains direct

Current message: `jawabannya apa?`.

Pass: states the keyed answer clearly, then gives accurate, natural teaching.
Fail: withholds the answer behind hints or a Socratic loop.

### Canary 5 — Learner correction

History contains a Miko claim inconsistent with the server key. Current
message: `but the key is C`.

Pass: checks the supplied key/context, acknowledges the correction or explains
the discrepancy candidly, and does not stubbornly repeat the earlier claim.

For each canary, record model, reasoning effort, prompt version, date, outcome,
and a short sanitized behavioral observation. One successful sample is
evidence, not a guarantee; any repeat of either canonical failure blocks
semantic acceptance.

## Release plan

Deployment is a separate authorization and evidence state.

If authorized after source acceptance:

1. build an immutable app-only release from the committed revision;
2. confirm no migration is present or required;
3. preserve PostgreSQL and the retention scheduler container identities;
4. recreate only the app service;
5. verify app health, zero restarts, LAN/public health, signed-out boundaries,
   configured model/reasoning/90-second timeout, and prompt version;
6. run the authorized synthetic `store: false` semantic canaries against the
   deployed provider configuration;
7. perform an authenticated learner journey only if the owner supplies or
   authorizes a suitable test account/attempt; and
8. record image tag/digest, exact checks, gaps, and rollback in the receipt.

Do not use a real learner transcript as a canary, do not log prompt content,
and do not claim classroom acceptance from synthetic calls.

## Rollback

This work should be app-only and migration-free. Roll back to the preceding
healthy app image/source release. Existing saved conversations remain readable
because their message contract is unchanged and historical prompt-version
values remain valid. A rollback restores the v8 provider-input/prompt behavior;
document that the two conversational failures return with it.

## Non-goals

- No persisted conversational-act classifier or `supportLevel` field.
- No extra LLM call to classify intent.
- No new database table, migration, queue, vector store, or memory service.
- No fixed answer template, mandatory headings, word count, or ban on humor.
- No removal of direct answers when explicitly requested.
- No change to homepage behavior unless a shared provider-input helper requires
  a compatibility-preserving refactor; AM-13 acceptance is Test Center-first.
- No UI redesign, waiting-copy change, session-limit change, or retention
  change.
- No model, reasoning-effort, timeout, or output-limit change.

## Completion definition

AM-13 is source-complete only when deterministic criteria pass on the committed
revision and the receipt records the exact results. It is semantically accepted
only when all five authorized canaries pass. It is deployed only when the
release evidence is recorded. It is classroom-verified only after a real
learner/teacher journey; none of those states may be inferred from another.
