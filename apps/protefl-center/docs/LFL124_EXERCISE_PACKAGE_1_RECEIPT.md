# LFL-124 — TOEFL Exercise Package 1

Current status (2026-11-22): TOEFL Exercise Package 1 v1 is published and
deployed, and the owner reports that its reviews are complete and the package
is final (D056). The historical checkpoints below describe their state at the
time they were recorded. Classroom verification remains a separately tracked
evidence label. Owner requested full 1161 delivery on 2026-11-20; use the
candidate-facing title TOEFL Exercise Package 1.

## Durable inputs

- ConTEFL `private-evidence/2026-11-20-1161-full-takeout/`: all 40 Structure
  and 50 Reading captured pages, 25 Grammar B PNGs and five passage PNGs.
  ConTEFL cabinet r007/commit `645e4bb` records source hashes and retrieval.
- ConTEFL `artifacts/ConTEFL-listening-1161/`: native combined audio, assembly
  order manifest and local-STT JSON/SRT/VTT; cabinet r006 records hashes.
- Part B groups 31–34 / 35–37; C groups 38–41 / 42–45 / 46–50.
- New private reHEARse staging: `apps/protefl-center/private/contefl-1161-v1/`.
  No credentials or participant identifiers copied into extracted item JSON.

## Reusable extraction command (repository root)

```sh
python3 apps/protefl-center/scripts/extract-contefl-capture.py \
  --capture /absolute/path/to/ConTEFL/private-evidence/full-takeout \
  --output apps/protefl-center/private/contefl-1161-v1/text-extraction-r001.json
```

Requires Python 3 and BeautifulSoup (available in this workstation's system
Python). Input manifest uses r007 section/question/html/sha256/assets records.
The helper checks capture digests, bounded source paths, question table,
numbered prompts, original A–D order and complete 15/50 text counts. It excludes
identity/session fields by extracting only question rows. Output is private
staging, explicitly unreviewed; refuses overwrite and public output paths.
Structure B is flagged for exact image/text/underline transcription, never
silently substituted with blank or generated items. It cannot publish data.

## Actual work and verification

- Extracted all 15 Structure A prompts/options and 50 Reading prompts/options
  into mode-restricted `text-extraction-r001.json`. Exactly 25 unresolved image
  transcription entries remain. All Structure A sources contain a blank.
- Initial helper assumed font tags; Structure A uses plain table rows, so the
  initial extraction failed closed. Changed prompt extraction to question rows;
  actual 90-page takeout run then passed (15/50, 25 explicit image gaps).
- Inspected all 25 Grammar B source images as five contact sheets. Exact
  underlines and deliberate errors differ from what automatic grammar repair
  would produce. Text/token reconstruction remains pending, not accepted.
- Located a public Listening reference matching early audio anchors at
  https://www.scribd.com/document/497910396/Master-CU-Tep-I-Completed . The
  direct HTML request returned a shell without the transcript (anchor absent).
  Retained that negative result privately; do not treat it as usable source.
- Current Structure/Reading reference is the Practice Test G sequence, recorded
  by ConTEFL r003/r007. Secondary key tables need question/option comparison.
- No Listening choice capture/key acceptance, full transcript reconciliation,
  all-boundary listening review, passage line reconstruction, new-form scoring,
  database/browser acceptance or production operation has been performed here.

## Next implementation gates

1. Capture the 50 actual Listening choices through the authorized, bounded
   ConTEFL sequence, preserving session state and never submitting answers.
2. Retrieve matching transcript/key references; compare all options and audible
   cues. Preserve low-confidence STT disagreements, do not invent keys.
3. Reconstruct all 25 Grammar B sentences with exact token underline spans;
   transcribe all five passage images line for line and check line references.
4. Generate final runtime metadata/transcript/timing/manifest from reviewed
   private inputs, register a distinct version/code and additive resource seed.
5. Run package verification, pnpm check, real synthetic database/browser
   progression, full/section-only completion, repeat retakes and per-section
   reset matrix; all-item boundary audio acceptance is still required.
6. Deploy/publish only after these gates; verify exact runtime assets, protected
   audio/ranges and teacher/candidate delivery. Preserve current production
   assignments, attempts and shared PCT128 services.

Rollback of this extraction checkpoint is removal/revert of its helper/docs;
no database migration, source replacement or app change exists to roll back.
Unrelated dirty presentation/PDF outputs remain outside this work.

## Reconstruction and timing follow-up (2026-11-20)

Private inputs now include all 25 Grammar B sentences and their exact A–D
underline spans, transcribed by visual comparison with the captured images,
and all five Reading passages as 125 original source lines (27/16/27/29/26).
These are machine-compared transcriptions, not independent human acceptance.
Private reconstruction recipes are retained as
`transcribe-structure-images-r001.py` and `transcribe-reading-images-r001.py`.
Original deliberate errors remain, including Grammar Q16's “that than”.

`prepare-contefl-text.py` merges these with the 15/50 captured text items,
checks exact underlined-span/options agreement and complete numbering,
normalizes the displayed completion blank, and checks quoted Reading line
anchors. All 21 quoted line-reference questions pass, including Q30's two
separate quoted anchors. An initial greedy audit expression combined those two
anchors and falsely flagged Q30; the reusable checker now checks each quote.
Secondary Structure/Reading key tables (40/50) are parsed from the retained
matching Practice Test G reference; final key acceptance remains pending.

```sh
python3 apps/protefl-center/scripts/prepare-contefl-text.py \
  --staging apps/protefl-center/private/contefl-1161-v1 \
  --key-reference /absolute/path/to/ConTEFL/artifacts/online-sources-2026-11-20/practice-structure-toefl.html \
  --output apps/protefl-center/private/contefl-1161-v1/structured-text-r002.json
```

A private side-by-side comparison gallery is under `review-r001/index.html`.
Rendered browser inspection confirmed the initial reconstructed underline
items beside their source images. This is a private review gallery, not the
candidate UI; full responsive candidate acceptance remains pending.

### Decoded-sample audio map

The older archive manifest's summed file-header duration is 1930.943729s,
while its combined MP3 duration is 1930.209342s. Do not accumulate those header
durations into precise cue offsets. The new helper validates source bytes and
hashes, decodes each native clip into 44,100-Hz mono PCM, inserts exactly 12
seconds of PCM silence per item, and records sample offsets before encoding.
No source audio is overwritten and no TTS is used.

```sh
python3 apps/protefl-center/scripts/assemble-contefl-listening.py \
  --archive /absolute/path/to/ConTEFL/artifacts/ConTEFL-listening-1161 \
  --plan /absolute/path/to/ConTEFL/artifacts/ConTEFL-listening-1161/package-audio/ConTEFL-listening-1161-combined.manifest.json \
  --output-directory apps/protefl-center/private/contefl-1161-v1/sample-aligned-r001
```

Actual output: 85,123,864 PCM samples, 1930.246349s, all 50 item mappings,
five complete shared groups and 50 exact silence windows. Final MP3 full decode
and encoded-duration consistency checks passed. This is a deterministic
sample-clock map, not all-boundary audible acceptance. The WAV, MP3 and
`sample-alignment.json` remain private.

An explicitly unreviewed `teacher-transcript-ASR-draft-r001.json` maps the
cached STT text to 35 groups and 50 questions. It retains unassigned speakers
and warns about the cached-clock approximation. Fifteen question cues still
need correction (13–15, 21–25, 35–36, 41–42, 46, 48–49). It is not approved
for delivery or AI grounding. Do not silently promote it.

### Source-session block and authorized recovery probes

The source account is at internal item 141. Its Listening options page returns
four empty controls and no question content. The owner authorized the
SID-clearing method on 2026-11-20. A single empty-SID options request produced
question 1 but no package; it is not a valid 1161 capture. Fresh login with an
empty SID resumed the finished attempt and led to the end/logout form. No
answers were selected/submitted and no successful reset is claimed. The owner
is locating the previously working method; further SID requests are paused.
Raw probes remain under ConTEFL's protected takeout directory.

### Verification for this follow-up

- Real merge run: 40 Structure items, 50 Reading items, five passages and 90
  secondary-reference keys; 21 quoted line-anchor checks passed.
- Real assembly: 112 source entries hash/size checked, 50 sample-aligned items,
  full final MP3 decode passed. Python compilation and diff checks passed.
- Initial `pnpm check` could not find the pnpm executable; Corepack alone still
  failed the nested script call. A temporary `/tmp/rehearse-tools/pnpm` shim
  delegates to the existing `/usr/bin/corepack pnpm`, avoiding host installation.
  Full `pnpm check` passed through that shim: lint, TypeScript, 59 test files /
  241 tests and Next production build. This verifies the existing runtime plus
  repository checks; it does not accept the new private package.
- Database/browser completion/retake/reset tests for the new form and
  production publication/deployment have not run; missing Listening choices,
  keys and audible/transcript acceptance block that transition.

## Fresh-account capture unblocks Listening (2026-11-20)

The owner supplied another source account and confirmed the same entry code.
Its password was assumed to match its exam number, as in the original supplied
account; login succeeded. The normal login/Begin Test/timer sequence verified
1161 and captured all 50 original ordered Listening choices in 160 responses,
without selecting or submitting answers. Stop occurred on Q50's choice page.
No successful session-ID reset is claimed. The previously exhausted account
was not reset to obtain these choices.

Reusable source helper and method are now in ConTEFL commit `05e706c`:
`capture-listening-choices.py`,
`cabinet/methods/listening-choice-capture/r001.md`, and cabinet 1161 r008.
Raw evidence: ConTEFL
`private-evidence/2026-11-20-1161-listening-choices/`.
The normalized choice-only copy in this repository is private
`listening-choice-capture-r001.json`. Captured option A included the page's
question number/letter prefix; normalization removes that presentation prefix
while preserving choice text and order. Identity, credentials and SID are not
copied into item metadata.

Per-native-clip STT is now running over 50 original question clips and five
original shared passages, using the existing local-stt runner, cached small.en
model, CPU int8 and word timestamps. This avoids relying on approximate
word assignment from the older concatenated-track ASR. Its private directories
are `native-stt-input-r001/`, `native-stt-output-r001/` and
`native-stt-manifests-r001/`. Await successful completion and reconcile the
result before calling it accepted or using it for AI feedback.

## Native transcription complete and full private review bundle

The per-native-clip local-STT run completed successfully for all 55 inputs:
50 question clips and five shared dialogue/talk clips. None of the native
outputs carries a configured low-confidence quality flag. This does not make
ASR ground truth or replace source listening/correction.

`compile-contefl-review.py` validates every native transcript's source hash
against the sample-alignment register before assembling the complete private
bundle. The successful actual run produced 140 structured questions (50/40/50),
35 complete Listening contexts, 50 non-empty spoken-question cues and five
line-preserving Reading passages. Each Listening item carries original captured
choices, native clip text, group identity, source capture digest and timing.
The existing private Structure/Reading reference keys are retained; no missing
Listening key is generated or silently defaulted. Speaker attribution remains
unassigned in the draft rather than fabricated.

```sh
python3 apps/protefl-center/scripts/compile-contefl-review.py \
  --staging apps/protefl-center/private/contefl-1161-v1 \
  --output apps/protefl-center/private/contefl-1161-v1/full-review-r001.json
```

The compiler first rejected an incomplete STT set (17 clips still pending),
then passed after the local run finished. Python compilation, actual full-bundle
counts, all non-empty cues and 55 source-digest comparisons passed. Source JSON,
audio, reference captures, review gallery and transcripts remain ignored.

### Open release gate: Listening key

Online searches found an exact early-dialogue/selected B/C transcript match in
Master CU-Tep I, but no verified key covering the entire captured 50-item
Listening form. Its other test numbering/content cannot be assumed to match
all of 1161. Structure/Reading source/key matching must not be projected onto
Listening. The owner has been asked for the Listening key or authorization to
prepare an explicitly provisional audio/options-based teacher-review key.
No provisional key has been created or used for grading.

Until that decision/source and final source review are resolved, the package
is private and unregistered. New-form progression/retake/reset/browser tests,
publication and deployment remain pending. Existing production is untouched.
The original request remains in progress; this is an evidence checkpoint, not
a completion or release receipt.

## Owner-authorized provisional pilot key and supplied source

The owner explicitly authorized transcript/options-based draft Listening keys
and revision after the pilot. D052 records the bounded exception. A private
`listening-provisional-key-r001.json` now contains all 50 provisional letters,
the exact selected captured option, a transcript-grounded rationale, question
cue and group ID. It is not presented as a recovered publisher answer key.

The owner supplied https://www.scribd.com/document/740655412/LISTENING-final .
The search fetch returned a JavaScript challenge; normal browser viewing
succeeded. The six-page document's visible text layer corroborates Part A
Q1–30 choices, including Q16 hamburgers, Q21 conscientious work and Q30 almanac.
Its last page ends at Q30; no complete B/C or full-key coverage is claimed.
Use it only for matching content. A related “TOEFL Listening Test Answers” link
(315428643/Listening-2) was inspected and rejected: its Q1 and B/C topics are
different. Do not import that unrelated key based on its title.

Earlier missing-key publication blocks above describe the state before this
explicit authorization and are superseded for this pilot by D052. Remaining
technical gates still apply. No deployment has yet occurred.

## Pilot release candidate — 2026-11-20

Owner explicitly requested immediate live publication and will perform the pilot.
D052 authorizes the provisional Listening key; independent human listening and
classroom acceptance remain pending. Registered 50/40/50 items, five line-stable
Reading passages, exact Grammar B underline spans and 35 native audio contexts.
No fabricated scaled-score conversion: raw counts only. Native sample assembly
contains 50 exact 12-second response windows; duration 1930.246349 seconds.

Actual verification: full pnpm check passed (59 files, 242 tests, lint, types,
production build); package manifest verification passed; isolated PostgreSQL
journey passed full and all three standalone scopes, focused retries, immutable
results, whole retakes, reset idempotency and section reset result projections.
Fifteen HTTP checks passed including auth/scope denial, hidden Listening stems,
exact Grammar B chunks, Reading lines, pre-start media denial and authenticated
206 range delivery. Desktop browser checks verified original options, underlines,
all five passage line counts and native audio duration/playback. Browser group
checks were interrupted; mobile acceptance is not claimed.

A real section-only reset eligibility defect was fixed with a regression test;
historical root attempts retain compatibility. Private captures, keys staging,
ASR files, credentials and raw source images are excluded from Docker context.
Deployment outcome will be recorded separately after live verification.

Owner requested standard learner-facing presentation before publication: removed pilot/provisional wording from candidate directions. Internal key provenance, teacher review notes and D052 remain accurate. No live version had been published or attempted before this change. Manifest hashes regenerated.

## Live publication receipt — 2026-11-20 17:12 WIB

Deployed source `aa56e9166719205b36c770320db579c31e2fd68f` in PCT128,
release `/opt/rehearse/.releases/aa56e9166719205b36c770320db579c31e2fd68f`.
App image `rehearse-app:aa56e9166719205b36c770320db579c31e2fd68f`,
image digest `sha256:0123abeddcdb71e9bb9e04c30208a0bed248bd41e8b1e0ce779239b1eae5b09d`.
Production Compose validation and app/migrator builds passed. All 43 changed
release files passed transfer checksums. Existing release copied independently;
no active release files were overwritten. Private staging stayed excluded.

Protected database backup `/opt/rehearse/.backups/lfl124-before-046.dump`
passed pg_restore list validation. Only migration 046 was pending and applied.
Resource `toefl-exercise-package-1`, version 1, now published under the normal
title TOEFL Exercise Package 1. No accounts or assignments were seeded.
Only the app container was replaced. Before/after container ID comparison
confirmed unchanged reHEARse PostgreSQL, all Writing Analysis Studio services,
Consumer gateway/worker/API/database and the other running application.
No GitHub push or Cloudflare changes were made.

App health is healthy; LAN and public HTTPS `/api/health` returned ok.
Anonymous candidate access redirects (307) and resources API denies (401).
All 11 manifest-listed files present in the runner passed their SHA-256 checks;
required audio, question metadata and teacher transcript are present.
Additional source audit/README files need not be traced into the runner.
Authenticated range, progression, resets and retakes were checked locally,
not repeated using real production learners. The owner will conduct the pilot;
independent listening and classroom acceptance remain pending.

Teacher entry: https://rehearse.najala.org/test-center . Use the existing teacher
account and create an assignment/access code for TOEFL Exercise Package 1.
Candidates use the existing assignment/join workflow. No learner-facing pilot
label is added, per the owner's subsequent direction; internal D052/key source
notes remain intact. Audio is served by the authenticated diagnostic route;
this deployment does not add CDN/offload.

Rollback: retain the backup and both images; never restore the database or
change other projects to roll back an app. Once this package has live attempts,
retain a package-compatible build: the previous image lacks this descriptor.
Corrections must create a new immutable package/code rather than replacing
the published v1 key/content/timing or historical attempt pins.

## Owner final review confirmation — 2026-11-21

The owner confirms that TOEFL Exercise Package 1 v1 passed all reviews and is
final. The reported review evidence is the owner's manual check of the package
against the provided keys in the local archive. D056 supersedes the earlier
provisional-key status in D052; retain D052 only as provenance for the earlier
pilot authorization. This confirmation records the owner's review. It does not
add a separate classroom-verification event to the deployment receipt above.
