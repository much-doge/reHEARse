# Test Center package upload and delivery contract

Status: **mandatory** for every new or changed Test Center package.
Owner-approved: 2026-12-13.
Work ID: LFL-186.

This is the single entry point for uploading questions to the ProTEFL Test
Center. It consolidates the intake checklist, bootstrap guide, acceptance gates,
listening playback rules and object-storage rule into one executable contract.
The detailed documents remain evidence and reference; if they conflict with this
contract, this contract wins for package work.

An agent that cannot satisfy a gate must stop and record the gate as pending. It
must never declare a package ready, published or deployed from a partial pass.

## 1. One meaning of "upload"

"Upload" is four separate acts. Never use the word to skip one of them.

| Term | Meaning | Does it make the test visible to a candidate? |
|---|---|---|
| **Package build** | Create the immutable package directory and editable metadata. | No |
| **Registration** | Add the descriptor, loader wiring and tests, so the app can resolve the package code. | No |
| **Publication** | Add or advance the database resource/version status. | Yes, to the authenticated catalogue |
| **Assignment** | Create an invite/assignment for named candidates. | Yes, to those candidates |

A package is not published because its files are committed. Publication does not
create assignments. An assignment does not change package content.

## 2. Non-negotiable rules

### C-01 — Authority and source

- Claim a Work ID in `docs/CHANGE_LEDGER.md` before editing.
- Read the shared controls, this repository's `AGENTS.md`,
  `apps/protefl-center/AGENTS.md`, `docs/PROJECT_CONTROL.md`, the active Work ID,
  the relevant receipts, and this contract.
- Confirm the owner authorized this exact source, form and delivery. A URL,
  a previous book approval or a prior package does not authorize a new form.
- Keep source PDFs, page renders, keys, transcripts, attempts and learner data
  inside the private Test Center boundary. Never put them in a public asset,
  candidate payload, log or unrelated learning history.

### C-02 — New form versus revision

- A new form gets a new package code, directory and version. Never repurpose a
  Listening-only checkpoint, a draft code or an existing published directory.
- A correction to an existing package is an append-only immutable revision of
  the same learner-facing package (D072). Advance the publication pointer; do
  not create a duplicate catalogue resource and do not reassign learners.
- Existing attempts stay pinned to their content/key/score/timing hashes.
  Verify both paths: existing learner access and historical attempt resolution.

### C-03 — Structured, editable content only

The candidate app is a test interface, not a PDF or image viewer. Every item
must be real structured content:

- complete prompt, four separate A-D options, item number and section/part;
- Structure A: explicit blank at the exact omitted span;
- Structure B: exact underlined word/phrase boundaries;
- Reading: passage line for line, with paragraph and line-number references;
- complete directions for each section and Structure part.

Page images may be private source-check evidence. They must never be candidate
content. Do not use an image, OCR dump or page-text paste to fill a gap.

### C-04 — Source-faithful fidelity

Preserve source wording, option order, punctuation, intentional errors,
underlines, passage line boundaries, referents and emphasis. Do not improve
grammar in a written-expression item or rewrite a distractor. Every difference
from the source needs a recorded comparison and resolution.

### C-05 — Keys, scoring and disclosure

- Keys and score tables are server-only until the attempt's permitted review
  state. Never expose them in a candidate payload before review.
- Use the exact form's source-backed score conversion. If the exact form has no
  value for a raw score, use only the descriptor's approved compatible fallback
  and label every fallback result as an estimate.
- Verify every integer raw score from zero through the supported section
  maximum. A package with nonstandard counts or scoring needs a separately
  reviewed policy.
- A key is not accepted because a model or OCR says it is plausible. Human
  source review remains a required gate.

### C-06 — Listening timing, transcript and retake

Every Listening form needs a reviewed timing map and teacher transcript:

- Use the same audio asset the browser uses. Keep the original bytes, codec,
  duration and SHA-256.
- Reconcile local STT with the supplied/source script. Raw STT is a locating
  aid, not an authoritative transcript. Record low-confidence flags,
  disagreements and reviewed corrections privately.
- Use milliseconds on the original audio clock. Record clip offsets if clips
  are assembled; preserve silence or provide a reversible time map.
- Derive the complete question set and every section, part, directions, sample,
  transition, answer-window, and closing boundary from the exact package. Part C
  starts at Q39 on Volume 1 A and May 2005, Q38 on Volume 3 A/B and Exercise
  1/2. All six forms have 50 items. Never infer part starts from the count.
- Record each spoken-question cue at its exact verified position on the original
  audio clock. Estimates, nominal offsets, representative anchors, silence
  detection, and automated alignment cannot establish a cue or pass a boundary.
- Listen to every question, group, directions, sample, transition, answer-window,
  and closing boundary. A pending human review blocks acceptance.
- Expose only questions in the attempt’s selected set. A question hidden by the
  teacher-pinned visibility setting remains hidden; playback must not make an
  unselected prompt active or visible.
- In click-per-question mode, stop at the end of the selected cue/response
  window and wait for an explicit replay action. Do not advance into another
  question or restart audio on its own.
- Give every section and part dedicated directions, a sample when present in
  the package, explicit transitions, and a closing state. Directions, samples,
  transitions, and closing have no active question or answer countdown.
- Persist one authoritative playback timeline for the attempt. Recovery restores
  its exact question, group, clock position, playback mode, and stopped/playing
  state; do not reconstruct it from a second clock, client guess, or approximate
  elapsed time.

Map fields:

```text
question, groupId, groupType (question|conversation|talk),
contextStartMs, sharedEndMs, questionAudioStartMs, spokenQuestionClipStartMs,
questionAudioEndMs, answerWindowStartMs, answerWindowEndMs
```

Rules:

- `contextStartMs` is the shared conversation/talk start.
- `spokenQuestionClipStartMs` is the individual spoken prompt start. Use it when
  `questionAudioStartMs` equals `contextStartMs` for a Part B/C item.
- Play the whole Part A exchange. For B/C, bound the shared passage before
  the first number cue. Join it to the selected prompt by a seek across
  skipped prompts. A missing individual boundary blocks acceptance.
- In focused autoplay the first selected item in a group plays from `contextStartMs`; later selected
  items in the same group play only their own prompt. The shared dialogue/talk
  is never restarted for each wrong item.
- This applies on both sides: the client (`listeningPlaybackStartMs`) and the
  server (`advancePlayback`). A fix on one side is incomplete.
- The shared context is played exactly once for the selected group's first
  question, while no unselected prompt becomes active or is exposed. A package
  boundary must split context from spoken-question cues precisely enough to
  preserve this rule for sparse selections.

### C-07 — Audio lives outside the server image

This is mandatory for every package with a Listening section:

- `apps/protefl-center/content/*/source/*.{mp3,m4a,ogg,wav}` is excluded from
  the Docker image. A package that only declares `files.listeningAudio` will
  pass structural checks and serve silence or 404. That is a failed upload.
- Every Listening descriptor must declare `listeningAudioObject` with:
  - `storageKey` matching
    `rehearse/media/test-center/<32-lowercase-hex-token>/<filename>`;
  - `sha256` of the exact audio bytes;
  - `sizeBytes`.
- Upload the exact bytes to the configured object store outside the app server.
  The app authenticates the candidate and redirects to the media URL; audio
  bytes must not travel from the app image or the app host's listening socket.
- `files.listeningAudio` and its manifest hash stay unchanged so
  `integrity.contentHash` and pinned attempts remain valid.
- Verify the remote object with
  `pnpm package:audio-object -- --key <storageKey> --sha256 <sha256> --bytes <sizeBytes>`
  from an environment with the approved object-store credentials. Verify the
  same hash and size from inside the running app before calling the package
  ready.
- **Approved trade-off, for now:** Test Center audio uses the public-read,
  unlisted `najala-dumpster` bucket; the storage key is the only access
  control. This is not a private bucket. The owner approved this temporary
  trade-off on 2026-12-13 (D073). Never describe it as private, never publish a
  key or URL, and revisit before claiming protected delivery.

### C-08 — Registration, routing and access

- Register the package explicitly in
  `apps/protefl-center/src/application/diagnostic-package.ts`: code, directory,
  candidate path, supported sections/counts, every file path, private source
  exclusions and result versions.
- Add loader/scoring tests and update the enumerated package-code expectation.
- Deny by default at server boundaries: sign-in, role, assignment, resource
  visibility, scope, attempt ownership, section, question and review state.
- Teacher transcripts, keys and score tables stay out of pre-review candidate
  payloads. Teacher review is authenticated teacher/admin only.
- Do not create or modify real learner attempts to prove a path. Use synthetic
  accounts for destructive or complete journeys.

### C-09 — Publication and deployment are separate

1. Register and verify under a draft/hidden status.
2. Publish with an additive migration only after all content/audio/browser gates
   that can be run have passed. Publication creates the resource; it does not
   create assignments.
3. Deploy a named image from a clean release tree. Take and validate a protected
   database backup before applying a migration.
4. Verify the exact migration head, resource code/version/status, unchanged
   historical attempts/results, image content, health and public authentication
   redirects.
5. Keep the prior image for rollback. Do not re-bootstrap accounts, restart
   unrelated services or recreate PostgreSQL.

### C-10 — Verification is a gate, not a narrative

Run at least:

```sh
pnpm package:check -- apps/protefl-center/content/<new-package-directory>
pnpm package:audio-object -- --key <storageKey> --sha256 <sha256> --bytes <sizeBytes>
pnpm check
```

`pnpm check` is the repository gate. `package:check` is the package-specific
structural gate; `package:audio-object` is the live object gate. The package
verifier alone does not prove source permission, semantic key correctness,
transcript coverage, audible alignment, rendering or delivery.

Also run the package-specific tests and the authenticated browser/playback
matrix in `PACKAGE_ACCEPTANCE.md`. A green build is not a deployed or classroom
verification.

### C-11 — Every development is recorded

No repository change is complete without a record. The full routing rule is in
`docs/RECORDING_CONTRACT.md`. Minimum for package work:

- `docs/CHANGE_LEDGER.md`: Work ID, status, summary, evidence and gaps;
- a package or deployment receipt under `docs/` with source, hashes, checks,
  human gates, rollback and exact artifact;
- `docs/DECISIONS.md` when a durable or surprising choice was made;
- `GLOSSARY.md` / `docs/NAMING_DICTIONARY.md` when domain terms or identifiers
  change;
- `docs/CONTINUATION.md` when the current release, registered package or
  baseline changes;
- regenerate `docs/NAMING_INVENTORY.tsv` after identifier changes;
- a coherent commit with `type(scope): outcome`, naming the Work ID in the body.

If a change cannot be recorded or committed, stop and report the exact blocker.
Do not present an unrecorded working tree as complete.

## 3. Mandatory sequence

### Gate 0 — Authority and record

- Claim the next unused LFL Work ID.
- Read this contract and the controls named in C-01.
- Record source authorization and the private source location.

### Gate 1 — Intake and immutable staging

- Identify form, sections, recording, transcript, options, key, score table and
  page map. Do not infer a form from a filename.
- Stage in ignored `apps/protefl-center/private/`; confirm with
  `git check-ignore <file>`. Hash originals and preserve them.
- Choose a new code/directory/version, or the D072 revision path for a
  correction.

### Gate 2 — Build structured content

- Produce questions, directions, key, score conversion, page index, manifest
  and descriptor.
- Run `pnpm package:check -- <directory>` and fix every finding before wiring.
- Refresh the manifest with `pnpm package:manifest -- --write <directory>` only
  before publication and only after the content is final.

### Gate 3 — Listening evidence

- Run local STT, reconcile against the source script and preserve private
  evidence.
- Build the timing map, transcript and boundary register.
- Review every item/group boundary audibly. Mark human review pending until it
  is actually done.
- Apply C-06 on client and server.

### Gate 4 — External audio object

- Upload the exact audio bytes outside the app server.
- Set `listeningAudioObject` and verify remote hash/size with
  `pnpm package:audio-object`.
- Verify the object from inside the running app before deployment acceptance.

### Gate 5 — Register and wire

- Add the descriptor, loader wiring, tests and package-code expectation.
- Build the image and confirm the runner contains the package metadata and not
  the raw audio.
- Check that the candidate payload contains no keys or score table before
  review.

### Gate 6 — Verify

- `pnpm package:check -- <directory>`
- `pnpm package:audio-object -- ...`
- `pnpm check`
- package-specific tests
- authenticated browser journeys from the matrix (desktop and narrow)
- retake/reset matrix, including a second focused retry and zero-missed state
- access/privacy denials: signed-out, wrong role, unassigned, hidden, wrong
  scope, pre-review

### Gate 7 — Publish

- Additive draft registration, then a separate publication migration after the
  gates.
- Verify the resource code/version/status and no duplicate catalogue entry.
- Do not create assignments unless the owner asked for an assignment.

### Gate 8 — Deploy and close

- Back up, build the named image, apply the migration, switch only the app
  service, verify health/auth/public paths and the audio object.
- Record the image digest, migration head, resource status, exact checks,
  pending human gates and rollback.
- Update the ledger and continuation.

## 4. Agent and owner responsibilities

| Gate | Agent can execute | Owner/human must execute or approve |
|---|---|---|
| Source authorization | Record only | Approve exact source/form |
| Structured extraction | Yes | Spot-check disputed items |
| Manifest/verifier/tests | Yes | Review failures and scope |
| Timing map/STT | Build and measure | Listen to all boundaries |
| Answer key | Cross-check against source | Accept semantic correctness |
| Audio object upload | Yes, with credentials | Approve bucket/trade-off |
| Registration/publication | Yes, after gates | Approve publication |
| Deployment | Yes, after authorization | Accept deployed state |
| Candidate/classroom journey | Synthetic fixtures | Real teacher/learner acceptance |

An agent may not convert an owner gate into a pass. Record it as `pending` with
the evidence that is missing.

## 5. Stop conditions

Stop and do not publish if any of these is true:

- source authorization or exact form is unclear;
- a question, option, blank, underline or passage line is unresolved;
- a key or score range is guessed or unsupported;
- the transcript group is incomplete or the audio object hash/size differs;
- the timing map has an unresolved boundary, clipping or cumulative drift;
- the package uses bundled audio or has no `listeningAudioObject`;
- the candidate payload exposes keys, score table, transcript or source files;
- the authenticated playback/retake/reset journey is unverified and the owner
  has not explicitly accepted the pending state;
- the change has no Work ID, ledger row or receipt;
- the deploy target or migration is not the intended one.

## 6. Current package registry

The descriptor is the source of truth; this table is an orientation, not a
second registry. Regenerate the authoritative code list from
`diagnosticPackageCodes()` and run the contract test after any change.

| Code | Directory | Sections / counts | Audio object |
|---|---|---|---|
| `toefl-exercise-package-2-v3` | `toefl-exercise-package-2-v3` | 50/40/50 | required |
| `toefl-exercise-package-2-reviewed` | `toefl-exercise-package-2-reviewed-v2` | 50/40/50 | required |
| `toefl-exercise-package-2` | `toefl-exercise-package-2-v1` | 50/40/50 | required |
| `toefl-exercise-package-1` | `toefl-exercise-package-1-v1` | 50/40/50 | required |
| `ets-volume1-practice-test-a` | `ets-volume1-practice-test-a-v1` | 50/40/50 | required |
| `ets-volume3-practice-test-a` | `ets-volume3-practice-test-a-v1` | 50/40/50 | required |
| `ets-volume3-practice-test-b` | `ets-volume3-practice-test-b-v1` | 50/40/50 | required |
| `ets-toefl-pbt-2005-05-listening` | `ets-toefl-pbt-2005-05-listening-v1` | 50 only | required |

## 7. Reference documents

- `apps/protefl-center/docs/NEW_PACKAGE_CHECKLIST.md` — intake detail.
- `apps/protefl-center/docs/FULL_TEST_BOOTSTRAP.md` — structural bootstrap.
- `apps/protefl-center/docs/PACKAGE_ACCEPTANCE.md` — content/playback matrix.
- `docs/RECORDING_CONTRACT.md` — recording and handoff routing.
- `docs/DECISIONS.md` D071 and D073 — audio delivery and approved trade-off.
- `docs/DEPLOYMENT.md` — deployment procedure.
- `references/listening-playback.md` in the `rehearse-test-center` skill —
  implementation detail; this contract is authoritative for repo work.
