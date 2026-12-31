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
