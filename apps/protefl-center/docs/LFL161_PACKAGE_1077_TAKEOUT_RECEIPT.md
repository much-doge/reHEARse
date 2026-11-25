# LFL-161 — ProTEFL package 1077 source takeout

Status: owner-authorized 50/40/50 reconstruction is materialized locally as
“TOEFL Exercise Package 2” and passes the package verifier. Registration and
draft-resource migration are prepared; publication, deployment, authenticated
journeys, human all-boundary playback, and classroom verification remain open.

## Owner rights and inference decision — 2026-11-26

- The owner confirms that they hold all rights required to digitize, adapt,
  host, and deploy package 1077 in the separately bounded Test Center.
- The owner explicitly authorizes source-triangulated inference for missing
  material: Grammar 1–15 may be reconstructed from the matched Part B form;
  Reading passages, questions, choices, and keys may be reconstructed from
  matched source packages and checked against every local passage image; and
  Listening choices and keys may be recovered from online/booklet sources or,
  where no exact choice page survives, inferred from the native audio and
  local STT.
- This decision supersedes the earlier stop condition that kept web-derived
  candidates out of runtime data until source/hosting rights were confirmed.
  It does not erase provenance: direct local capture, source-exact recovery,
  source reconstruction, and transcript-grounded inference remain distinct in
  `teacher/content-provenance-v1.json`. Corrections create a new immutable
  package revision.
- The learner- and teacher-facing name is “TOEFL Exercise Package 2.” `1077`
  remains an internal archive identifier and is not used in public routes or
  resource titles.

## Authorization and boundary

- Source: `https://testcenter.uny.ac.id/p2b/protefl_g1/1077/`
- Authorization: the owner explicitly authorized this package takeout on
  2026-11-25. After authorizing a timed account-based capture on 2026-11-26,
  the owner superseded that path for today: no account is available, so try a
  bounded package-specific request payload instead.
- Access mode: unauthenticated direct asset GETs with the protected local
  User-Agent already used by ConTEFL, followed by six POST probes to observed
  question-render routes. The probe bodies contained only `id_soal=1077` and
  the first section question index in `nomor_soal`. The User-Agent value is not
  recorded here.
- No credentials, cookies, session IDs, participant fields, answer values,
  navigation/process controls, or other package IDs were used or stored. No
  login or timed attempt was started.
- The original takeout request covered Listening audio and part directions/shared
  context, Grammar questions 1–40 and A–D choices, and Reading questions/options
  with passage images. Later, the owner expanded the task to OCR, local STT,
  offline audio comparison, online source research (including Scribd), possible
  key discovery, and eventual deployment under the display name “TOEFL Exercise
  Package 2”.
- Answer keys and score tables were not requested at initial capture time. The
  later request for keys is recorded below; web-derived key candidates remain
  private and unverified against package 1077.

Raw source bytes and offline captures belong under the ignored path
`apps/protefl-center/private/package-1077-source-takeout/r001/`. The source is
not independently checked here for original authorship, license, or whether
the path corresponds to an assigned account. Deterministic URL availability
will be reported only as direct-source observation, not assignment evidence.

## Retrieval results — 2026-11-26 Asia/Jakarta

- User-supplied example URL: `1077/audio/1.mp3`.
- The full current `1077/audio/1.mp3` response matches the earlier ConTEFL
  artifact byte-for-byte: SHA-256
  `b3359cacd6d98d9df65f9ea709b557c15497c0f7e53efac99121b2f32c65e3c5`.
- The private artifact is at
  `apps/protefl-center/private/package-1077-source-takeout/r001/`. Its
  manifest indexes 210 source/derived payload files totaling 37,477,944 bytes;
  the manifest SHA-256 is
  `64be32b74f2656355b885367d3267d2013b0f73f43d13cda780cf1f2f86408b0`.
- Retrieved 111 Listening MP3s: question prompts 1–50, five shared
  conversation/talk files, spoken-number cues 1–50, all three part directions,
  both transitions, and the closing clip. All 111 passed `ffprobe` as MP3 with
  positive duration and later passed a full FFmpeg decode. The landing-page
  music was excluded. Machine transcripts and a combined audio draft were
  produced; human all-boundary listening review remains undone.
- Retrieved 25 distinct Grammar question images for paths 16–40 and all 50
  available Reading PNG paths (`reading/1.png` through `reading/50.png`). The
  Reading paths contain 29 unique SHA-256 values; the private path/hash map
  does not claim a question-to-passage mapping. Three section-direction
  illustrations were also captured.
- Static Grammar A/B and Reading direction HTML pages are retained with
  sanitized offline copies. Fifteen direct Grammar image candidates for paths
  1–15 returned 404, consistent with text-rendered items but not proof of their
  availability through another route.
- Six no-cookie question routes were rechecked: Listening
  `soal_a.php`/`soal_b.php`/`soal_c.php`, Grammar `soal_2_a.php`/`soal_2_b.php`,
  and Reading `soal_3_a.php`. They returned generic templates without package
  1077 or session state. Grammar and Reading showed four empty choice controls;
  Listening showed no populated choices. Zero valid package-specific
  question/choice pages were captured.
- A bounded probe POSTed only `id_soal=1077` and `nomor_soal` to the observed
  render paths `soal.php`, `soal_b_1.php`, `soal_c_1.php`, `soal_2_a.php`,
  `soal_2_b.php`, and `soal_3_a.php`, using first-item indexes 1, 31, 38, 51,
  66, and 91 respectively.
  All six returned HTTP 200 generic templates (14,108–17,256 bytes), with no
  redirect or Set-Cookie header, no package/SID/participant marker, default
  response question index `1`, and no populated audio or image path. No raw
  responses were retained. The sanitized report is
  `apps/protefl-center/private/package-1077-source-takeout/r002-payload-probes/probe-report.json`.
- All source and derived takeout files are mode `0600`; directories are
  `0700`. The takeout path is ignored by Git. No account, cookie, credential,
  participant identifier, or session token was used or stored.
- Reusable method references: ConTEFL
  `cabinet/methods/section-fingerprint/r001.md`,
  `download-listening-1163.cjs`, `takeout-grammar-1163.cjs`, and
  `map-reading-images.cjs`. Source-specific 1163 assumptions will not be
  carried over without checking package 1077 responses.

## Owner decision and payload probe — 2026-11-26

- The direct HTML routes do not identify package 1077 or contain populated
  choices. The owner first authorized the documented timed account method, then
  clarified that no account is available today and authorized a package-only
  payload probe instead.
- The bounded probe used the observed question-render endpoints and only the
  two request fields `id_soal` and `nomor_soal`, with package ID 1077 and one
  first-question index per section. It sent no cookie, session identifier,
  participant value, answer, or processing/navigation control.
- All six responses were generic templates with no package-specific data.
  Stop here: do not guess field names, add process endpoints, or expand to
  another package. The attempted payload method did not recover question text
  or choices and is not a working package takeout method.
- No account, login, or timed attempt was used. A future authenticated capture
  would need a designated account assigned to package 1077 and explicit
  authorization for the timer-changing steps described in ConTEFL's
  `listening-choice-capture/r001` method. That path is not today's decision.

## Cross-package form evidence — 2026-11-26

- The owner supplied a PHP-rendered question form whose hidden fields show
  `id_soal=1161` and `nomor_soal=50`, with relative form action
  `soal_0_c.php`. Its hash is
  `eb4626aa8aeb3b310a99a54279cf9e27f5fe6bf78f175e929f26e0805b5b9c8f`.
  This is package 1161 evidence, not package 1077 question content.
- The form also contains hidden `no_peserta` and `sid` fields, radio answer
  controls, and related captured section forms post to question/section
  navigation handlers. Their values were not copied or reused.
- This confirms the field name used for the package identifier and helps
  explain why the earlier 1077 payload-only probes were insufficient. It does
  not establish a no-account route for package 1077.
- After the owner asked to try the supplied form action, one answerless,
  cookie-free POST was made to `soal_0_c.php` with only `id_soal=1077` and
  `nomor_soal=38`. It returned HTTP 200 with a generic template (3,188 bytes),
  no redirect or `Set-Cookie`, and no package-specific item or choices. The
  sanitized structural report is private at
  `private/package-1077-source-takeout/r003-observed-form-probe/probe-report.json`.
  No raw response was retained. No participant/session values, radio choice,
  or numbered submit control were sent; no timed attempt was started.
- The generic result does not establish that the endpoint is authorized for
  package 1077 or that other payloads would work. Stop unauthenticated payload
  changes here. Further question/key capture requires an authorized
  package-1077 export or account route and verified rights to host the material.

## Derived OCR, STT, and offline-audio review — 2026-11-26

- Tesseract OCR 5.5.4 with English data was run from the reusable local install
  at `/home/miko/Documents/playground/tesseract-ocr/`. The install is under the
  shared playground directory, not system-global. The private OCR manifest
  covers 78 image paths and 57 unique images: 25 Grammar question images for
  paths 16–40, 50 Reading image paths, and 3 direction illustrations. No OCR
  result was empty; 38 unique images have at least one word below confidence
  60. OCR text is a draft and needs image-level review. Grammar image candidates
  1–15 still return 404.
- Local STT used `/home/miko/Documents/playground/local-stt` with
  faster-whisper `small.en`, CPU `int8`. The selected final outputs combine 50
  question prompts and 5 shared passages from `stt/native/` with 56 system
  clips from `stt/native-final/`. All 111 original source hashes and paths
  validate; 111 JSON, SRT, VTT, and manifest records exist; 335 segments were
  emitted. Every transcript has `groundTruth: false`. One quality flag remains
  on `Direction Part C`; all 50 spoken-number cues were recognized. These
  transcripts are drafts, not verified Listening items or answer keys.
- The private combined Listening draft contains all 111 source clips in the
  documented test order, 161 assembled segments, and 50 twelve-second pauses
  after numbered question prompts. Its duration is 2000.407 seconds and its
  SHA-256 is
  `d9bb7ded6b4b3bcaf4061c56764de8e9d47e79cb00bdf103d0cb4147bee26082`.
  `ffprobe` reports 32,007,775 bytes and full FFmpeg decoding exits successfully.
  The source manifest records ordering and boundaries. Human audibility,
  overlap, and boundary review is still required by package acceptance.
- A byte-hash comparison covered all 111 package MP3s and the 72 files in
  `/media/miko/nextcloud-transit/TEMP/data g/PPB UNY/2013/AUDIO/` (46 MP3, 19
  WMA, 2 WAV, one RAR, and three other files). It found zero byte-identical
  files. Raw FFmpeg Chromaprint fingerprints were then compared for all 111
  package clips and 67 loose offline audio tracks. The calibrated matching
  method found 17 track-pair hits representing 6 unique package clips: one
  numbered prompt, three shared dialogue/talk clips, and both part transitions.
  Multiple offline tracks are duplicate copies of the same matched audio. This
  is an acoustic/re-encoding match, not byte identity; the remaining clips had
  no match at the recorded thresholds. The RAR lists one MP3 member but is
  password-protected; it was not extracted or included in either content
  comparison. The private match evidence is
  `private/package-1077-source-takeout/r004-audio-derived/offline-audio-comparison.json`.

## Candidate online source matches — 2026-11-26

Online searches were used to identify possible source forms and answer-key
locations. These are candidate lineage only; original 1077 question HTML was
not available for reconciliation, and no candidate key is accepted for scoring
or publication.

- Reading passage OCR suggests local questions 1–8 align with PBT Practice Test
  36 items 1–8; local 9–19 with Practice Test 14 items 11–21; local 20–30 with
  Practice Test 20 items 23–33; local 31–41 with Practice Test 14 items 30–40;
  and local 42–50 with Practice Test 35 items 42–50. Candidate source/key
  locations are documented privately in
  `private/package-1077-source-takeout/r005-web-research/reading-source-key-map.tsv`.
  Candidate references include [PBT Practice Tests 30–46](https://studylib.net/doc/26174879/toefl-pbt-practice-test),
  [TOEFL Practice Tests 01–14](https://studylib.net/doc/28023759/vstep),
  [TOEFL Practice Tests 15–29](https://studylibid.com/doc/4304084/a-colection-of-toefl-reading-comprehension-2),
  [Scribd printmaking passage](https://www.scribd.com/document/494665173/Toefl-Section-3),
  [Scribd photoflash passage](https://www.scribd.com/document/628244102/Reading-Practice-test-TOEFL-3),
  and [Scribd archaeology passage](https://www.scribd.com/document/748054686/TOEFL-Reading-Practice-with-Answers-z-lib-org).
- Grammar OCR/source searches found candidate counterparts for parts of
  questions 16–40, including [Scribd Grammar Corrections for TOEFL Practice](https://www.scribd.com/document/470453786/16),
  [TOEFL Exam Simulation 1](https://studylib.es/doc/9170787/toefl-simulation-1),
  [the October 2004 TOEFL set on Scribd](https://www.scribd.com/document/434146275/0410-doc),
  and the [ChaseDream TOEFL grammar notes](https://studylib.net/doc/25599850/toefl-structure-chasedream-v-2005.07-shown-explanation).
  Other partial candidates include [TOEFL 5/2005](https://englishvntest.blogspot.com/2014/02/toefl-52005.html),
  [a Scribd grammar set](https://fr.scribd.com/document/762392950/3),
  [a ChaseDream discussion of a 2005 item](https://forum.chasedream.com/forum.php?mod=viewthread&tid=187050),
  and [TOEFL 8/2005](https://englishvntest.blogspot.com/2014/02/toefl-82005.html).
  Grammar questions 1–15 are absent from the local image capture. Search
  results surfaced text matches for items 21–22, but items 23–24 and 33 remain
  unmatched. A private index is at
  `private/package-1077-source-takeout/r005-web-research/grammar-source-map.tsv`.
  Candidate online matches do not preserve local underline positions or prove
  the answer labels used by 1077.
- Listening question 1 has a text match in an online January 2002 transcript,
  but question 2 differs from that form. This single-item match does not identify
  the package's Listening form; see [the candidate transcript](https://tingroom.com/lesson/tftlks/68968.html).
  No complete 1077 Listening option set or key has been independently matched.
- The candidate Reading key table and raw web-research notes remain under
  ignored private staging. Candidate keys must not enter package data or
  candidate-facing payloads until a 1077 source/export and source rights are
  verified.

## Retrieval and review record

Per-file source URL, HTTP status, content type, byte count, SHA-256, media
duration or image dimensions, local path, and failed candidates are recorded in
the private `manifest.json`. `FINDINGS.md`, `LINKS.md`, and the offline image
galleries accompany it. The documented ConTEFL shared-audio filename bounds
found five groups; differently named assets could remain undiscovered.

Package-specific A–D choices and question HTML are not part of the current
takeout. Direct routes and bounded no-account payload probes did not identify
package 1077. The supplied form identifies package 1161 only. No authenticated
capture or timed attempt has started. Candidate online sources do not replace a
1077 source/export. Answer-key provenance, score conversion, source licensing,
and hosting rights remain unverified; the source-only takeout is not eligible
for package registration or publication.

This source-only takeout is not package acceptance. All-boundary audio review,
source-faithful text/underline reconstruction, question/choice reconciliation,
verified keys and score conversion, package manifest/verifier, access-control
journeys, runtime registration, publication, and classroom review remain
separate gates under the new-package workflow. The requested learner-facing
name is “TOEFL Exercise Package 2”; `1077` remains an internal archive
identifier. LFL-160's audio delivery decision remains open and is not changed by
keeping the downloaded source in private staging.

## Governance required before later digitization or administration

- The owner authorized this takeout. Original source authorship/license and
  the relationship between package 1077 and an assigned account remain
  unverified.
- Original form title/edition/version, answer-key provenance, and scoring
  interpretation are not established. The later key-search request produced
  private candidate mappings only; no package-verified key or score table was
  collected.
- Retention duration, operational access roles for this form, and its
  incident/recovery procedure must be recorded before importing or
  administering it.
- No package publication gate has been approved. Keep this material private
  and do not register or assign it until content, access, retention, source,
  scoring, and package-acceptance decisions are recorded.

## Final state

Direct public asset retrieval, local OCR, and per-clip STT are complete for the
recorded paths. The no-account question/option probe was unsuccessful; package
1077 questions and choices remain incomplete, and online answer mappings remain
candidates. No package acceptance, import, registration, publication,
deployment, assignment, or classroom verification is claimed. LFL-160's audio
delivery decision remains open.

## Reconstruction supersession — 2026-11-26

The preceding “Final state” records the end of the source-only takeout phase.
It is superseded for package construction by the owner's rights and inference
decision above, while remaining as immutable investigation history.

The local immutable runtime directory is
`content/toefl-exercise-package-2-v1/`. It contains 50 Listening, 40 Structure,
and 50 Reading items; the complete 2,000.407-second Listening monolith; 50
12-second response windows; a teacher transcript; source/inference provenance;
and content, key, score-table, timing, and audio hashes. The public descriptor
is `toefl-exercise-package-2`; additive migration 055 seeds only a draft
resource and creates no assignment.

Reconstruction method and adjudication:

- Grammar Q16 exactly matches the first Part B item of the October 2003 form in
  the [ChaseDream grammar notes](https://download.chasedream.com/toefl/grammar/TOEFL_9612NA_0308_0310_0401_GRAMMAR_NOTES.pdf).
  This establishes the form boundary used for Grammar Q1–15. Q16–40 retain the
  locally reviewed source-image wording and A–D underline targets.
- Reading local Q1–8 and Q42–50 were reconciled to the matched practice forms
  in the [PBT 30–46 collection](https://iran-oxford.com/wp-content/uploads/2020/02/TOEFL-PBT-Practice-test.pdf).
  Printmaking and Photoflash were reconciled to the
  [numbered TOEFL course copy](https://studylib.net/doc/27231455/toefl-course-numerado--5-),
  and Clinical Nutrition to the
  [full passage/item copy](https://kienthuctheonamthang.com/trac-nghiem-phan-doc-toefl-itp-de-dinh-duong-108_test-20_23-33/).
  Keys were re-adjudicated from the recovered items and source answer evidence;
  the earlier r005 candidate map was rejected wherever table alignment
  conflicted with the actual item. It is retained privately as superseded
  historical evidence.
- Listening Q31–50 choices and printed keys were recovered from the
  [TOEFL Practice Tests Volume 1 booklet](https://wp.worldwisetutoring.com/wp-content/uploads/2015/07/2003-TOEFL-Practice-Test-vol.-1.pdf)
  across the package's splice blocks: opera internship, museum wing, class
  schedule, sundogs, and fish. Q1–30 use native audio and local STT to construct
  one unambiguous answer plus three bounded distractors when an exact choice
  page was not recovered. Online transcript matches, including the
  [January 2002 transcript](https://tingroom.com/lesson/tftlks/68968.html), are
  recorded as corroboration rather than as proof that all 30 items share one
  source form.

Current local checks:

- `verify-diagnostic-package.py` passes with counts 50/40/50.
- ESLint, repository TypeScript, all 68 Vitest files / 288 tests, the Next.js
  production build, and `git diff --check` pass. The focused diagnostic
  catalogue test passes 21/21, including complete raw score coverage through
  the explicitly labelled Volume 1 fallback.
- No source-backed score table belongs to this mixed-source exercise; the
  runtime package therefore stores an empty source table and the descriptor
  uses the existing estimated Volume 1 crosswalk. Candidate-facing results
  must label this conversion as estimated.

At this source checkpoint, container verification, human all-boundary playback,
exact dirty-revision review, migration backup/application, protected runtime
integrity, authenticated full/section/reset/retake journeys, public
health/access checks, and a deployment receipt remained open. The production
receipt below supersedes the deployment-specific gaps without claiming the
still-unobserved authenticated or classroom checks.

## PCT128 publication receipt — 2026-11-26

Source commit `1c511b898de9002e987eeee49997ce84ac412705` was archived
directly from Git, excluding the unrelated dirty presentation/PDF outputs. The
181 MiB archive had SHA-256
`c8c9fcae1e184553f570d588dbe34b670686b0ef6cfe53942b90ef99c430a682`
locally, on the Proxmox transport, and in PCT128. It was extracted into the
isolated release `/opt/rehearse/.releases/1c511b8-lfl161`; no existing release
tree was overwritten.

Before migration, protected backup
`/opt/rehearse/.secrets/lfl161-pre-migration.dump` was written with mode `0600`,
measured 5,202,832 bytes, and passed `pg_restore --list`. Production Compose
configuration and protected runtime configuration validation passed. PCT128
built `rehearse-tools:1c511b8-lfl161` and
`rehearse-app:1c511b8-lfl161`; the in-image Next.js production build and
TypeScript phase passed.

Only additive migration `055_seed_toefl_exercise_package_2.sql` was pending and
applied. The seeded resource was then published under public code
`toefl-exercise-package-2`, version 1, and title `TOEFL Exercise Package 2`.
No account or assignment was seeded. The resource count changed from 5 to 6;
the attempt count remained exactly 57. PostgreSQL and the Ask Miko retention
scheduler retained their exact pre-deployment container IDs and zero-restart
state. Only the app was recreated.

The running app is `rehearse-app:1c511b8-lfl161`, image digest
`sha256:ee62504c8c2ffe19fd53de26e9bfc892e59cedc9e6acce1290581f733d3173cb`.
It became healthy with zero restarts and a clean Next.js ready log. LAN and
public `/api/health` returned HTTP 200. Signed-out `/test-center` and the direct
package route returned HTTP 307; the anonymous resources API returned HTTP
401. All eleven manifest-listed package files were present in the running
image and matched their pinned SHA-256 values, including the 32,007,775-byte
Listening monolith.

Teacher entry is `https://rehearse.najala.org/test-center`; the existing
teacher workflow can now issue an assignment for **TOEFL Exercise Package 2**.
No account was available in this run, so authenticated teacher catalogue,
candidate full/section/reset/retake journeys, human all-boundary playback, and
classroom acceptance remain unclaimed. Roll back the app to retained release
`/opt/rehearse/.releases/9b3b6f2-lfl159` if necessary, but keep migration 055
and the published resource row. Once attempts exist, corrections must use a
new immutable package version rather than changing this v1 content, key, or
timing.
