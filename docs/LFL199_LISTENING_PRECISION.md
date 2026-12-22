# LFL-199 · Listening precision

Sprint acceptance pending independent review. LS-01 to LS-07 cover explicit click intent,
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

**Sprint acceptance is withheld.** Human listening against each actual browser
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
