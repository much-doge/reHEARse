# Test package content and playback acceptance (LFL-123)

**MANDATORY ENTRYPOINT:** read
[`PACKAGE_UPLOAD_CONTRACT.md`](PACKAGE_UPLOAD_CONTRACT.md) first. This document
is the acceptance matrix; the contract owns the external audio-object rule,
recording rule and stop conditions.

Owner requirements recorded 2026-11-20. Use with `NEW_PACKAGE_CHECKLIST.md`
and `FULL_TEST_BOOTSTRAP.md` for every new form. Passing a structural importer
or package verifier does not satisfy these gates. Record results in the form's
receipt, including failed, pending and unsupported paths.

## 1. Local transcription and alignment

Use `/home/miko/Documents/playground/local-stt` and read its `AGENTS.md` and
`README.md` first. Its existing runner uses faster-whisper `small.en`, CPU
`int8`, word timestamps and confidence signals; `medium.en` and an independent
whisper.cpp cross-check are optional quality tools. Inspect the current config.
Do not send original recordings to an external STT service for this workflow.

Example from the local-stt directory, with explicit private output locations:

```sh
./scripts/transcribe.sh \
  --input /absolute/path/to/source-audio.mp3 \
  --config config/default.yaml \
  --output /absolute/path/to/ignored-package-staging/stt \
  --manifests /absolute/path/to/ignored-package-staging/stt-manifests
```

Replace placeholders before running; preserve source bytes. If dependencies
are missing, follow that workspace's installation instructions. This command
produces draft JSON/SRT/VTT and provenance; it is **not** a forced alignment
command for a supplied transcript. Reconcile its timestamped recognition with
the supplied/source script, then verify the resulting map against the original
recording. Preserve raw STT output, low-confidence flags, disagreements and
reviewed corrections separately. Never silently turn uncertain ASR into an
authoritative transcript. No synthetic/TTS replacement for missing speech.

For each original asset retain SHA-256, duration/codec, model/config, output
hashes and private evidence paths. Use milliseconds on the original audio
clock in application maps; STT emits seconds, so convert deliberately. If
processing clips, record the exact original start offset and convert clip-local
timestamps back to the original clock. Normalization must not remove or
compress silence without an explicit reversible time map. If assembling clips,
retain the assembly order, inserted pauses and source-to-final offsets.

Create and check a boundary register containing:

- section directions, sample/example spans and Part A/B/C transitions;
- each complete short exchange and its spoken question in Part A;
- each complete Part B conversation and Part C talk, its question range and
  shared context start/end, plus each dependent spoken-question start/end;
- each response-window start/end, observed duration and exception; and
- the section's actual end, excluding unrelated trailing/landing-page media.

Listen to **every** mapped item and group boundary, using the same asset used
by the browser. Check speech starts and ends are intact, no prompt/context is
missing, and no preceding answer window, sample or unrelated talk is included.
Record reviewed start/end offsets, any residual timing uncertainty, reviewer,
date and corrections. Quiet-window detection and representative anchors alone
are insufficient. Unresolved clipping, wrong context or cumulative drift blocks
content acceptance. Do not label an automated map perfectly aligned.

Audio delivery is part of this gate: the bytes must live in the external
object store declared by `listeningAudioObject`, not in the app image, and the
object must return the declared SHA-256 and byte count. The current bucket is
public-read and unlisted by explicit owner approval (D073); do not describe it
as private.

## 2. Per-question transcript for teacher and future AI use

Every Listening question needs stable package/version, item and group mapping,
reviewed speaker/context text, and its spoken-question cue. Part A carries the
whole exchange. Every Part B/C question links to the complete associated
conversation/talk as well as its individual cue; a question fragment alone is
insufficient context. Record script provenance and uncertain wording.

Use the existing `teacher-listening-transcript.v1` shape and LFL-115 generator/
coverage checks. Keep word timestamps, confidence and correction evidence in
private alignment sidecars where the runtime schema has no fields. Do not
invent unsupported fields or claim they are consumed by the application.

Verify each item's transcript, group and timing references agree. Teacher
review must open the correct context for first, middle and last questions of
every group. Future AI work must resolve the pinned question/version and use
its relevant reviewed context; preserve source uncertainty and learner/speaker
identity. This requirement makes the package usable for AI grounding; it does
not enable a new feedback feature. Current teacher Ask Clippy boundaries
remain governed by D050/D051. Transcripts stay out of pre-review candidate
payloads and public assets.

## 3. Source-faithful cleanup and reconstruction

Sanitize extraction/OCR artifacts against the source. Preserve tested wording,
option order, punctuation and intentional errors. Do not improve grammar in a
Structure error-identification item or rewrite a distractor to sound natural.
Every discrepancy needs a source comparison and recorded resolution.

- Structure A: the exact omitted span is one explicit blank; sentence and all
  A–D options must reconstruct the original item.
- Structure B: exact underlined word/phrase boundaries, letters and surrounding
  text must match the source; inspect the rendered interaction, not just JSON.
- Reading: reconstruct the passage **line for line and text for text**, including
  paragraph order, line boundaries/numbers, punctuation, referents and emphasis
  where meaningful. Verify every line-reference question against its cited
  source line/range. Responsive layout and zoom must preserve those references;
  overflowing long source lines must not be renumbered as newly wrapped lines.
  Follow the established LFL-099 line-geometry behavior.
- All sections: complete directions, questions and original A–D choices; no OCR
  debris, missing symbols, duplicated item numbers, fabricated fillers or page
  images masquerading as editable content. Listening prompt visibility follows
  the teacher's pinned setting; do not expose scripts to make answering easier.
- Keys/conversion: reconcile with the exact form. Source-backed ranges remain
  authoritative. When the descriptor explicitly selects the approved Volume 1
  Practice Test A crosswalk, label fallback values as estimates and verify
  every integer raw score from zero through the supported section maximum.
  Do not apply the standard crosswalk to incompatible counts/scoring, and do
  not infer a key from what a model thinks is plausible.

Compare source and rendered content item by item, all passage lines and every
underline. Check desktop/mobile, passage zoom/scroll and line-reference items.
Record missing human/content review explicitly rather than marking it passed.

## 4. Playback and persisted journey matrix

Use synthetic accounts/data and the final package in the actual application.
For each supported section, verify these paths and retain sanitized evidence:

| Path | Required observation |
|---|---|
| Whole-section playback | Correct directions/part transitions; ordered items; correct response windows and section end; examples never treated as scored questions |
| Direct item playback | Exact full Part A exchange plus cue; no clipped first/last words or wrong preceding audio |
| Direct B/C group playback | Complete correct conversation/talk and associated questions; first/middle/last direct question entry retains the required group context |
| Focused retake group rule | One shared context per Part B/C group on the first selected item; later selected items in the same group play only their spoken prompt. Never restart the dialogue for each wrong item. If the first selected item is not the group's first question, record that earlier unselected prompts may fall inside the context clip. |
| Autoplay and click modes | Teacher-pinned mode honored, active item follows its cue, answer windows/gates match the map |
| Refresh/tab suspension/resume | Position and current group restore without skipped context, duplicated submissions, unlocked passed questions or lost saved answers; recovery grace remains bounded |
| Full and section-only completion | Real saved answers reach the completed result and authorized review, including absent score conversion; no fully answered attempt stranded in progress |
| Learner retake | Full retake is separate; focused section retry selects only incorrect/omitted items from the applicable latest completed review, preserves B/C context and saves its own result; test a second focused retry and the zero-missed state |
| Teacher section reset | For each supported section of full and section-only assignments, reset creates a separate child; learner sees/opens the intended queued reset, completes it and returns to the effective result; parent evidence stays unchanged |
| Reset conflicts and history | Multiple independent section resets remain selectable; duplicate requests do not create conflicting children; active retake/reset conflicts and completion history follow existing policy |
| Access/privacy | Wrong actor/role/assignment/scope and pre-review access denied, including transcript/key/media; settings and historical hashes stay pinned |

Use LFL-095/096, LFL-102–109, LFL-112 and LFL-114/118 as regression references.
Do not assume a full-form path proves a Listening-only or other section-only
path. If a requested section/group playback control is missing, record and
implement that gap under its own Work ID; metadata alone is not a working
control. Retain database/API and authenticated browser evidence separately.

## Evidence required before calling the new package ready

Extend the package receipt with private STT/alignment paths, source/audio and
output hashes, transcript coverage, all-boundary listening review, item/line/
underline review, and each applicable journey-matrix result. Name the exact
source commit, runtime artifact and verification environment. Run `pnpm check`
and relevant database/browser checks for implementation changes. A pending
required gate means package acceptance is pending. No historical package or
student attempt may be silently replaced to satisfy a check.
