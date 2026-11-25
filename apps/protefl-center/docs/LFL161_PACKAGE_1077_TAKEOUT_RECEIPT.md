# LFL-161 — ProTEFL package 1077 source takeout

Status: directly addressable assets captured; a bounded no-account payload
probe did not return package-specific questions or choices. This does not
import, register, publish, or deploy package 1077.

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
- The requested takeout covers Listening audio and part directions/shared
  context, Grammar questions 1–40 and A–D choices, and Reading questions/options
  with passage images. Retrieval results and the unavailable question/options
  paths are recorded below.
- Answer keys and score tables were not requested and are excluded.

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
  positive duration. The landing-page music was excluded. No full listening,
  transcript, or audible-boundary review was done.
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

## Retrieval and review record

Per-file source URL, HTTP status, content type, byte count, SHA-256, media
duration or image dimensions, local path, and failed candidates are recorded in
the private `manifest.json`. `FINDINGS.md`, `LINKS.md`, and the offline image
galleries accompany it. The documented ConTEFL shared-audio filename bounds
found five groups; differently named assets could remain undiscovered.

The requested A–D options and item text are not part of the current takeout.
Direct routes and the bounded no-account payload probe did not identify
package 1077. No authenticated capture or timed attempt has started.

This source-only takeout is not package acceptance. Listening transcription,
all-boundary audio review, source-faithful text reconstruction, key/scoring
provenance, package manifest/verifier, access-control journeys, runtime
registration, and publication remain separate gates under the new-package
workflow. LFL-160's audio delivery decision remains open and is not changed by
keeping the downloaded source in private staging.

## Governance required before later digitization or administration

- The owner authorized this takeout. Original source authorship/license and
  the relationship between package 1077 and an assigned account remain
  unverified.
- Original form title/edition/version, answer-key provenance, and scoring
  interpretation are not established. No keys or score tables were collected.
- Retention duration, operational access roles for this form, and its
  incident/recovery procedure must be recorded before importing or
  administering it.
- No package publication gate has been approved. Keep this material private
  and do not register or assign it until content, access, retention, source,
  scoring, and package-acceptance decisions are recorded.

## Final state

Direct public asset retrieval is complete for the recorded paths. The
no-account question/option probe was unsuccessful; question text and choices
remain unavailable. No package acceptance, import, registration, publication,
deployment, assignment, or classroom verification is claimed. LFL-160's audio
delivery decision remains open.
