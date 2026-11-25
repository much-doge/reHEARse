# LFL-162 — TOEFL Exercise Package 2 validity and release review

Status: deployed and owner-authorized for PCT128 teacher testing; classroom verification pending

Date: 2026-11-26

## Authorized outcome

Review all recovered and reconstructed TOEFL Exercise Package 2 content against
the package transcript, questions, ordered choices, answer key, source lineage,
distractor quality and intended difficulty. Preserve the deployed v1 package and
all attempt evidence. Publish any accepted correction as a separate immutable
package revision and deploy it to PCT128 only after the applicable package gates
pass.

The owner expressly authorized review and correction of the transcript-grounded
Listening Part A items and requested PCT128 deployment. That authorization does
not convert reconstructed distractors into historical source choices or supply
empirical item statistics.

## Governing distinction

This review distinguishes:

- **source-faithful content**: wording, ordered choices and key recovered from a
  matching source copy;
- **source-matched dialogue**: the exchange and spoken cue match, but the printed
  ordered choices remain unavailable;
- **transcript-grounded reconstruction**: one answer and three distractors were
  authored from the package audio/transcript;
- **intended difficulty**: an editorial judgment based on inference depth and
  distractor plausibility; and
- **empirical validity**: item difficulty, discrimination and reliability based
  on representative response data. No empirical validation dataset is present.

A reviewed practice package may use transparently labelled reconstruction under
the owner's direction. It must not be represented as a source-faithful historical
form or a psychometrically validated TOEFL instrument.

## Fresh structural observations

The v1 package verifier passes with 50 Listening, 40 Structure and 50 Reading
items. The Listening audio is 2,000.407098 seconds / 32,007,775 bytes. The teacher
transcript covers 50 unique question numbers from 1 through 50. These structural
results do not establish semantic correctness, audibility or source fidelity.

Answer-position distribution in v1 is:

| Scope | A | B | C | D |
|---|---:|---:|---:|---:|
| Listening 1–30 | 8 | 12 | 9 | 1 |
| Listening 31–50 | 5 | 5 | 6 | 4 |
| Listening 1–50 | 13 | 17 | 15 | 5 |
| Structure 1–40 | 9 | 11 | 9 | 11 |
| Reading 1–50 | 13 | 12 | 15 | 10 |

The Part A distribution is a release-blocking construction defect. One D key in
30 reconstructed items is not a credible natural distribution and can create a
test-wise answer-position cue. Reordering choices merely to balance letters is
also insufficient: each reordered distractor must remain coherent with the
spoken question and transcript.

## Listening 1–30 source review

Complete historical ordered choices have currently been recovered for package
items 4, 6, 26, 29 and 30. Exact historical dialogue/source positions without a
complete printed choice set have been identified for items 1, 5, 8, 9, 13, 17,
21 and 25. The other seventeen items remain transcript-grounded reconstructions.

The recovered sets establish these material corrections:

| Package item | v1 key | recovered key | Finding |
|---:|:---:|:---:|---|
| 4 | B | A | Original option order was not preserved. The response meaning is attendance after work; speaker/pronoun assignment must be confirmed from audio before importing the recovered wording. |
| 6 | A | D | The answer meaning is unchanged: the speaker will pay for lunch. The letter differs because v1 reordered the choices. |
| 26 | C | D | The answer meaning is unchanged: Mary could not attend because she was ill. The letter differs because v1 reordered the choices. |
| 29 | A | A | Correct meaning and letter agree; v1 distractors are not the recovered historical distractors. |
| 30 | B | C | The recovered set asks whether Paul has finished preparing his presentation. V1 paraphrases the same problem but does not preserve the printed choice set or order. |

No evidence currently proves a wrong answer *meaning* among these five. The
defect is source fidelity and option order, not automatically semantic scoring.

## Reconstructed-item quality review

Every v1 Part A key is supported by its associated transcript, but several
distractor sets do not yet meet the requested editorial standard:

- Q1 and Q9 contain extreme or weakly motivated alternatives rather than four
  comparably plausible interpretations.
- Q3 has only one transcript-grounded interpretation and three weak actions or
  claims that neither speaker suggests.
- Q7 is ambiguous in emphasis: the salesperson will check for blue, but the
  final move also proposes white. The spoken question must determine which
  implication is tested; the current authored stem may not reproduce that cue.
- Q11 includes alternatives about cleaning and location that are not competitive
  interpretations of “I would never have noticed.”
- Q16 includes a speculative future-restock alternative unsupported by the
  exchange.
- Q24 correctly infers shrinkage risk, but “buy a larger size” is more specific
  than the spoken response. A source cue or carefully bounded implication is
  needed to keep one unambiguously best answer.
- Q27 includes an implausible home-delivery distractor that is too easy to
  eliminate.
- Q30 must use the recovered printed set rather than the v1 authored set.

Other reconstructed sets are semantically coherent but still lack evidence that
their wording, order or difficulty matches the historical source. They remain
practice content, not recovered source content.

## Topic-similar candidate review

Loose matches for grand-opening sales, postal services, blue shirts, coffee
spills, public speaking, historical novels, wrong bus stops, cotton shirts,
reserve articles and stew were reviewed. They are phrase or topic collisions,
not matching historical choice pages. A later school-listening adaptation of
Q30 changes engineering to economics and adds advice to consult a professor;
it is downstream adaptation evidence, not the original choice source. None of
these loose candidates is accepted as an original A–D set.

## Grammar and Reading state

Grammar and Reading are structurally complete and their key-position
distributions are not anomalous. LFL-161 records Grammar 1–15 as a boundary
reconstruction from the October 2003 form, Grammar 16–40 as local source-image
transcription, and Reading as five source-matched blocks. The owner accepted
those recovered sections as already reviewed and narrowed LFL-162 to Listening
Part A. They are carried into v2 unchanged and their accepted LFL-161 provenance
remains applicable.

## Owner scope correction and reviewed edition

The owner confirmed that the previously recovered Grammar and Reading are
accepted and narrowed LFL-162 to Listening Part A. The immutable reviewed
package is `content/toefl-exercise-package-2-reviewed-v2/`, public code
`toefl-exercise-package-2-reviewed`, version 2. V1 remains unchanged.

Listening Part A changes are limited to:

- recovered ordered choice sets and keys for Q4, Q6, Q26, Q29 and Q30;
- improved transcript-grounded distractors for Q1, Q3, Q7, Q9, Q11, Q13,
  Q16, Q24 and Q27; and
- explicit teacher provenance that distinguishes recovered choices from
  reconstructed practice content and disclaims empirical calibration.

Every revised stem matches the spoken cue in the local per-question STT. Q7
now preserves both discourse moves: the salesperson will check for blue and is
offering white as an alternative. Q24 now says to consider a size that allows
for shrinkage, avoiding the stronger unsupported claim that the candidate must
buy a specific larger size.

The final Part A answer-position distribution is A/B/C/D = 8/8/7/7. The
distribution is protected by a catalogue test, together with the five recovered
keys and representative recovered answer text. Balance is treated as a leakage
guard, not as evidence of empirical difficulty.

Grammar, Reading and Listening Q31–50 compare equal between v1 and the reviewed
package after canonical JSON extraction. The Listening audio SHA-256 remains
`d9bb7ded6b4b3bcaf4061c56764de8e9d47e79cb00bdf103d0cb4147bee26082`.

Migration 056 publishes the reviewed code/version and changes v1 from
`published` to `hidden` only when it is currently published. Existing v1
assignments and attempts remain reachable under the established hidden-resource
rule and retain their pinned package evidence.

## Acceptance decision before deployment

The content defect identified at the first checkpoint is corrected. Required
deployment gates are:

1. verify PCT128 state read-only, create and validate a protected backup, apply
   only an additive reviewed-package migration, and verify authenticated hosted
   candidate and teacher behavior;
2. build the exact committed release and verify the packaged manifest/assets;
3. run public/LAN health and signed-out access checks; and
4. retain authenticated/classroom verification as a distinct gate if no
   designated account is available.

The deployed v1 package remains immutable. No production state or learner data
has been changed before the deployment phase.

## Checks run at this checkpoint

- `python3 apps/protefl-center/scripts/verify-diagnostic-package.py apps/protefl-center/content/toefl-exercise-package-2-v1` — passed, 50/40/50.
- `ffprobe` on the bundled Listening audio — 2,000.407098 seconds and 32,007,775 bytes.
- transcript coverage query — 50 unique questions, exact range 1–50.
- answer-key distribution queries — counts recorded above.
- `git diff --check` — passed.

No application tests, production build, browser journey, production access,
migration or deployment was run at this checkpoint.

## Source-complete verification

- reviewed package verifier — passed, 50/40/50 and manifest version 2;
- focused diagnostic catalogue — 25/25 tests passed;
- ESLint — passed;
- TypeScript `tsc --noEmit` — passed;
- full Vitest — 68 files / 292 tests passed;
- Next.js 16.3.4 production build — passed;
- naming inventory regenerated — 32,382 entries;
- `pnpm check` wrapper — could not resolve `pnpm` inside its child shell; the
  exact lint, typecheck, test and build commands were run successfully through
  Corepack instead.

## PCT128 deployment and acceptance audit — 2026-11-26

Commit `cb88757` was archived directly from Git, excluding unrelated dirty
presentation/PDF outputs. The 265,625,600-byte archive had SHA-256
`c9e49a023044060b12215e5b96f98eff437083ff31e2a4b49697e297b6433829`
locally, on the Proxmox transport, and in PCT128. It was extracted into the
new release `/opt/rehearse/.releases/cb88757-lfl162`; no existing release was
overwritten.

Before migration, backup
`/opt/rehearse/.secrets/lfl162-pre-migration.dump` was created with mode `0600`,
measured 5,202,906 bytes, and passed `pg_restore --list`. Protected production
configuration validation passed. PCT128 built
`rehearse-tools:cb88757-lfl162` and `rehearse-app:cb88757-lfl162`; the in-image
Next.js 16.3.4 production build and TypeScript phase passed. Migration 056
applied once. Only the app was recreated; PostgreSQL container
`b8d72c028dc...` and the Ask Miko retention scheduler `dbe454009acb...`
retained their exact container IDs and zero-restart state.

The running app became healthy with zero restarts as image
`rehearse-app:cb88757-lfl162`, image ID
`sha256:8e419d940cd4416d34a9f082993c7210f7b7e2b55335dfaf7f2e8e6ca065f935`.
LAN and public `/api/health` returned HTTP 200. Signed-out Test Center and
direct reviewed-package routes returned HTTP 307 to login; the anonymous
resources API returned HTTP 401. All eleven manifest-listed files in the
running image matched their byte counts and SHA-256 values. The resource count
changed from six to seven; existing assignment and diagnostic-attempt tables
were not migrated. The reviewed resource has zero assignments and zero
attempts. The earlier v1 resource also has zero assignments and zero attempts.

### Owner-supplied minimum-standard result

| Gate | Result | Evidence or remaining gap |
|---|---|---|
| Complete structured 50/40/50 package, numbering, choices, keys, maps and manifest hashes | Pass | Package verifier, focused catalogue tests, and in-container eleven-file hash sweep pass. |
| Original/combined audio, order/offset/timestamp/response maps, decode and STT | Partial | All 111 native source clips are privately indexed; local STT and combined-audio construction are reproducible and the final MP3 hash is pinned. STT remains machine evidence and the required human all-item/all-group-boundary listen is not complete. |
| Original Part A choices and keys | Partial | Q4, Q6, Q26, Q29 and Q30 use recovered ordered sets. The remaining Part A choices are explicitly labelled transcript-grounded practice reconstructions, not original recovered choices. No empirical item calibration exists. |
| Structure and Reading fidelity | Accepted owner scope | These sections are unchanged from LFL-161 and were expressly accepted by the owner for LFL-162; their mixed reconstruction/source provenance remains disclosed. |
| Keys and scoring | Partial | Complete server-side keys exist with per-section provenance. No source-backed score table belongs to this mixed package, so the empty source table and estimated Volume 1 fallback are labelled. |
| Local implementation suite and production build | Pass | Verifier, ESLint, TypeScript, 68 Vitest files / 292 tests, focused 25/25 catalogue tests, and local/PCT128 Next production builds pass. |
| Runtime integrity, backup, additive migration, service preservation, health and anonymous denial | Pass | Exact archive hashes, validated protected backup, migration 056, unchanged PostgreSQL/scheduler IDs, runtime asset hashes, HTTP 200/307/401 checks recorded above. |
| Authenticated teacher/candidate full, section-only, reset, focused-retake and protected audio-range journeys | Not run in production | No designated production account was available. The automated local suite passed, but it is not a substitute for the required hosted authenticated checks. |
| Responsive desktop/mobile and classroom verification | Not run | No authenticated browser or classroom session was available. |

The deployment is technically healthy, but the package does **not** satisfy all
of the owner's minimum publication criteria. In particular, machine STT is not
human playback acceptance, reconstructed Part A options are not recovered
original choices, and authenticated hosted journeys remain unobserved. Under
the supplied rule that the new resource remain draft/hidden until every gate
passes, follow-up commit `bfe5793` and migration 057 place version 2 on an
assignment hold. The three-file hold archive measured 153,600 bytes and had
SHA-256 `d8012464745c694107d847a969befffce2287a8c2574da7b285e639d25a191ba`
both locally and across the Proxmox/PCT128 transport. It was overlaid only into
the new release `/opt/rehearse/.releases/bfe5793-lfl162-hold`; the migrator
image `rehearse-tools:bfe5793-lfl162-hold` applied migration 057 exactly once.
Both v1 and reviewed v2 are now `hidden`. The running app was not recreated for
this data-only hold: it remains healthy with zero restarts on
`rehearse-app:cb88757-lfl162`; PostgreSQL and the scheduler also retained their
IDs and zero-restart state. The code and immutable package stay deployed for
later verification; no learner assignment or invite is created. Classroom
verification remains a distinct, unclaimed state.

Rollback the app to retained image `rehearse-app:1c511b8-lfl161` if needed,
while keeping additive migration history. Removing the hold requires a new
recorded acceptance decision and additive migration after the remaining gates
are completed or explicitly waived by the owner.

## Owner publication override — 2026-11-26

After reviewing the acceptance-hold result, the owner explicitly overrode the
hold and directed that reviewed version 2 be made public so it can be exercised
through the authenticated teacher/candidate workflow. Migration 058 publishes
only `toefl-exercise-package-2-reviewed` version 2. V1 remains hidden, and no
assignment, invitation, account or attempt is seeded.

This override authorizes catalogue publication for live testing. It does not
change the provenance of the reconstructed Part A choices, turn machine STT
into human playback review, establish psychometric calibration, or claim that
authenticated/classroom verification has already happened. Those gaps remain
visible until the owner completes the hosted test or supplies new evidence.

Commit `d229c09` supplied the override migration. Its 163,840-byte deployment
archive had SHA-256
`e1ba696c7b3eaf06834dcd3cbce1b1d7ce49084dbb4f7288d3338064fa52c442`
locally, on the Proxmox transport and in PCT128. It was applied from isolated
release `/opt/rehearse/.releases/d229c09-lfl162-publish` using migrator image
`rehearse-tools:d229c09-lfl162-publish`. Migration 058 is recorded after 057
and 056. Final catalogue state is v1 `hidden` and reviewed v2 `published`, both
with zero assignments and zero attempts at publication time.

This data-only publication did not recreate the application. App, PostgreSQL
and scheduler retained their exact container IDs and zero-restart state; app
and PostgreSQL remained healthy. LAN and public health returned HTTP 200. The
signed-out reviewed-package URL returned HTTP 307 to login, as required. The
teacher can now create an assignment for **TOEFL Exercise Package 2 —
Reviewed** through the existing authenticated Test Center workflow.
