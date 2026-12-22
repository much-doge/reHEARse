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

- each section and part's dedicated directions, sample/example spans,
  Part A/B/C transitions, and closing state;
- each complete short exchange and its spoken question in Part A;
- each complete Part B conversation and Part C talk, its question range and
  shared context start/end, plus each dependent spoken-question start/end;
- each response-window start/end, exact observed duration and exception; and
- the section's actual end, excluding unrelated trailing/landing-page media.

Listen to **every** mapped item, group, directions, sample, transition,
answer-window and closing boundary, using the same asset used by the browser.
Check speech starts and ends are intact, no prompt/context is missing, and no
preceding answer window, sample or unrelated talk is included.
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
| Whole-section playback | Exact package-derived question count and boundaries (Part C may start at Q38 or Q39); dedicated section/part directions, samples, transitions and closing; no active question/countdown during non-question states; correct response windows and section end |
| Direct item playback | Exact verified cue, including complete Part A exchange; no clipped words, estimated offset, or unrelated preceding/following audio |
| Direct B/C group playback | Complete shared context exactly once, then each selected question's own exact cue; no unselected prompt becomes active or is exposed |
| Focused retake group rule | One shared context per Part B/C group on its first selected item; later selected items in that group play only their spoken prompt. Sparse subsets never expose or activate an unselected prompt. |
| Autoplay and click modes | Teacher-pinned mode honored; click mode stops after the selected question/window and stays stopped until explicit replay; no implicit advance or restart |
| Refresh/tab suspension/resume | One persisted authoritative timeline restores exact question, group, clock position, mode, and stopped/playing state, without skipped context, duplicated submissions, unlocked questions, or lost answers |
| Full and section-only completion | Real saved answers reach the completed result and authorized review, including absent score conversion; no fully answered attempt stranded in progress |
| Learner retake | Full retake is separate; focused section retry selects only incorrect/omitted items from the applicable latest completed review, preserves B/C context and saves its own result; test a second focused retry and the zero-missed state |
| Teacher section reset | For each supported section of full and section-only assignments, reset creates a separate child; learner sees/opens the intended queued reset, completes it and returns to the effective result; parent evidence stays unchanged |
| Reset conflicts and history | Multiple independent section resets remain selectable; duplicate requests do not create conflicting children; active retake/reset conflicts and completion history follow existing policy |
| Access/privacy | Wrong actor/role/assignment/scope and pre-review access denied, including transcript/key/media; settings and historical hashes stay pinned |

For each selected subset, record the expected and observed ordered media
intervals and visible states, including spoken numbers. For a group 31–34
with only 32 and 34 selected, require the passage, prompt 32, its answer
window, prompt 34 and its answer window. Reject any sound from 31 or 33.
During the passage preview only the eligible cards. In click mode test both
prompt-only and explicit passage-plus-prompt. Wait beyond the last checkpoint
and verify silence until another intentional click. Test slow checkpoint
responses, a suspended tab, and recovery on either side of a seek.

Run exhaustive automated coverage over every subset within each B/C group,
including empty, singleton, sparse, contiguous, first/middle/last, and
cross-group selections; assert exact selected prompts, context-once behavior,
non-question states, click-stop/replay, and exact recovery. This automation is
necessary and insufficient: a qualified human must listen to every boundary on
the browser asset, and a reviewer must exercise the authenticated UX with the
appropriate role on desktop and narrow layouts. The author, implementer, and
automation cannot self-accept these gates. Missing human listening or reviewer
UX evidence leaves package acceptance pending, regardless of test results.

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

### Local playback worksheet for LFL-199

From the repository root, run `node --import tsx scripts/listening-review.ts`
with the approved local assets. Open `.secrets/listening-review/index.html`
in a local browser. Do not publish the worksheet or expose its directory.
The generator verifies the declared size and digest of each recording and
resolves the registered timing policy. Compare the delivered object's digest
separately. One point can represent several labels at the same millisecond.

Enter reviewer initials. Play each cut with its surrounding speech and use
the full recording for context. Inspect every label, including both sides
of a transition. Confirm only when the complete utterance and adjoining
window are intact. Otherwise flag the issue and record a corrected source
offset if known, plus the uncertainty or evidence. A missing cue must be
reported even if it has no point on the supplied map. Follow the complete
recording and the package register, including unmapped narration.

Export JSON before closing and retain it with private review evidence.
Local browser storage is best effort. The export binds entries to media,
map and point-list digests and omits audio and file paths. Reviewer initials,
notes and corrections are private. A new policy requires review of the
corresponding boundary list. Unreviewed or flagged cuts, missing boundaries,
and missing independent UX evidence block sign-off. The worksheet does not
publish content or automatically approve any gate.

For the six existing LFL-199 recordings only, see the dated owner exception
under D074 in `../../../docs/DECISIONS.md`. Personal owner review remains
pending. The worksheet's retake preview defaults to Q32. Use the short jump
to hear the end of the conversation followed by only the selected prompt.
The full-context and prompt-only controls use the same ordered intervals as
the application. They do not record reviewer judgments or run an attempt.
