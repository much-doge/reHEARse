# New test package: operator and agent checklist

**MANDATORY ENTRYPOINT:** read
[`PACKAGE_UPLOAD_CONTRACT.md`](PACKAGE_UPLOAD_CONTRACT.md) first. This checklist
is the intake detail; the contract owns the audio-object, playback, recording
and stop rules.

LFL-122, audited against source `12f9453` on 2026-11-20. Use this checklist
with `FULL_TEST_BOOTSTRAP.md` and the mandatory `PACKAGE_ACCEPTANCE.md` gates
(LFL-123): local STT reconciliation, all-boundary listening review, per-question
transcripts, exact source-line/underline reconstruction, retakes and resets.

## 1. Intake and immutable staging

- Claim an unused Work ID in `docs/CHANGE_LEDGER.md` and create a package
  receipt using the template below. Check repository/nested instructions.
- Identify the exact form, requested sections, original recording, transcript,
  original ordered A–D choices, answer key, and any source-backed conversion.
  Record source authorization for this form; keep unresolved keys private.
- Stage in ignored `apps/protefl-center/private/` (confirm with
  `git check-ignore <file>`). Hash original files, preserve them, and record
  provenance. Never infer a matching form just from filenames.
- Choose a new code/directory/version. Preserve all existing attempts and
  package files. A new directory alone cannot version an existing code: inspect
  descriptor/loader resolution and pinned hashes before any version switch.
  Use a distinct registered code for a new form; do not redirect live attempts
  to replacement content.

## 2. Build and review content

Reference packages live under `apps/protefl-center/content/`. Use Volume 3
Test A for the full structured model, Volume 1 Test A for MP3/score-table
compatibility, and May 2005 for Listening-only without a converted score.

- Produce editable questions, directions, key, conversion metadata (explicitly
  unavailable when unsupported), source/page audit and `package-manifest.json`.
  The package descriptor must also choose `scoreConversionFallback: null` or
  the approved Volume 1 Practice Test A crosswalk. Use the fallback only for a
  compatible TOEFL ITP section shape and label its output as estimated.
  Preserve numbering/wording, options, blanks, underlined spans and passage lines.
- Derive part starts (including Q38 versus Q39 for Part C) and every response,
  directions, sample, Part A/B/C transition, and closing boundary from the same
  recording. Part B/C maps need shared context and exact individual cues. Verify
  every cue/boundary by human listening to the browser asset. Silence detection,
  nominal 12-second windows, and estimated offsets are locating aids only, never
  accepted timing evidence.
- Exhaustively automate each B/C group’s subsets and cross-group jumps and assert selected-only
  prompts, context-once playback, dedicated non-question states, click-stop
  until explicit replay, and exact recovery of the persisted authoritative
  timeline. Automation cannot replace the required human listening and
  independent authenticated UX acceptance gates.
- Include the descriptor's teacher transcript file, with every Listening item
  and complete shared B/C groups; follow LFL-115 and
  `scripts/build-teacher-listening-transcripts.py`. Do not expose it to candidates.
- Source-specific builders are recipes, not generic upload commands:
  `scripts/bootstrap-volume1-practice-a.py` hardcodes source/output paths;
  `scripts/bootstrap-toefl-2005-05-listening.mjs` embeds that form's questions,
  keys and timings. Do not run them on new audio or overwrite old output.

From the repository root:

```sh
python3 apps/protefl-center/scripts/verify-diagnostic-package.py \
  apps/protefl-center/content/<new-package-directory>
```

The verifier checks manifest file digests/lengths, counts against key lengths,
A–D key order, Structure blanks/underlines, pause/map numbering and selected
alignment invariants. It does **not** establish source permission, semantic
key correctness, complete transcript coverage, readable layout, actual audible
alignment or end-to-end delivery. Document those checks separately.

## 3. Wire and verify the application

| Boundary | Path / required action |
|---|---|
| Package registration | `apps/protefl-center/src/application/diagnostic-package.ts`: explicit code, directory, candidate path, supported sections/counts, all file paths, private source exclusions and result versions |
| Server loading and pinned evidence | `apps/protefl-center/src/adapters/postgres-diagnostic.ts`: validate new metadata/score/transcript shapes; preserve content/key/score/timing hashes and attempt lineage |
| Delivery/scoring | `apps/protefl-center/src/application/diagnostic-delivery.ts` and relevant package/scoring tests; verify full or section-only completion, source conversion, labelled fallback estimates and exhaustive raw-score coverage |
| Catalogue/publication | New additive migration in `migrations/`; follow 042/045 shapes, choose draft/hidden until acceptance. Publication creates a resource, never an assignment |
| Build asset tracing | `next.config.ts` derives includes/exclusions from descriptors; confirm package metadata exists in the built runner and raw private source is excluded. Audio is intentionally excluded; it must be delivered through `listeningAudioObject`, never bundled. |
| Candidate route/media | `src/app/test-center/diagnostic/[packageCode]/` and `src/app/api/test-center/diagnostic/`; verify role, assignment, scope and review-state checks |
| Teacher discovery | Published diagnostic resources appear in the authenticated teacher catalogue; verify access-code creation and assignment claims (LFL-089/092/095) |

Run `pnpm check` for implementation changes plus focused meaningful package,
API/database and browser checks. Verify actual new-form start/resume, playback,
completion, review, retry and section reset where supported; check signed-out,
wrong-role, wrong-scope, unassigned and pre-review access denials. Use synthetic
accounts for destructive/complete journey checks. Do not manipulate real
student attempts to prove a path works. Record desktop/mobile visual checks
and any missing human listening or independent authenticated UX acceptance
explicitly. The author, implementer and automation cannot self-accept these
required gates.

The package catalogue test must resolve every integer raw score from zero to
the supported section maximum through either the package source table or its
explicit approved fallback. Endpoint-only checks are insufficient. A package
with nonstandard counts or scoring must provide a separately reviewed complete
policy rather than inheriting the 50/40/50 crosswalk.

## 4. Publish and deploy within scope

Read `docs/DEPLOYMENT.md` and the latest deployment/package receipts. First
inspect the active release/image, services and migration state read-only.
Prepare a clean release from the reviewed commit, preserving unrelated dirty
work. Keep production credentials outside the release/build context.

For a catalogue migration, take and validate a protected database backup,
review pending migrations, then apply the intended additive migration through
the existing migrator. Verify the exact resource/version/status and unchanged
historical attempt/result evidence. Build the named runner and replace only
the reHEARse app service using the established deployment procedure. Do not
re-bootstrap accounts, restart unrelated services, or recreate PostgreSQL.

Check runtime asset hashes, health on the guest and public HTTPS path,
authentication/authorization and authenticated teacher/candidate journeys.
Diagnostic audio is **never bundled** in the image. The package must declare
`listeningAudioObject` with an external object key, SHA-256 and byte count;
upload the exact bytes outside the app server and verify the object with
`pnpm package:audio-object -- ...` from the deployment environment. Authenticated
playback/range checks are still required. See `PACKAGE_UPLOAD_CONTRACT.md` C-07
and D073 for the approved public-read/unlisted trade-off. Keep the prior image for app rollback and retain
additive migrations/attempt records. Record any database repair separately.

## Receipt to copy for the new form

```text
Work ID / owner / date:
Package code, directory, version, sections and counts:
Source permission and private source-review location:
Source audio/transcript/options/key/scoring provenance and hashes:
Content/key/score/timing hashes and manifest:
Content discrepancies and their resolution:
Private local-STT output/config/provenance and alignment register:
All item/group/section boundary listening review: passed / pending, evidence:
Per-question transcript coverage and source uncertainties:
Source-faithful grammar/blanks/underlines and Reading line audit:
Retake and per-section reset matrix (including section-only):
Human source listening/key review: passed / pending, evidence:
Descriptor, teacher transcript, migration and changed paths:
Exact checks run with results, including failures/not run:
Authenticated desktop/mobile journeys and media/range checks:
Source-complete commit / container verification:
Production target, release, image digest, backup and migration:
Runtime/public verification / classroom verification:
Outstanding gates / next action:
Rollback:
```

Update the ledger and source register as appropriate. Commit only owned paths.
Do not label source-complete work deployed, or deployment classroom-verified.
