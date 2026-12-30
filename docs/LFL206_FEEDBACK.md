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

## Production receipt · 31 December 2026

The owner authorized merging and deploying the complete feature after local
acceptance. GitHub main advanced from af7fdcb (LFL-205 receipt) to
5ee0d2f44f588c92d7a67888c8c7edbf45546842. Includes 4974bdd, b24aded and
5ee0d2f. No runtime changes held. Previous PCT128 images and 1,065 files
matched the LFL-205 receipt. Release lfl206-5ee0d2f was built from the
complete main archive SHA-256 3550f3ec218651899a654c16057b8dfab3dc3c86f0acb7501a2f6f52cffeb905.
All 1,079 paths matched before and after switching. Sorted SHA-256 inventory
9950d7646c6e63316f6d9e3e67182cf8828ac7aa24dee1fd8b2d4c58726cc04f.

- First hosted teaser returned 503. Live provider passed and full pnpm check
  passed on retry (457 tests passed, three skipped). Both Compose configs,
  image build, config validation, isolated protected routes, live provider
  and synthetic station choices passed before switching.
- Backup /opt/rehearse/.backups/pre-lfl206-5ee0d2f-20261231-054859.dump
  (0600, 7,025,808 bytes) passed checksum, listing and restore decode.
  No active timed tests or recent practice writes at switch. All 71 migration
  IDs matched, no migrations needed. Same PostgreSQL container, 753 attempts,
  578 completed, 87 unexpired sessions, one active station assignment,
  two runs and ten events before and after.
- Healthy app sha256:1da0bc7a6b8dc0f99f6515ba7d00ad58d47b73b7acc8a5399bc37eb6452001a0
  and scheduler sha256:93a52c3dd99cf6a72b5e0b63099caac3a1d034190e6dc3649c35dc5c6771ffa2.
  Public health 200, protected pages 307, anonymous station APIs 401 private
  no-store. Live provider and hosted teaser passed after switching. Verified
  assignment enforcement marker and selection.v1 and practice-list.v1 in
  the running server. Public assets matched running image SHA-256 values
  0wy7yc6cpqubq.js 86ca0fcb004c6901257564dcfc7fd1de14bc6c5902bfbeb1bd9db1d46ae1a470
  and 0s49dyz_nbrtv.css 72005d07d2fc2c7804f1dc3e457207d868f21671cc66db850decc3a292cd7954.
  Authenticated journeys were exercised locally only. Classroom review open.
- Roll back after activity check using project rehearse, existing production
  env, /opt/rehearse/.releases/lfl205-c81ab40/compose.production.yaml and
  REHEARSE_IMAGE_TAG=lfl205-c81ab40. Run up -d --no-deps --no-build --wait
  app ask-miko-retention-scheduler. Verify images, health and provider.

### LFL-207 practice history

Show every saved practice and its actual sets above the question. Keep the displayed location separate from the next unfinished sentence. Resume the first open item or review from the beginning when complete. History is scoped to the signed-in learner and unit. Only counts, identifiers, batch numbers and creation times cross practice boundaries until an authorized practice is opened. Navigation must preserve all previous evidence.
