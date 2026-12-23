# LFL-199 · Listening precision

**Deployed to PCT128 on 23 December 2026. Personal review remains open.**
See the deployment receipt at the end. Earlier sections describe the local review before deployment.
The [dated D074 decision](DECISIONS.md) waives retrospective exhaustive
listening only for the six previously used assets. Prior classroom use
does not establish review of the new playback code. The December 23
follow-up below supersedes the initial evidence gaps where indicated.

LS-01 to LS-07 cover explicit click intent,
selected-only clips, dedicated directions, package boundaries, missing prompt starts,
clock alignment and mandatory evidence. Scope includes the candidate player, recovery
hook, authenticated playback commands, saved session, teacher-pinned mode, historical
attempts and review. Verify full and sparse playback, retry, reload, interruption,
ownership, answer windows and both display sizes. No production change.

## Governance review

Root review corrected the distinction between the start of Part C (Q38 or Q39)
and the form count (50), retained look-ahead and closed-window safeguards,
and scoped exhaustive combinations to each group plus cross-group fixtures.
The historical LFL-166 allowance for earlier unselected prompts is superseded.
D074 applies to full playback, click and retakes. Existing evidence remains
immutable under D072. No deployment or sprint acceptance follows from these
criteria. Documentation verification used git diff --cached --check.

## Implementation and review, 23 December 2026

Luna delivered the rules, player and session changes. The lead reviewed the
diff and tested separately. The review uncovered additional issues in Part A
exchange starts, stale question selection, legacy cursors inside skipped
speech, late network replies, failed media loads, and browser buffering on
seeks. The local revisions address these cases.

| Finding | Revised behavior | Evidence or remaining gate |
| --- | --- | --- |
| LS-01 | Click ends in ready. Only an explicit new selection can replay a finished clip plan. | Session tests and browser watchdog regression |
| LS-02 | Shared speech and the selected prompt are separate media intervals. Server persists their order and cursor. | [Engine traces](lfl199/subsets.tsv) |
| LS-03 | Directions, examples, transitions and closing have no active question. Preview cards respect the selected set. | Desktop and narrow Part B check below |
| LS-04 | Part identity comes from the package. May 2005 and Volume 1 A start C at Q39. The other four start at Q38. | Package tests plus historical descriptors |
| LS-05 | Missing group cuts are supplied by a map-digest-bound playback policy. | [Boundary review sheet](lfl199/boundaries.tsv), human review open |
| LS-06 | Original media time, explicit clip ends and actual response intervals replace nominal durations. | Delayed checkpoint, native waiting and takeover tests |
| LS-07 | Root and package instructions, upload and publication checklists now require D074. | Governance commit ee88a2b |

Migration 067 was applied only to the disposable local database. Existing
attempts pin version 0 and retain original content, response windows and
historical review. Version 0 playback can use additive safety cuts to avoid
an excluded question. Old contiguous cursors in excluded speech advance to
the eligible prompt on reclaim. New attempts default to version 1. The
version participates in the checkpoint configuration hash for new attempts.
Register a new map digest and complete review before enabling another form.
Do not edit a published policy in place. Do not release an older player over
new clip plans without reconciling active attempts.

## Evidence limits

The six distinct source maps contain 30 B/C groups. The interval trace covers
498 nonempty group subsets in each mode. These are state-machine outputs
in milliseconds, not acoustic measurements. Adjacent intervals are coalesced.
The test suite also covers empty sets, cross-group sequences and historical
descriptors. The boundary sheet lists 300 items and the source map digests.
Alignment metadata, targeted local speech recognition and silence analysis
provide candidate landmarks only. Blank cells denote fields not supplied for
that item. No human review is implied.

The lead used synthetic learner accounts, Chromium at 1280 and 390 pixels,
and Exercise Package 1. Local object storage returned 503. After verifying
the error state, the browser retry used the package MP3 through a local range
fixture. Autoplay and click started without horizontal overflow. A synthetic
checkpoint at 916 seconds showed Part B directions without a question or
countdown on both layouts. The context preview appeared by 919.51 seconds
after the 918.851-second boundary. This does not verify production media
delivery. Local evidence stays outside Git under `/tmp/lfl199-qa/`.

**Initial review before follow-up.** Human listening against each actual browser
asset remains open, as do independent authenticated review across the six
forms, teacher reset and history journeys, and production delivery checks.
No deployment, production migration, publication or learner data changes.

### Lead retest after the browser timeout

The first automated browser run timed out with a paused checkpoint at
918851 ms. The revised player lets a requested seek buffer before interpreting
a subsequent stall as an interruption. The lead ran both Q32-only retakes
through the shared recording in Chromium with the local MP3 range fixture.
The navigator had one eligible question. Autoplay resumed from the saved
context start and click used an explicit context request. Both progressed
from the shared preview to Q32. The expected source intervals were
[918851, 1005865) and [1023873, 1027060) ms. Browser samples on either side
of the jump were 1005111 → 1023898 and 1005699 → 1024522 ms respectively.
These samples cannot establish sample-accurate silence between observations.
Autoplay entered the answer window. Click stayed paused for three seconds,
then an explicit prompt-only replay on a 390 px viewport reached 1024531 ms
without restarting the conversation. The observed stopped media positions
were 1027067 and 1027064 ms, about 7 and 4 ms beyond the scheduled end.
Check these tails in the human review. Neither automated observation proves
that the spoken boundaries are correct.

The dedicated four-suite run passed 51 tests. The repository check passed
lint, type checking, 737 tests (4 skipped, including worktree discovery in
the run), and the Next production build. The final hosted Ask Miko smoke
could not connect in the sandbox and passed separately with network access.
The final click-ready status wording was checked separately after the build.

## Acceptance follow-up, 23 December 2026

Reopen LFL-199 for all-form Chromium runs, delivery hash checks, teacher
reset/history and a local, private boundary review player. Check that the
final focused response transitions to a question-free closing state while
submission is pending, without playing unrelated closing audio. Preserve
retry controls, server authority and existing result navigation. The review
player must bind its worksheet to verified source files, retain explicit
reviewer judgments and leave unreviewed rows pending.

### Review outcome

The owner reported that all six forms had been used without complaints
and approved a cohort-specific exception to retrospective all-boundary
listening. The owner will personally review the revised experience. This
is a local technical handoff, not authorization to deploy, migrate production
or treat a new recording as reviewed.

- Delivery. Streamed each declared object from the public archive and
  compared byte length and SHA-256 with its package descriptor. All six
  matched the corresponding local browser fixtures. Production login,
  redirection and classroom playback of the new code were not exercised.
- Teacher and ownership. Luna tested the six forms against disposable
  PostgreSQL through migration 067. The lead inspected the script and the
  results. An unrelated teacher could not reset or read history, and an
  unrelated learner could not read the attempt. The owner could issue a reset
  twice without duplication. Teacher and admin history reflected synthetic
  completion while preserving the original result separately. These are
  adapter checks with synthetic records, not a teacher browser walkthrough.
- Player. The lead used authenticated Chromium and synthetic attempts with
  1440 and 390 px viewports, serving matching local bytes through a bounded
  range fixture. Early attempts exposed missing fixture files, timeouts and
  rejected checkpoints under load. A new checkpoint is now bounded by time
  since the previous acknowledgement without modifying retries, the media
  clock, lease duration, or server validation. An intentionally delayed
  request produced a real expired response. The player paused, explained
  the delay, and resumed from the saved prompt only after an explicit retry
  and resume.
- Focused ending. The final eligible item determines the closing part while
  saving. No extra audio is played. A delayed finish request verified that
  question controls and countdown disappear before results replace the page.
  The six fresh Q32 autoplay sessions ran concurrently from the full shared
  passage through the selected prompt, answer window and closing screen.
  All six attempts and playback sessions reached completed in PostgreSQL.
  Separate Q32 tests covered prompt-only click and recovery from a synthetic
  checkpoint 4.3 seconds before the group cut.
- [Acoustic observations](lfl199/acoustic.tsv) cover 300 starts, 300 ends
  and 30 shared ends. FFmpeg decoded each recording to mono signed 16-bit
  PCM at 16 kHz. The columns report RMS dBFS for 20 ms before and 20 and
  100 ms after each cut, with a one-unit floor. These are signal levels,
  not proof of silence or speech identity. On the final full-context run,
  observed stop positions were 1–48 ms after the target. Do not describe
  the browser as sample-accurate.

### Personal review

Open the generated local worksheet at `.secrets/listening-review/index.html`.
Select a form and Q32 or Q40, then choose **Last 3 seconds of context + prompt**.
Check that the preview jumps straight to the selected spoken question.
Use **Full context + prompt** to check completeness and **Prompt only** to
test replay. These controls preview the same clip plan without opening an
attempt. Use the boundary player to flag corrections and export private JSON.
The worksheet lists 810 unique mapped offsets across six recordings. A
single offset can represent several coincident events. No review rows are
pre-approved. Regeneration instructions are in the package acceptance guide.

### Browser observations by package

Values are the paused browser media time minus the mapped prompt end,
in milliseconds. Each row used only the requested item in the navigator.
The autoplay column starts at the shared passage. Recovery starts at the
synthetic checkpoint. Click columns request only the spoken question.
All 24 runs stopped within the 100 ms test observation tolerance. This
tolerance does not authorize audible leakage.

| Package | Q32 autoplay | Q32 recovery | Q32 click | Q40 click |
| --- | ---: | ---: | ---: | ---: |
| ets-toefl-pbt-2005-05-listening | 48 | 2 | 6 | 1 |
| ets-volume1-practice-test-a | 4 | 2 | 0 | 17 |
| ets-volume3-practice-test-a | 2 | 2 | 9 | 32 |
| ets-volume3-practice-test-b | 1 | 6 | 11 | 1 |
| toefl-exercise-package-1 | 38 | 13 | 5 | 8 |
| toefl-exercise-package-2 | 5 | 4 | 5 | 16 |

The final `pnpm check` passed lint, type checking, 737 tests (4 skipped),
production build and hosted smoke. Local Chromium also played the Q32 and
Q40 short-jump previews in all six forms. In disposable browser profiles,
a synthetic flag survived reload and appeared in an exported report with
no local file paths. No human decisions were prefilled. The temporary
database and server have been stopped. The offline worksheet remains
available on the review machine.

## Deployment receipt · 23 December 2026

Owner authorized deployment following the local handoff. The active Compose
project is `rehearse` on PCT128. Use explicit `REHEARSE_IMAGE_TAG=lfl199`
with `/opt/rehearse/.releases/lfl199-52d0daf/compose.production.yaml` and
`/opt/rehearse/.env.production`. The shared environment was not edited.

This is the lfl198-6dbb0ca hosted tree with the Listening source, tests
and migration delta from dbc9a0c to 52d0daf, not a full branch export.
The seven existing source/test paths matched the base before patching.
All twelve changed paths matched the target afterward. Session notice
changes and the offline reviewer were excluded. Patch SHA-256
`4b589f12227bb9e601a4355668aad195b6fe6f2ed9222b72032cd4421758602d`.
Both Compose checks, app and tools builds, production configuration,
eight registered map checks inside the image and live provider canaries
before and after the switch passed.

Backup `/opt/rehearse/.backups/pre-lfl199-52d0daf-20261223-124935.dump`
was 6,832,095 bytes, mode 0600. SHA sidecar, listing and full pg_restore
decode passed. No recent active diagnostic attempts at switch gate.
Only 067_listening_timeline_policy.sql applied. Existing 722 attempts stayed
on policy 0. The non-null default is 1 for new attempts. Counts before and
after were 182 unexpired sessions, 722 attempts, 550 completed. Six distinct
published revisions remained available. Only the app was recreated. Database
and retention scheduler container IDs were unchanged.

App image `sha256:49eb701fb671e4ddeae74d512f46e9ab2e56e5d97ebb7b5bce2c41e813fcf5dc`.
Container and public health passed. Public login and registration returned
200, anonymous Exercise 1 returned 307 and the hosted teaser passed.
Public `/_next/static/chunks/1iqguypsfac76.js` matched the active Listening
bundle SHA-256 `94261d07bf960d530244fe5477357241a5cbdc33af6845d5abdcc64f53b44afc`.
No live timed attempt was started. Personal classroom verification remains open.

Rollback target is lfl198 in lfl198-6dbb0ca, app only. Retain migration 067
and the database. Before rolling back, check for new policy-1 attempts and
reconcile their checkpoint configuration and clip plans with the previous
player. Do not discard active sessions or rewrite historical evidence.
