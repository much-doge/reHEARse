# LFL-125 — Reliable Listening recovery

Status: design researched 2026-11-20; implementation completed locally 2026-11-21.
See `docs/LFL125_LISTENING_RECOVERY_RECEIPT.md` for actual checks and release gaps.
This page preserves the design rationale; production deployment remains separate.
Owner report: intermittent connection or reconnect returns Listening to question
1; old answers remain locked; Android media controls permit seeking. Applies
to the shared Test Center player, not just Exercise Package 1.

## Evidence and root cause

Reviewed local implementation, not an independently reproduced mobile incident:

- `src/components/test-center/diagnostic-test.tsx`: `openAttempt` selects first
  selected question or 1. Autoplay writes local position every ~750ms and restores
  the maximum of local and server position with a bounded media rewind.
  `restoreListeningPosition` is autoplay-only; focused autoplay explicitly skips
  that metadata recovery. Question-click segment identity is not restored.
- `apps/protefl-center/src/adapters/postgres-diagnostic.ts`:
  `diagnosticAttemptState` derives `lastListeningPositionMs` from `audio_played`
  events. Those are question/answer-boundary markers, not periodic checkpoints.
  Autoplay answers expire 12 seconds after the server receives the marker.
- `reportAudio` marks the question in `heardRef` before the write succeeds.
  A failed write can therefore suppress a subsequent retry within that mount.
  The final-marker/finish sequence also needs acknowledgement-aware retries.
- The audio element has no ordinary native controls, but there is no seeking,
  playback-rate or Media Session policy. Hidden controls alone do not prevent
  operating-system media commands. UI selection, audio position, server progress
  and window expiry are currently separate state paths.

Existing recovery must be improved rather than described as entirely absent.
A started-at timestamp alone cannot establish what the learner actually heard.

## What to adapt from ProELTS

Read-only source review:

- `/home/miko/Documents/playground/ProELTS_Teleport/README.md`
- Teleport `amd/src/player.js`, `classes/external/save_checkpoint.php`,
  `classes/local/session_manager.php`.
- `/home/miko/Documents/playground/ProELTS Glow/README.md`.

Teleport saves attempt/media-scoped position and ordered sequence locally and
in a server row. It locks the row, rejects backward/out-of-range or implausible
forward movement, retries writes with backoff, validates decoded duration,
checks initial buffering and corrects seeking/rate changes. Time away does not
advance audio. Its Moodle quiz timer remains separate and continues. These are
source behaviours, not a fresh certification of its live Moodle/mobile build.

Glow is the highlight plugin: attempt-scoped restoration and isolation from
answer controls/assessment records are the transferable principles. It does
not supply the server audio checkpoint mechanism. Do not copy Moodle PHP or
its plugin integration into Next.js, or imply Glow highlights are server-backed.

TOEFL adaptation must additionally recover short answer windows, item selection,
and B/C shared-context/individual-cue boundaries. Teleport's 30-second server
interval is too coarse for a 12-second response window.

## Proposed recovery policy

Use a versioned playback session separate from immutable answers/results.
One server-authoritative state coordinates audio, question and response phase.
Actual continuous playback advances the session; disconnection alone never does.
Local storage is a recovery journal, not authority to jump past unheard audio.

1. **Prepare:** validate package/media/timing hashes and decoded duration. Load a
   playable buffer at the recovery position; prefer bounded same-origin fetch
   caching when feasible, with native byte-range fallback. Do not require a
   full 30MB download before starting or introduce a CDN migration in this slice.
2. **Start/resume:** obtain a server session snapshot and playback-owner lease,
   reconcile a bounded local journal, restore audio and question from the pinned
   map, then enable Play/Resume. Show “Resume question 17”, not question 1. If a
   browser requires a gesture, expose the button instead of claiming autoplay.
3. **Play:** keep ordered local checkpoints about once per second; send a compact
   server checkpoint every 2 seconds while active and at context/cue/window
   boundaries, stalls, pause, visibility changes and completion. Lifecycle flush
   is best effort; correctness must not depend on unload requests arriving.
4. **Recoverable disconnect:** on failed acknowledgement or media stall, stop
   advancing the controlled session and disable unacknowledged answer submission.
   Display “Connection lost. Your saved answers are safe.” Buffering/offline
   state is distinct from submitted/unsaved answers. Do not silently run an
   entire disconnected section. Resume only after server reconciliation.
5. **Restore:** restart from the latest accepted checkpoint, optionally at most
   2 seconds earlier for audio continuity. The replay interval never reopens an
   expired window or re-enables a committed answer. B/C restore within the
   saved conversation/talk or cue; do not automatically replay the whole group.
6. **Answer interval:** store current phase, question, remaining response time
   and authoritative window status. Server-time deltas advance a connected
   playing lease; an expired lease freezes at the last defensible checkpoint.
   On recovery, continue only the recorded remaining time. A closed window stays
   closed. No fresh 12 seconds, no time-away skip, no arbitrary offline answer
   acceptance. Uncertainty is bounded by the 2-second checkpoint interval;
   report this honestly rather than claiming perfect network-loss detection.
7. **Completion:** record final media completion once, then finish the section
   idempotently. A lost acknowledgement must not restart playback or duplicate
   progression. Submitted/completed attempts stay read-only.

The interruption/window policy above is proposed for acceptance, not an existing
product guarantee. It deliberately adapts Teleport's independent wall-clock
Moodle timer: TOEFL answer-window time must not be mistaken for time the browser
spent offline. Structure/Reading deadlines remain unchanged. Log interruption
metadata for teacher support; repeated deliberate disconnects are not solved
by pretending the browser is a trusted proctor. No automatic penalty or grade.

## Contract and persistence outline

Use a narrow application playback port with PostgreSQL and browser adapters.
No Redis, worker, WebSocket or broker is required.

A proposed `diagnostic-listening-playback.v1` session records attempt ID,
package/content/media/timing hashes, policy version, playback mode, selected
questions hash, playback owner epoch, revision/sequence, accepted position,
phase, current question/group, remaining response milliseconds, last server
acknowledgement time and completion. Store sparse transitions for support,
not each timeupdate as an unbounded diagnostic event. Retain a compact current
row plus bounded interruption/transition evidence. Never store source text,
answer keys, tokens or notes in checkpoint logs.

Dedicated authenticated GET/POST under
`/api/test-center/diagnostic/run/[attemptId]/playback` is preferred to mixing
high-frequency heartbeats with answer/event actions. POST has a small bounded
schema: contract version, request UUID, expected revision, owner epoch,
sequence, observed position, phase/event and bounded played delta. Return the
accepted authoritative snapshot or a typed conflict/recovery state. The server
derives question, legal ranges and windows from pinned package metadata; it
never accepts a client-supplied duration or window reset.

Enforce same-origin, owner, active assignment/attempt and package pins; lock
playback state transactionally. Duplicates return their original acknowledgement;
stale requests cannot move state backward. A new tab/device must take ownership
explicitly and fence the old epoch. Concurrent answer and window-close writes
use the same session revision/transaction rules. Plausibility checks constrain
advancement but do not cryptographically prove listening on an ordinary browser.

Retain unsent action IDs for acknowledgement reconciliation. A lost answer
response is resolved by querying that ID; do not send another answer with a new
ID. An answer first received after its authoritative window closed is rejected
honestly; a local timestamp is not sufficient proof of timely submission.

## Mode and historical compatibility

- Full autoplay: continuous position and mapped phase; correct item restored.
- Question-click: persist selected item, shared-context completion, segment
  identity/offset and heard status. Preserve authorized replay semantics.
- Focused retries: persist selected-question sequence index, context-needed
  flag, segment offset and answer interval. Global MP3 offset alone is insufficient.
- Teacher resets and whole retakes get new sessions under their new attempt IDs.
- Historical answers/events/results are never rewritten. Opt new attempts into
  a pinned recovery policy. Existing active attempts retain legacy answer-window
  rules; support them conservatively from existing acknowledged markers instead
  of guessing a new window entitlement. Completed readers remain compatible.

All registered packages use this capability through their descriptors and pinned
maps; no package-specific hardcoded question boundaries or new package hashes.

## Controlled media and student experience

Intercept supported Media Session seek-forward/backward/seek-to actions; guard
actual `seeking` events against unauthorized movement and keep rate at 1x in
controlled autoplay. App-authorized restore/segment changes use an explicit
internal guard. Handle external pause/play as a lifecycle event, with a visible
resume state rather than an endless forced-play loop. Preserve volume and
accessibility. Notification controls cannot be guaranteed absent across Android
browsers; acceptable behaviour is that they cannot change authoritative progress
or reopen windows. Do not present JavaScript controls as DRM.

Use clear Preparing / Playing / Reconnecting / Ready to resume / Finished
states, plus Saved / Saving / Not saved answer feedback. Restore UI selection
before enabling response controls. Never ask learners to scrub manually.

## Implementation milestones and acceptance

1. Add pure playback state machine, versioned DTO/port and migration; prove
   ordering, monotonicity, windows, fencing and immutable history with tests.
2. Implement row-locked checkpoint/reconcile endpoint and idempotent answer/
   boundary integration. Fix premature heardRef acknowledgement and finish retry.
3. Replace scattered player recovery with a shared controller covering all modes,
   mapped question restoration, buffering, interruptions and OS media controls.
4. Verify each registered package and all modes using actual audio; test reload,
   tab close, storage unavailable, cross-device restore, expired authentication,
   duplicate/out-of-order writes, two tabs, packet/ack loss, stalls and completion.
   Cut connections during B/C context, cue and at both ends of a 12-second window.
   Verify unchanged answers, no replay-created windows and exact section progress.
5. Perform real Android Chrome notification/lock-screen seek and resume tests,
   desktop Chrome/Firefox checks and guarded PostgreSQL/API journeys. Measure
   checkpoint latency/write rate at expected class concurrency (30 learners at
   2 seconds is roughly 15 small writes/s before boundary actions). Adjust from
   measurements; do not assume package audio bandwidth is solved by checkpoints.
6. Run pnpm check and production container checks; back up and deploy only the
   reHEARse app/additive migration after acceptance. Verify public route and
   authenticated resume. Keep old attempt readers and a compatible rollback.

Definition of done: after a failed connection or reload the learner resumes the
correct audio segment AND question with the correct remaining response state,
without losing saved answers, gaining a fresh window or using Android scrubbing.
The original planning slice performed no implementation or production action.
The implementation receipt supersedes that earlier local-verification status;
no production deployment is implied by this design or by local checks.
