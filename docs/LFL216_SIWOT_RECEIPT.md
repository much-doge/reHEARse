# LFL-216 · Siwot review receipt

Owner: Windi. Coordinator/implementer: Codex Default. Official independent
reviewer: Codex Alt through the verified Alt-profile thread
`01a2d38b-dcac-75a0-b7ae-15cbeab88d85`. Criteria revision 1 is identified by
`e47232bb55c8d3135c1e37e53128f4ac8fa53bf6`. Code-bearing source commit is
`d401d53f7997533871951ffe55e9d1d9f336634b`. The exact official round 1 SHA
will be captured from the pushed branch when that review starts; no official
review SHA has been recorded yet.

**Official cross-account status: 0/6 reviews completed.** The old three reports
remain preliminary same-account evidence. They do not count as Codex Alt
reviews, and no acknowledgement from the real Alt thread has been observed.

## Routing correction

On 2027-01-02, Siwot's profile-specific discovery was checked again. Thread
`01a2d40f-03c5-7a62-b087-81699447c6b4`, previously labelled Alt in this
receipt, appears under the **default** profile. The actual Alt profile contains
thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85`, whose workspace is
`/home/miko/Documents/playground/reHEARse` and whose start time is
`2027-01-01T23:18:08Z` (2027-01-02 06:18 WIB). The Alt thread was verified in
Alt discovery; the clean review worktree shares the repository's
Git common directory, and a cooperative Siwot binding was created for the
critic role.

The review inbox is not yet acknowledged. The criteria-only mailbox message is
stored in the private Siwot run, but the trigger does not deliver reviewer
messages until an implement-review `ready` event opens review. Automatic
approval rejected sending that event before criteria acknowledgement because
it would start review first. No review event was sent, no reviewer turn was
queued, and no official Alt acknowledgement or review occurred. Do not count
any of the three earlier same-account reports as cross-account work.

## Official cross-account rounds

| Round | Reviewer | Reviewed SHA | Prior findings/regressions considered | Evidence and changed workflow reviewed | Findings/disposition | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started; record the pushed SHA at review start | Preliminary reviews 1–3 remain context only | Not started | Not started | Not started |
| 2 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started | Round 1 and any fixes | Not started | Not started | Not started |
| 3 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started | Rounds 1–2 and any fixes | Not started | Not started | Not started |
| 4 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started | Rounds 1–3 and any fixes | Not started | Not started | Not started |
| 5 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started | Rounds 1–4 and any fixes | Not started | Not started | Not started |
| 6 | Codex Alt, verified thread `01a2d38b-dcac-75a0-b7ae-15cbeab88d85` | Not started | Rounds 1–5 and any fixes | Not started | Not started | Not started |

## Preliminary same-account review record (not counted)

| Preliminary review | Reviewer/profile | Reviewed SHA | Evidence and disposition | Status |
| --- | --- | --- | --- | --- |
| 1 | Default-profile thread `01a2d40f-03c5-7a62-b087-81699447c6b4` | `f16d72b29f411ad85612f82fc1c113fe4d011b75` | Five findings and their fixes are retained below. | Preliminary; not Alt |
| 2 | Default-profile thread `01a2d40f-03c5-7a62-b087-81699447c6b4` | `7a1aeae3373f8f7d159763b1eb5f29b5cb5152b9` | Four findings and the `ee5e0f9` remediation are retained below. | Preliminary; not Alt |
| 3 | Default-profile thread `01a2d40f-03c5-7a62-b087-81699447c6b4` | Not recorded in the existing receipt; do not infer | Two P2 findings on pre-Reveal context and curly-apostrophe request detection were fixed at `d401d53`. | Preliminary; not Alt |

Criteria revision 1 remains unchanged. Six reviews do not waive unmet criteria
or owner/classroom gates.

## Preliminary review 1 full findings (Default profile)

The Default-profile reviewer, then misidentified as Codex Alt, reviewed the exact pushed SHA above and returned an overall rejected
verdict. The complete report is recorded here so each later round can check the
same findings and regressions:

1. **P1 · Answer release before Reveal.**
   `ask-miko-context.ts` treated any non-null outcome as eligible to send the
   keyed answer. An incorrect or uncertain response could therefore disclose
   the solution before the separate Reveal action, conflicting with
   `docs/LFL205_STUDIO.md` and the Learning Station answer gate. The existing
   test asserted this behavior.
2. **P2 · Narrow direct-answer detection.**
   The phrase detector missed ordinary direct requests such as “Show me the
   complete subject” and “What should I select?” despite a revealed eligible
   Practice question.
3. **P2 · AC6 store evidence.**
   Route/worker tests mock the store; they did not establish DB persistence,
   retry/idempotency, wrong-scope isolation, or concurrent send/read behavior.
4. **P2 · Incorrect full-suite count.**
   The criteria log claimed 835 tests/177 passed files, while the isolated
   exact-commit run found 511 passed tests/107 files, plus 4 skipped tests in
   3 files. The target then contained 110 tracked test files. An untracked
   `.worktrees/` directory may explain the earlier excess, but the preliminary
   reviewer did not verify that cause.
5. **P2 · Public response shape.**
   Synchronous success added an undeclared `learnerMessageId` property to the
   versioned conversation response.

The preliminary review's criterion verdicts were: AC1 partial (no direct
store/reload test), AC2
pass, AC3 partial (broader leakage integration evidence absent), AC4 unmet,
AC5 partial (real provider open), AC6 unmet verification gate, AC7 partial
(no actual Test Center browser comparison), AC8 partial (stale-assignment and
broader cross-run verification open), AC9 partial (undeclared response field),
and AC10 partial (suite count, browser comparison, provider, review and owner
gates open). No files were changed during review.

Default's first remediation candidate adds an isolated PostgreSQL store test
suite for persistence/reload, same-turn retry after provider failure, blocking
a new turn while one is pending, concurrent read/send ordering, cross-learner
scope, and revoked assignment denial. It also gates answer context on the
existing reveal event, expands direct-answer request coverage, removes the
undeclared field, and corrects the test evidence. Preliminary review 2
reported on these changes, but it was not an independent Alt review.

## Handoff authorization history

The initial Codex app handoff was rejected before Windi directly authorized the
scoped private LFL-216 diff and relevant evidence for six reviews through
Siwot. That authorization remains in force. The profile audit above then showed
that the thread used for the first three preliminary reports belongs to
Default, so those reports cannot satisfy the independent Alt gate. This route
correction does not change criteria revision 1 or authorize production
deployment.

## Preliminary review 2 full findings (Default profile)

The Default-profile reviewer, then misidentified as Codex Alt, reviewed exact pushed SHA
`7a1aeae3373f8f7d159763b1eb5f29b5cb5152b9` against criteria revision 1 and
returned an overall rejected verdict. The isolated archive passed ESLint,
TypeScript, `next build --webpack`, naming inventory regeneration and byte
comparison, and `git diff --check`. Vitest reported 513 passed tests in 107
files and 8 skipped tests in 4 files. `STATION_TEST_DATABASE_URL` was unset;
Docker access was denied and Podman could not initialize. The PostgreSQL store
suite skipped, migration 073 was not applied, and the Default-profile reviewer did not run provider,
production or authenticated browser requests.

The preliminary review's criterion verdicts were: AC1 partial (the PostgreSQL
reload suite skipped),
AC2 pass, AC3 partial (Practice store and assignment tests skipped), AC4 partial
(answer-classification and output-gate gaps), AC5 pass for implementation with
real-provider use open, AC6 partial (database suite skipped and used a
hand-built schema rather than migration 073), AC7 unmet (required authenticated
Station/Test Center comparison open), AC8 partial (database assignment checks
skipped), AC9 partial (contradictory naming guidance), and AC10 partial (database
and browser evidence, real-provider use, later reviews, and owner/classroom
acceptance remain open).

1. **P2 · Contradictory Reveal guidance.** The implementation now gates
   `answerRelease` on `question.revealed`, but the Ask Miko naming dictionary
   still says a saved response *or* Reveal permits release. Correct that stale
   sentence so all documentation requires the explicit Reveal event.
2. **P2 · Negated answer request.** A request such as “Don’t tell me the
   answer; explain how I can find it” matches the positive answer pattern.
   The provider can therefore receive the answer key after Reveal despite the
   learner declining that support level. Add negative-request coverage and
   preserve clue-level intent.
3. **P2 · Output policy relies partly on prompt adherence.** Before Reveal the
   server rejects the exact normalized keyed phrase, but a paraphrased answer
   can pass that check. Add a regression case and strengthen the server-side
   response gate; invalid output must not be persisted or shown.
4. **P2 · Migration-level store evidence and AC7.** The PostgreSQL tests create
   simplified tables instead of applying migration 073, so they do not verify
   its checks or append-only triggers. Exercise the store against the actual
   migration. The authenticated Test Center comparison required by AC7 also
   remains open and must be completed before AC7 can pass.

Round 1 finding 1 is fixed in code; the remaining dictionary sentence was
corrected in the round 2 remediation. Finding 2 now detects negated requests
and preserves a requested clue, with direct and negated examples in the
context tests. Finding 3's server output gate now rejects the normalized answer
and replies containing all substantive answer words, including a
non-contiguous paraphrase regression; the invalid response is not persisted.
Finding 4's store suite now creates migration prerequisites and applies the
actual `migrations/073_learning_station_ask_miko.sql`, then checks its stage
scope constraint, generation ownership column, and append-only triggers. The
tracked suite command excludes unrelated `.worktrees/` content, and the
isolated full-suite count is current. The authenticated Station/Test Center
comparison is now complete at desktop and narrow widths. The output gate is
lexical: it catches the normalized answer and tested non-contiguous
restatement, but cannot establish coverage of every semantic paraphrase.
Pre-Reveal provider context omits both sentence and keyed answer, which limits
what the provider can disclose. AC4 remains partial until the verified Codex Alt reviewer assesses the guard
against the full no-disclosure criterion in an official round.

## Default round 2 remediation and verification

Source commit `ee5e0f93c51c9187871d62e14b68ac866e1812ac` is pushed to
`codex/lfl216-ask-miko-station`; `git ls-remote` returned the same SHA. The
complete source diff includes the answer request/output gate fixes, actual
migration-backed store tests, and a shared `AskMikoPanel` used by Learning
Station and Test Center review. Role-specific context notices and visibility
remain distinct. The naming dictionary now says explicit Reveal is required;
the generated inventory contains 47,061 identifier entries.

Verification was run on the committed source tree: full Vitest with the
isolated PostgreSQL test database, **521 passed tests in 110 files and 3
skipped tests in 2 files**; ESLint; TypeScript `--noEmit`; Next 16 webpack
production build; naming inventory regeneration; and `git diff --check` all
passed. The three skips are the existing Ask Miko worker and Test Center
package-revision integration tests. Migration 073 was applied by the LFL-216
store suite.

The authenticated synthetic browser comparison inspected the real Learning
Station route and the completed Test Center learner review at 1280×720 and
390×844. Both use the shared panel, timeline and composer. At both sizes, the
heading, author labels, pending/retry treatment and input behavior align, and
the page had no horizontal overflow. In Learning Station, the local stub
returned a lesson-grounded free-form reply, retained the learner turn after a
provider failure, succeeded on Retry, answered a follow-up in context, and
restored all four saved messages in order after reload. This was a synthetic
local provider only. Real-provider use, production verification, deployment,
and owner/classroom acceptance remain open. The official Alt round 1 must
review the entire workflow and all preliminary findings at the exact pushed SHA.

## Preliminary review 3 findings (Default profile; not counted)

The third report was also routed to the Default-profile thread identified above.
Its exact reviewed SHA was not preserved in the existing receipt, so this record
does not claim one. The report raised two P2 findings: before Reveal, the
provider still received the learner's current message and full conversation
history, allowing a learner to include hidden practice content in a request;
and curly apostrophes were not normalized for a negative answer request such
as “Don’t tell me the answer.” These are useful preliminary findings, not an
independent Alt verdict.

## Default remediation at `d401d53`

Commit `d401d53f7997533871951ffe55e9d1d9f336634b` is pushed and its branch SHA
was verified. Before Reveal, the server now withholds the exact practice
sentence, selected words, feedback, learner's current text and conversation
history from the provider; it supplies only safe lesson context, server-saved
response state and a generic clue instruction. After explicit Reveal, eligible
practice evidence may be used. Curly apostrophes are normalized for answer
request detection. Prompt provenance is `ask-miko-learning-station.2027-01-03.v2`;
Migration `074` retains historical v1 and current v2 contracts.

Verification on `d401d53`: full tracked Vitest with disposable PostgreSQL,
**522 passed and 3 skipped** (110 passing files, 2 skipped files); ESLint,
TypeScript, Next webpack build from a clean temporary copy, and `git diff --check` passed. The focused store suite passed 7 tests after applying
migrations 073 and 074. The generated naming inventory has 47,146 entries.

An authenticated synthetic learner exercised Practice on the real Learning
Station route using a local fake provider. Before Reveal, two provider calls
saw saved `incorrect` state but no exact sentence, keyed answer, item prompt,
saved feedback or learner answer-release context; the first fake request
returned 503 and retry succeeded. After Reveal and an explicit answer request,
the provider received released context. Reload restored four ordered turns.
Desktop and narrow viewports had no horizontal overflow. This does not verify
a real provider, production, or classroom. The shared-panel comparison with
Test Center was performed on the prior UI revision; `d401d53` changed provider
context and prompt handling, not UI components.

These checks are Default implementation evidence. No official Alt review has
started, and the official count remains **0/6**. Code behavior is unchanged from
`d401d53f7997533871951ffe55e9d1d9f336634b`; the exact current branch SHA will
be recorded in the official review handoff. Owner/classroom acceptance and
production deployment remain open; no production request or deployment was
made.
