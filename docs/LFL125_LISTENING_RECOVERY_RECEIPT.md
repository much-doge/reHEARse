# LFL-125 — Listening recovery implementation

Implementation date: 2026-11-21. Source complete and locally verified. Subsequently deployed 2026-11-21; see
`docs/LFL125_DEPLOYMENT_RECEIPT.md` for the separate live evidence.

## Implemented boundaries

- `application/listening-session.ts`: pure, versioned playback state machine;
  accepted position, mapped question, phase/remaining response time, selected
  sequence cursor, heard/closed questions, owner epoch and ordered revision.
- `migrations/047_diagnostic_listening_playback.sql`: additive current-state
  checkpoint table, last 16 original acknowledgements, content/timing/configuration
  pins and admin Play/Pause preference. Old attempts retain `legacy` window policy;
  newly inserted attempts use `checkpoint-v1`. No historical answer/result edits.
- Dedicated authenticated playback POST; current attempt GET includes its snapshot.
  Same-origin, assignment, actor, package pins and attempt-lock enforcement.
  Duplicate request IDs return their original checkpoint acknowledgement; changed
  payload reuse, stale revisions, implausible jumps and competing owners fail.
  The same attempt lock orders answer and playback/window writes.
- New attempts use playback-session eligibility for timed answers and finish.
  Legacy attempts can recover using checkpoints but retain the original server
  boundary receipt deadline. A closed legacy interval is never reopened. Final
  action retries can acknowledge an already completed attempt without regrading.
- `use-listening-recovery.ts`: one serialized writer, checkpoints about every
  1.5 seconds and on mapped boundaries, a 3.5-second server lease, bounded local
  journal and exact request retry. Actual playback advances position; time away
  cannot skip audio. No unverified local maximum overrides the server cursor.
- Restore question/context/cue and remaining interval before enabling responses;
  full autoplay, question-click and focused sequences share the controller.
  Native range loading, decoded-duration check and a 2-second initial cushion;
  no full-file Blob/cache or new delivery infrastructure.
- Connection/write failures pause local playback, gate answers, preserve pending
  identities and expose reconnect. Visibility and media interruptions are handled
  conservatively. Playback resume inside continuous response silence continues
  the audio clock; focused response timers run independently of the paused clip.
- Media Session seek actions and seeking/rate guards correct ordinary unwanted
  seeking; app-authorized seeks are distinguished. Volume remains native.
  Browser controls are not DRM and cannot prove genuine listening.
- Candidate answer saves have Saved/Saving/Not saved feedback, a per-attempt
  local request journal and explicit retry. Pending unknown writes are reconciled
  rather than replaced by a new UUID/answer. Late never-accepted answers remain
  rejected; browser timestamps cannot backdate them.

## Owner clarification: Play/Pause

The admin teaching workspace exposes “Allow Play/Pause in Test Center”, enabled
by default. Only an admin may change it; server authorization is repeated in the
adapter. The preference is pinned when a Listening section begins. Disabled
means an initial Play button, then no voluntary Pause button while playing;
Resume is still available after a real interruption. Pausing through the API
requires enabled controls or an interruption reason. That reason is a browser
report, not an anti-cheat proof. Question-click mode retains its explicitly
assigned per-question/replay behaviour. Learning players are unchanged and
continue to allow Play/Pause by default. New learning restrictions are not implied.

## Verification so far

- Initial pnpm check passed 249 tests in 60 files, lint, types and build; further
  browser-driven fixes require the final rerun recorded below.
- PostgreSQL journey passed 10 scenarios over all four actual registered package
  maps, including owner denial/fencing, original duplicate acknowledgement,
  changed-payload rejection, no-skip validation, window pause/reclaim, lease expiry,
  saved answers, question-click B context restoration, focused retry response
  recovery, immutable parent results and duplicate final completion.
- The journey uses a guarded localhost-only database and a synthetic clock;
  completion fixtures explicitly seed heard state rather than claiming a human
  listened to all recordings. Script: `scripts/lfl125-local-journey.ts`.
- Local browser with actual native audio: synthetic cursor at question 17 restored
  question 17/options and time; Play/Pause worked. Killing only the local test
  server during playback produced Connection lost and paused buffered audio;
  restarting it restored the accepted question/position. Saved answer survived.
- Browser checks caught and fixed same-position seeking creating an interruption
  and a continuous-answer-phase resume that did not restart the media clock.

## Remaining release gates

Actual Android notification/lock-screen testing, Firefox, real classroom/WAN
latency and audio concurrency, production configuration/Compose startup,
production migration/deployment and independent classroom acceptance are not yet
claimed. Full offline-first answering is deliberately unsupported. A heartbeat
cannot precisely identify the instant of network loss: checkpoint uncertainty
is bounded by cadence/lease, not zero. No test content/key/hash was changed.

Local private fixtures and credentials are under `.secrets/lfl125-*`; never copy
those to public Git, a release image or production. Other dirty presentation/PDF
outputs belong to separate work and remain untouched.

## Final local verification and continuation

Implementation commit: `054b248`. Full pnpm check passed: lint, TypeScript,
60 test files / 251 tests, Next production build. Nine focused state-machine
tests cover interruption timing, ownership, windows, selected sequences,
admin pause policy and recovering a final legacy completion marker.

Fresh disposable PostgreSQL database passed migrations 001–047 with the final
checkpoint/configuration-hash schema and new-attempt policy default. The database
was then removed; the existing isolated LFL124 test database was preserved.
The guarded PostgreSQL journey passed 10 scenarios. Its initial focused-fixture
call used the wrong retake arguments/mode; corrected and rerun successfully.

Final runner built as `rehearse-app:lfl125-local`, image
`sha256:2ea6f811ea5e1916b4ccd8a83fd4738229896d96b75ef202d6f6fc1f179a376a`.
Launched on loopback3021 using `node server.js`, disposable test configuration
and local PostgreSQL. This tests the production artifact, not production-config
validation or the full production Compose startup chain. Health passed; `.secrets`
and private content staging were absent from the runner. Sixteen HTTP assertions
passed, including rendered admin-only checkbox visibility. Script:
`scripts/lfl125-http-journey.mjs` (allows only localhost3019/3021).

Browser evidence: restored question17 at its saved native media position; saved
answer17 remained selected; normal playback advanced into later questions and
question17 became locked. Play/Pause and the separate single-initial-Play setting
were both observed; with Pause disabled the Play button disappeared while audio
continued. A deliberate localhost server shutdown paused buffered media and
showed connection loss; server restart/reload restored the accepted checkpoint.
This was desktop in-app Chromium with a synthetic staged cursor, not Android.

Thirty distinct synthetic learner sessions shared a classroom code for the local
production-runner probe. All 90 heartbeats succeeded: median139ms, p95 167ms,
maximum172ms. Native audio bandwidth was not included, and localhost results
are not a production capacity claim. The first load fixture attempted 30 claims
on one actor and correctly hit the invitation rate limit; the test now uses
30 distinct learners and does not bypass that protection. Reusable script:
`scripts/lfl125-load-journey.ts`. Both database scripts hard-guard the local
LFL124 database on port15464. No credentials or raw learner material are logged.

The temporary runner and recovery dev server are stopped after verification.
Private test fixtures remain protected for reproducibility. No PCT128 access,
GitHub push, production migration or deployment occurred in this implementation.

Release procedure: back up only reHEARse; briefly drain/stop its app for migration
047 and compatible app cutover so the old server cannot create new-policy rows
in the migration/cutover gap. Preserve PostgreSQL and all other projects.
Once checkpoint-v1 attempts start, rollback requires a checkpoint-compatible
build; the old app does not understand that policy. Never delete checkpoint rows
or restore a backup over new attempts to perform an image rollback. Admin
preference changes affect only Listening sections that have not yet begun.
