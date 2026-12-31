# LFL-208 · Learning Station sound and motion

An assigned learner should feel the difference between making a choice, checking it, getting close and succeeding. Use original, short, nonverbal effects. Keep the sentence in focus. Start from client 3af1334 and review against 07c12c7 for cross-practice navigation. See [feedback](LFL206_FEEDBACK.md) and [history](LFL207_CLIENT.md). This stage covers a local audition and plan only.

## Pair contract

| Work | Owner | Output and review |
|---|---|---|
| A1 · Sound character | Alt | Eleven original dry effects, three selection variants and sound-only examples. Coordinator checks recognition and fatigue. |
| A2 · Visual timing | Alt | Annotate onset, accent, tail, moving element, static fallback and how repeated checks behave. Show guided and sentence examples. |
| B1 · Mix and listening | Coordinator | Same-device baseline and two louder mixes, peak checks, repeated choices and a full retry sequence. Alt checks clarity. |
| B2 · Event rules and acceptance | Coordinator | Define routing, conflicts and verification below. Review Alt evidence and return tuning decisions via Siwot. |

A1 and B2 can proceed independently. B1 uses A1 assets. Review together before application work. Equal ownership by scope. Keep design files outside the runtime. No migration, learner telemetry, release or edits to the accepted branches.

## Interaction contract

| Event | Sound and visual accent |
|---|---|
| Hover | Quiet surface touch on precise pointer entry only. Cooldown and suppress while sweeping across words. No sound on touch or keyboard focus. |
| Select | Round soft plop, small variations without immediate repeat. Land with the pressed mark. |
| Deselect | Short inward bubble as the mark lifts. |
| Check | Small mechanical catch at activation. Show pending immediately. Never delay an answer for sound. |
| Wrong | Rounded downward bounce. Nudge only the incorrect words once and show the existing brief Try again panel. Keep the hint when it fades. |
| Try again | Light upward invitation on explicit retry. Keep useful selections. A network retry has no learning outcome. |
| Partial | Light open ending. Keep matched words visibly checked and signal the missing part. |
| Correct | Bright layered click and short soft sparkle. Align the main accent with the check. |
| Recovered | Slightly fuller release after at least two failed or partial checks on this item. No points, no retry count displayed. |
| Next | Dry page brush on an actual forward step. No reward when reviewing history. |
| Complete | Brief distinctive two-part closure for a finished group. One outcome only. A reveal or uncertainty must never sound like correctness. |

## Routing and acceptance

Replace the generic click on mapped controls. One intent per activation, including keyboard. Use confirmed fresh responses for outcomes. On slow connections the pending state stays visible. Failures, duplicate acknowledgments, restored history, generation, projection and hidden tabs must never replay rewards. A last correct answer uses completion instead of stacking success and completion. Keep completion visually clear for all closure paths.

Give spoken instructions and lesson recordings priority. Stop effects on mute, narration, page exit and focus loss. Drop suppressed events without replay. Preserve device mute, explicit Listen, visible status, persistent symbols, reduced motion, teacher concealment and silent fallback without audio support. Never change system volume. Compare the current 0.075 oscillator gain with proposed louder mixes at fixed device level. Balance by ear as well as peak. Preserve headroom under rapid tapping and keep hover quieter than selections.

Before implementation choose a mix by listening on phone speaker, laptop and headphones. Compare first use and thirty rapid interactions. Can we distinguish partial from wrong, feel relief on recovery and hear every spoken word? Record discomfort and revise. The learner and owner decide emotional quality. No automated test can grant that acceptance.

Before release test guided, authored and generated sets, keyboard and touch, fast and delayed responses, retry after lost acknowledgment, silent history, next set, mute during playback and reduced motion. Inspect desktop and narrow recordings for duplicate cues and visible lag. Verify no changes to stored evidence or score policy. Revert the sound and motion layer together if needed.

## Implementation · Gado-gado v1

The owner selected the local Gado-gado audition. Preserve the louder original
select (three variations), Warm hover, deselect, check, retry, wrong, partial,
correct and recovery, a softened page turn and the extended sparkling finish.
The 13 original procedural effects are packed unchanged as mono PCM16 at
48 kHz in public/gado-gado-v1.wav with 20 ms gaps. The frame table and digest
test pin the audition. A routine tap uses quiet hover, never the Check accent.
Use one foreground answer event per result. Two confirmed misses on the same
item in this visit unlock the recovery sound. Never persist a reward counter.
One final correct response takes precedence over recovery. Keep narration
audible during token selection and discard competing sounds. Hover requires
a mouse, 75 ms dwell and 350 ms cooldown. Disabled, muted and inaccessible
audio paths retain the visual lesson. The Guided and Sentence integration
uses existing LFL-207 APIs. No additional schema changes for sound.

## Production receipt · 31 December 2026

Owner approved Gado-gado implementation and deployment after acceptance.
Siwot implementation event 12 accepted Alt 25f699b, event 16 completed.
GitHub main fast-forwarded from e117583 (previous receipt only) to the
verified local and remote b7c0cbfeab06f102f42a077d812317adc776a4c7.
Included 07c12c7, 0368f18, 3af1334 and 0142911 for LFL-207 history,
guided API and 072, 6a2d468 planning, 25f699b interaction mapping and
b7c0cbf sound integration. No runtime changes held.

PCT128 old app and scheduler matched the LFL-206 receipt, as did all 1,079
files and 71 migration IDs. Built lfl208-b7c0cbf from the complete Git archive.
Transport used the previous archive as compression dictionary. Full raw tar
SHA-256 6c8c70913686e2bf5220c9ec1cad307ec8a2ca847d07d20069898a2a19040660
verified before extraction. All 1,093 files matched before and after switch.
Sorted SHA-256 inventory 327a1093414c62d939d29ae544f191d366fedfe16099e3beb6b9858b18a63241.

- pnpm check passed lint, types, 469 tests (three skipped), build and
  hosted teaser. Local PostgreSQL and authenticated Chromium covered guided
  and sentence practice, exact sample starts, history and generated sets,
  teacher denial, reduced motion, mute, hover, mocked narration, silent
  reload, recovery, partial feedback, neutral closure and forward navigation.
- Both Compose configurations, app and tools build, validation, isolated
  health, protected routes, WAV and live provider passed. Waited for activity
  to clear. Backup /opt/rehearse/.backups/pre-lfl208-20261231-111207.dump
  (0600, 7035261 bytes) passed checksum, listing and restore decode.
  Applied only 072. All 72 IDs match. PostgreSQL container unchanged.
  753 attempts and 86 station events before and after. One active assignment.
- App sha256:36741882351d15d4414a7de4095bd479ee1911d019c3f38e0d0d231500b1c531
  and scheduler sha256:3fd95a8d5a3272a2fc01bdb01cb0175585a6ad76ac26d9ace3afba68d62e5676
  running. Public health 200, station 307, both anonymous APIs 401, live
  provider and public teaser passed after switch. Public assets matched image
  SHA-256 7f12adc6e3acefc0a6d77343c3e26ce58933fde369d06b05526216d7debcb65a
  for gado-gado-v1.wav and 8798c0457bb0f81681212b8363ea1d7db30e7a240ad8b57377cc54afeaa5e8bb
  for 1yw-s30oeu09-.js. Authenticated browser checks were local. Physical
  device listening and classroom review remain open.
- Rollback after checking activity with project rehearse, existing production
  env, /opt/rehearse/.releases/lfl206-5ee0d2f/compose.production.yaml and
  REHEARSE_IMAGE_TAG=lfl206-5ee0d2f. Run up -d --no-deps --no-build --wait
  app ask-miko-retention-scheduler. Retain 072 and all evidence. Recheck
  health, images, provider and protected routes.
