# Learning Station feedback · LFL-206

## Perceive, recognise, understand, act

Make the outcome obvious even when we cover the explanation. A selection gets
an immediate blue dot. After checking, show persistent feedback together with
the word and an action. Pair the brief change with a distinct non-musical cue
when enabled. Give one short explanation and let us listen to it. Never advance
automatically past a result. Reward completion separately from correctness.

| State | Visible signal | Next move |
| --- | --- | --- |
| Selected | Blue dot | Check |
| Correct | Emerald tick | Continue |
| Incomplete | Amber half circle and ticks on confirmed words | Add a word |
| Incorrect | Coral cross on a word to reconsider | Change selection |
| Clue | Gold bulb | Inspect the hint |
| Revealed | Violet eye | Review the worked example |
| Unsure | Neutral question | Continue without a judgment |
| Set complete | Finish symbol | Rest or practise again |

In a guided example, show a relevant object, action or contrast. Keep illustrations
tied to the prompt. On private runs derive the v1 feedback from the latest saved
event and pinned snapshot. For an over-selection, flag one extra word only.
Do not enumerate the key, expose missing word IDs or mark a draft as checked.
Clues, uncertainty, network failure and teacher reveal are never correct answers.
A new draft clears stale marks. Restore saved results silently. Keep immutable
events, revisions, assignments and progress independent of presentation.

Use device-local English voices only, a visible mute control and a device-local
sound preference. Keep meaning when audio is unavailable. No external speech
requests, persistent response text, new scores or learner profiling. No forced
delays, flashing, surprise autoplay, harsh buzzers or penalty sounds.

## Acceptance

Exercise all states in context on desktop and narrow layouts. Check that reduced
motion suppresses movement without hiding state. Confirm keyboard focus, teacher
concealment, identical retry, reloaded results, generated sets and silent mode.
Test distinct feedback with text hidden and audio muted. For a learner trial,
ask beginners to point to the outcome and demonstrate their next action before
reading the explanation. Record observed confusion separately from technical
acceptance. Do not infer attention, neural activity or learning gains from clicks.

## Position and history

Every practice run starts with its own pinned starting group. Finishing it
prepares ten sentences automatically. Each subsequent ten requires an explicit
request after completing the current set. Repeat without a fixed final set.
Display set identity, current position, saved count and next step. Keep the
active destination visible while reviewing, with a direct resume action.
Opening an earlier question must never start another run or remove a set.
Keep the last starting response visible while the first set is prepared.
List earlier private runs for the same learner and unit only. Completion
counts indicate progress, never the number of correct answers.

The dashboard resumes the most recently created or worked-on practice.
A read-only visit never updates this ordering. The viewed set and active
position are separate. The set selector includes the active set even during
review. Review never sends an answer or a completion sound. Draft selections
survive same-tab set navigation. Only saved choices are restored on reload.

## Technical acceptance · 31 December 2026

Alt b24aded and core 4974bdd integrated on codex/lfl206-core. Siwot accepted
and completed. Full local ESLint and TypeScript, 457 tests passed, three skipped,
and Next production build passed. The hosted post-build teaser was excluded
for this local-only review. No new migrations. PostgreSQL 17 used synthetic
accounts and the existing teacher assignment through migration 071.

Authenticated Chromium at 1366 and 390 exercised all three guided prompts,
keyboard retry, teacher concealment and reveal, silent reload, optional
sound, reduced motion, all six starting items and two generated sets.
After Set 2 sentence 5, opening Set 1 and reloading still offered a direct
return to the exact active ID. Also verified recovering a prior run,
draft retention between sets, generated feedback, no duplicate writes after
lost success and stale-tab recovery. Captured the three outcomes with
explanatory text hidden. Speech routing and remote-only fallback used
simulated voices. Real voice quality, assistive technology, physical devices
and beginner comprehension remain unverified. No deployment.
