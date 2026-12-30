# LFL-205 · Learning Studio contract

This supersedes the three-item and last-response assumptions in
[LFL205_LEARNING_STATION](LFL205_LEARNING_STATION.md). Owner authorized release after acceptance with [teacher assignment](LFL205_ACCESS.md) required. Keep Test Center evidence separate.

## Authoring and interaction rules

1. One target per station. Show family, action title and a short inviting goal
   using inclusive “we” and “let’s”. Use familiar English and explain jargon.
2. Introduce meaning, function, purpose, position and what happens if the
   element is missing. Contrast a fragment with an ordinary statement.
   Avoid universal claims about commands, questions or unusual word order.
3. One manageable task per screen. Combine art, spoken option, annotated
   sentence and explanation. Let the learner contrast, replay or skip motion.
   Mark the whole verb group, head and subject in sequence, with labels,
   reduced-motion equivalents and keyboard-accessible vocabulary links.
4. Explore → Guided practice → Sentence practice. Alternate worked examples
   and supported trials. Only independent practice provides diagnostic anchors.
   Keep interchangeable blocks, lateral links and layout controls optional.
   Teacher projection reveals explicitly and never opens private runs.
5. Show current position, completed actions and encouraging milestones.
   Never expose aggregate correctness, grades, percentages, ranks or inferred
   mastery. Persist progress and resume after interruption. Let us pause,
   revisit prior work or open a real next material without phantom links.
6. Every unit authors as many anchors as the error contrasts require. For
   each record target, exact spans, plausible alternatives, cue, next step and
   limitation. Never infer intent or proficiency from a single wrong selection.
7. On completing anchors show ten generated items below, one expanded at a
   time. Acknowledged uncertainty counts as participation. A clue alone does
   not. Preserve first attempts, revisions, help, uncertainty and reveal as
   distinct evidence. Offer another ten only after the current set closes.
   No lifetime batch cap. Collapse prior sets without overwriting them.
8. Generate against observed patterns across the run. Specify goal, evidence,
   scaffold, vocabulary, contrast, exclusions and validated solution in the
   generation contract. Prefer unseen sentences. Reject unsafe output,
   preserve progress and use bounded local alternatives on failure.
9. Ask Miko belongs below learning content. Use only relevant authorized
   context. Never expose a solution before reveal. Version qualitative reports,
   ground them in observable selections and suggest a specific next action.
   Keep provider inputs minimal. Never log questions, replies or secrets.

## 01.01 coverage

Ordinary declarative clauses with a noun phrase subject. No coordinated
subjects, dummy subjects or agreement tests. Use the whole span, including
identifying dependents. Six anchors are a design choice for this unit only.

| Contrast | Observable selection | Next exercise |
| --- | --- | --- |
| Dog with two adjectives | head only or omitted article | expand a short noun group |
| Neighbors on the corner | ends before on | compare with and without a modifier |
| After lunch | includes introductory time | vary the opening phrase |
| Girl with two dogs | embedded noun only | contrast head and nearby noun |
| Cook slices fruit | object or action included | distinguish who acts from what is affected |
| Child is reading | auxiliary or lexical verb included | locate the verb group boundary |

Rationale: [Cambridge on subjects](https://dictionary.cambridge.org/us/grammar/british-grammar/subjects)
describes dependent words before and after a noun. [Lee and Huang](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/visual-input-enhancement-and-grammar-learning-a-metaanalytic-review/B9D0C50B09928C20C94548B37B29A042)
support caution about relying on highlighting alone. [IES practice guide](https://ies.ed.gov/ncee/wwc/PracticeGuide/1)
supports alternating worked examples with independent attempts. These sources
do not prescribe this anchor count or batch size.

## Integration

Alt owns studio-lesson.tsx, scoped styles and tests. Default owns integration,
the authenticated dashboard page, learner-only API, domain, PostgreSQL,
practice UI, provider and reports. Review submitted SHA independently.
Check all roles, unauthorized and cross-account access, replay and conflict,
old snapshots, reload, duplicate advances, provider failures, mobile,
keyboard and reduced motion. Keep release and owner acceptance separate.

## Core checkpoint

Six v3 snapshots, projected batches and event history use migration 069.
A selection can be revised before closure. Explicit uncertainty, reveal or a
correct submission closes an item. An incorrect attempt remains revisable.
Only a fully closed set permits an advance. Generation happens outside the
transaction, then checks the event cursor under the run lock before appending
ten snapshots atomically. Old v2 rows keep their stored content and keys.

The generator offers the model bounded choices among valid sentences for
each observed pattern. It cannot set the answer key. A local plan handles
timeouts or invalid responses. The finite lexicon may reuse older examples.
The report and hint adapter selects reviewed wording instead of relaying raw
model output. Migration 070 adds immutable report snapshots and a per-account
help throttle. Keep report evidence in Learning Station only.

Core checks passed locally with mocked provider, ten scoped tests, TypeScript,
scoped lint and disposable role/API checks including concurrent generation
and retry. Integration and live provider acceptance remain open.

## Integrated review

Siwot cooperative revision one (caf0aea) needed actual learner input in
Guided practice. Revision two (fe1025b) added selection, retry, vocabulary
links, stage-specific help, local voice and comparison. The coordinator
reviewed both commits and exercised the integrated learner and projection
views. The original 779ca73 example inspired the final labelled subject
and verb diagram. Introductory materials stay optional.

Authenticated Chromium confirmed Explore, contrast, wrong selection and
retry, three guided prompts, six independent anchors, a revised choice,
uncertainty, automatic first set, ten responses, second set, reload,
private reflection and local Miko hints. Teacher reveal shared no learner
context. Desktop and 390px evidence is in the local studio gallery.
Disposable PostgreSQL ran this feature branch's migrations through 070.
API checks covered anonymous, learner and teacher boundaries, duplicate
events, concurrency, exactly ten distinct items, cross-account denial,
latest run, invalid input, fallback and append-only report versions.
Full ESLint and 428 tests passed with three skipped. Provider responses
were simulated. Do not infer production or classroom acceptance.

Open limitations: guided selections are transient. Practice responses are
durable. Topic progression currently links to Vocabulary. Author review of
more exercise families, live provider quality, real device voice and
classroom usefulness remain open.
Next production build passed including the dashboard, practice and help routes.

## Branch alignment

Integrated 482da44 into the isolated feature branch after 92e934f.
No Test Center source differences against main. All 70 migration filenames
matched a fresh disposable PostgreSQL 17 installation exactly, including
068 through 070. A rerun applied zero. Combined Vitest passed 442 tests
with three skipped. Next production build passed. The two-profile cooperative
workflow reached completed after one requested revision. Both temporary
bindings were disabled. No production changes or live model calls.

## Integrated review R2 · LFL-205

Scope: learner practice POST and owned GET recovery across concurrent tabs,
clue projection after revision and reload, verb-group targeting in generated
practice and reflections, and keyboard-accessible reduced-motion Explore
for both roles. Preserve authored snapshots and private evidence. Check
definitive conflict versus ambiguous loss, mobile and desktop layout, replay
and explicit concealment. Re-review by Codex-Alt before acceptance.

R2 implementation: a 409 clears the rejected action and refreshes the
owned run. If that read fails, the UI retries the read. Ambiguous failures
retain the original write ID. The newest relevant selection supplies the
clue. The current declarative templates derive the entire progressive verb
span from immutable tokens for practice and report targeting. Reduced motion
uses three manual steps with vocabulary links and explicit teacher concealment.

Local checks: full lint, 444 passing tests and 3 skipped. Authenticated
Chromium and PostgreSQL verified concurrent tabs, recovery and reload,
exactly-once persistence after a dropped successful response, and revised
clue text after reload. Keyboard checks covered manual and timed playback,
replay, links and teacher concealment. Desktop and 390px screenshots were
inspected. No live workflow, schema change or deployment.
Next production build passed locally.

### LFL-205 · Independent review, round 2

Codex-Alt accepted all four revisions on 484a87332b45ce636356dc534725c50ce3b253bc via Siwot. The reviewer ran 12 focused tests, exercised conflict recovery after failed refresh and identical retries in synthetic Chromium, and checked latest-clue precedence and verb-group targeting with mocked persistence. Review covered the desktop and mobile gallery, reHEARse styling, keyboard and reduced-motion guidance, and teacher concealment. The authenticated database journey and build remain implementer evidence. Live provider verification and owner review remain open. No deployment.

## LFL-205 · Local audit follow-ups

On the authenticated Learning Station route, check Explore in both motion
modes and on mobile. Explain verb and noun in place from the cat example.
No dedicated noun or verb materials exist yet. Add direct links only when
real learner-accessible units are published and their destinations verified.
The optional end-of-set Vocabulary break remains a separate action.

In learner practice, label the saved example and next goal separately in
the existing three-line reflection. Verify replay and later revisions through
the learner-only help API without changing its authorization, persistence,
provider choices or immutable v1 reports. Check teacher projection and
learner retry with immediate keyboard input after stage changes, including
repeated reveal and hide. No teacher access to private runs.

The verb and noun explanations now accompany the highlighted words and
remain available in the expandable reference. The v1 saved example and
observation appear together above a separately labelled next cue. No report
rows or contracts changed. A queued animation frame could pull focus back
from Reveal. Focus now moves at React layout commit, before the next input.

On 856fa46 immediate keyboard input reproduced a missed Guided reveal.
Authenticated local Chromium then passed 12 consecutive teacher cycles at
each of 1366 and 390 px with no timed sleeps, covering all three transitions,
reveal and concealment. Verified learner retry focus, timed and reduced motion,
inline terms, six anchors, matching report on reload and both immutable
PostgreSQL rows after revision. Local fallback only. Revert this UI change
to restore the previous presentation. No release or owner acceptance.

## Response feedback

All current and future lesson variants follow [LFL-206](LFL206_FEEDBACK.md), including generated sets and accessible alternatives.
