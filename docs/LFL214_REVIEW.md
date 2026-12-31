# LFL-214 · Student lesson review

Alt acknowledges docs/LFL214_ACCEPTANCE.md at 34301bf AC1–6 before work. Both Luna reviewers acknowledged the same criteria.

Assigned learner → Lesson materials → private word predictions and optional challenge → guided practice or exact saved question. Lesson choices and their review live only in this mounted lesson. No endpoint receives them. Keep the existing learner APIs, saved submissions, adaptive ten, checkpoint, assignment checks and projection unchanged. Hand-author all additional examples with separate keys, word roles and feedback. Never feed the extra constructions into the adaptive generator or infer independence from exploration.

Verify the default reading path and predict-before-reveal flow, contrasts and near misses, keyboard, mobile, muted and reduced motion, history, return, teacher concealment, learner access, correct-only disclosure and compatible practice. Video, deployment and live classroom review are outside this source handoff.

## Earlier source review · 79076b8

- AC1 — The 24-step outline teaches state verbs, pronouns, adjectives and attached versus predicate phrases in the primary text. Steps 17, 20 and 23 ask for the head, boundary and independent prediction before feedback. Check a selection, retry with keyboard focus restored, or expand Review my choices. A partial keeps the selected words. A wrong response marks one extra word matching the hint. Choices persist across steps within this lesson and clear on remount or reload. No scores.
- AC2 — Steps 5–6 contrast reads and is reading with the same subject and a fresh map example. Including is in the subject prompts a helping-verb hint. Optional Listen reads the comparison and the current feedback.
- AC3 — Finish offers six optional fixed items. Assistants/manager and captain/players distinguish the head from a noun inside an identifying phrase. Musicians, authors and paintings contrast active, passive with an agent, and passive without one. The museum question specifies the main clause with open. Each item pairs a separate worked model with an answerable sentence.
- AC4 — Four inline and six extension keys have individual word roles shown on success. A one-word head has no nonempty partial answer. Empty selections cannot be checked. The learner can revisit earlier choices without submitting an attempt. These private explorations do not enter saved Guided example, Sentence practice, ten-item adaptive rounds or checkpoint evidence. No generator, API, authorisation, schema, teacher or scoring changes.
- Independent pedagogy review by Luna found that marking every extra word exposed the key by elimination. Changed to one trap-specific mark and revised three explanations. Luna confirmed all 4,022 nonempty selections across ten items for classification, feedback, role counts and trap marking, including select-all. Six targeted tests passed in subject-pages.test.ts and subject-predictions.test.ts.
- Browser review by Luna identified two timing issues. Starting a checkpoint now replaces the run and instance URL together. Initial restore shows a status until the saved run resolves, so returning to a checkpoint cannot replace a prediction already in progress.

## Earlier AC5 checks · superseded by the audit below

Authenticated synthetic learner, local disposable app and database, Chromium 1366 and 390 px, muted and reduced motion. Luna checked all 24 steps at both widths, all ten predictions by keyboard including errors, partial where possible, retry, correct-only labels beneath words, review, no horizontal overflow, no lesson writes and reset on reload. Practice draft, revision, review reload and paired URL passed. Initial checkpoint interruption was reproduced and then resolved. Luna confirmed delayed restore, exact checkpoint URL and two selected words on return, single-error select-all and focus after retry on the final source. A synthetic run advanced via the local API and rendered ten adaptive choices. Alt inspected desktop review and narrow partial screenshots.

Local evidence under ~/.local/share/siwot/evidence/lfl214-alt/ includes candidate2/1366-4.png (AC2), candidate2/390-5-partial.png (AC2), candidate2/1366-16-review.png (AC1), guard/passive-select-all.png and guard/passive-retry.png (AC3–4), practice/review.png, guard/cold-checkpoint-draft.png and guard/adaptive.png (AC5).

Ran pnpm check once. ESLint, tsc --noEmit, Vitest (488 passed, 4 skipped, 104 suites passed, 3 skipped) and Next build succeeded. Local wrapper intentionally exited 77 at the hosted Ask Miko smoke, so the composite command exited 77. Release operator separately reported ask_miko_hosted_teaser_ok via Siwot sequence 8. Targeted verification included ESLint on subject-station.tsx after the restore fix, inventory regeneration and git diff --check. No production changes, live learner acceptance, hearing evaluation or new teacher journey verification. AC6 remains with the coordinator.

## Reopened after the independent browser audit

The initial AC5 claim was too broad. The script moved focus to controls
programmatically and counted history rows. It missed arrow-key interruption,
identical text for different selections of “the” and the visible previous
solution on Try from memory. The repeated artist example also allowed recall
of a highlighted answer. Release remains held for this revision.

Exercise the assigned learner route, both selectors, private predictions,
optional challenge, review and retries with real Tab, arrows, Space and Enter.
Use fresh transfer examples and check illustrations, wording, audio, mute,
focus, reduced motion, narrow layouts and draft return. Keep the existing
role checks, APIs, saved history, checkpoints and adaptive ten unchanged.
The server receives no private lesson choices. Confirm the saved review path
and teacher boundary after changing the shared sound handler.

## Revised learner flow · branch codex/lfl214-alt

- **AC1** The 25-step core lesson teaches the state verb, pronoun, adjective
  and phrase attachment on the default path. The worked blue-shirt example
  stays constant. Learners transfer the idea to the amber-shirt painter at
  step 17, a sleeping cat at 20, a one-word pronoun at 21 and leaves at 24.
  Illustrations, prompts and Listen use the current example. The outline keeps
  focus for consecutive arrow presses. Next and Back move focus to the heading.
- **AC2** Steps 5–6 compare a single verb and a verb group, then ask about
  a different person and action. Selecting the auxiliary prompts a boundary
  hint. Listen names the position and text of the one flagged word.
- **AC3** Step 25 offers six optional challenges with separate worked models.
  Agreement helps discriminate two plausible nouns. Agent, receiver and clause
  hints refer to the actual distractor. Learners can skip these items or
  return without gating Guided example, Sentence practice or the checkpoint.
- **AC4** The five predictions and six challenges are authored, private and
  reset on reload. They never feed the saved adaptive generator. The review
  reconstructs each choice in sentence order, with selected words highlighted,
  one cross for the flagged extra word and a textual outcome. Equal words
  have distinct positions in accessible names. An incomplete group keeps its
  selections. Retry closes the disclosure, removes outcome marks and moves
  focus to the first word. Reopening review remains an explicit learner choice.
  A single-word target has no nonempty partial selection. The pedagogy
  reviewer checked every nonempty subset of each authored example, including
  order independence for error marking and hints. The singleton determiner
  case needed another iteration after the first browser retest.
- **AC5** Local predictions resolve synchronously. Emit one outcome on render
  via the existing foreground cue session. A separate pending sound would be
  immediately cut off by that outcome. Two misses on this item in the same
  visit qualify for the existing recovery cue. Review is silent. Selector
  changes interrupt previous narration and the previous example's cues.
  Reuse the approved PCM and device-local voice. Do not persist sound events,
  selections, retries or derived proficiency. Future units can reuse the
  review renderer when they provide reviewed roles, choices and rationales.

## Verification for this revision

All browser checks used synthetic local accounts, an isolated application
copy and disposable PostgreSQL 17 with 72 migrations. No hosted provider,
deployment, physical speaker listening or classroom run was part of this
revision. The technical tests cover signals and navigation. They cannot
establish how comfortable the cues sound on a learner's own device.

- `pnpm check` passed ESLint, TypeScript, 494 tests with four skips and
  the Next production build. The local-only wrapper stopped at the hosted
  Ask Miko smoke with exit 77. The composite command therefore did not pass.
- After the last determiner hint and its test, `pnpm typecheck`,
  `node_modules/.bin/eslint src/components/learning-station`,
  `node_modules/.bin/vitest run src/components/learning-station` (38 tests),
  `pnpm test` (495 passed, four skipped, 105 passing suites) and
  `git diff --check` passed. Regenerated the inventory with
  `node scripts/generate-naming-inventory.mjs`.
- Private local evidence lives under
  `~/.local/share/siwot/evidence/lfl214-alt/revision/`. The scripts are
  under `harness/` and require local synthetic account variables.
  `node keys.cjs keys4` follows actual Tab, arrow, Space, Enter and
  Shift+Tab input. Compare `keys4/duplicates.png` with
  `keys4/leaf-memory.png` for the repeated determiners and hidden answer.
  Check `keys4/narrow.png` for the challenge at 320 px.
- `node practice.cjs practice3` checked paired run and sentence IDs during
  restart, retained draft, partial then revision, saved review reload and
  checkpoint draft return. `node guard.cjs guard3` held the initial GET,
  verified the status before restoring the exact checkpoint, checked both
  select-all retries, then advanced a synthetic practice through the local
  API and checked ten adaptive options in the UI. `node teacher.cjs teacher`
  checked manual projection reveal and concealment, no teacher writes,
  teacher API denial (403) and anonymous denial (401).
- `node sound.cjs final` recorded Chromium’s Web Audio output through a
  parallel capture of the gain nodes. A selection, wrong answer, retry,
  selection, partial answer, retry, two selections and recovery produced
  exactly nine buffer starts. The 48 kHz mono capture peaked at −12.8 dBFS
  with no clipping. Review was silent, mute persisted on reload, and motion
  accents ran only with ordinary motion enabled. The local Listen payload
  named the flagged word. The owner-approved WAV remains unchanged.
  The initial audio harness forced sound back on during reload. The corrected
  harness defaults only when the preference is absent. Two subsequent test
  logins encountered the local rate limit. The final run waited for the
  ordinary admission window and used one session.
- The same run called `revision.cjs` for all 25 steps and all eleven
  items at both 1366 and 390 px, muted with reduced motion. Keyboard
  activations covered wrong answers, incomplete groups where possible,
  retry focus, correct-only labels below the words, visible history and
  retry with review open. The browser recorded zero lesson POSTs to the
  station API. Review survived navigation and cleared on reload. Visual
  inspection found no clipped word labels or horizontal page overflow.
  The earlier `candidate3` run also verified adaptive draft return.
  See `final/1366-16.png`, `final/390-23-review.png`,
  `final/390-c3-review.png` and `final/browser-mix.wav`.
  The full matrix used focused keyboard activation. The separate keys4
  journey checked sequential tab order, which the first script had missed.

**Decision.** Accept AC1–5 as source-complete for local technical review.
Release remains held for the coordinator. Real-device listening, screen
reader evaluation and live learner acceptance remain open. To roll back,
revert this revision as one unit. No database rollback is needed.
