# Continuing reHEARse work

## Start here · LFL-214

[Release and criteria](LFL214_ACCEPTANCE.md). PCT128 runs lfl214-ca77713 with 072. Classroom review open.

## Previous · LFL-211

[Release receipt and acceptance](LFL211_ACCEPTANCE.md). PCT128 previously ran lfl211-5e4799e with 072. Owner classroom review open.

First locate the Work ID in [the ledger](CHANGE_LEDGER.md). Read, acknowledge and follow its [acceptance criteria](RECORDING_CONTRACT.md#acceptance-criteria) before proceeding. The coordinator or solo implementer must publish missing criteria before delegating or implementing anything.

## Start here · LFL-210

[Release receipt](LFL210_SUBJECT.md). PCT128 runs lfl210-836d79c with 072. Owner live review open.

## Previous · LFL-209

[Release receipt](LFL209_UNIT.md). PCT128 previously ran lfl209-a385441 with 072. Owner live review open.

## Previous · LFL-207 and LFL-208 · 31 December 2026

[Release receipt](LFL208_SOUND.md). PCT128 previously ran lfl208-b7c0cbf with 072. Teacher assignment remains required. Check live state before releasing.

## Historical · LFL-206 · 31 December 2026

[Production receipt](LFL206_FEEDBACK.md). PCT128 runs lfl206-5ee0d2f with migration 071 and teacher assignments. Recheck runtime before the next release.

## Historical · LFL-205 · 30 December 2026

[Release receipt and Siwot routing](LFL205_ACCESS.md). PCT128 runs lfl205-c81ab40 with 071. Teacher assignment required. Recheck the running deployment before release.

## Historical · LFL-204 · 30 December 2026

[Production receipt](LFL204_ATTEMPT_HISTORY_V2.md) supersedes LFL-203. PCT128 runs lfl204-fe7c07d with migration 068. Learning Station remains held. Follow D075 and recheck runtime before release.

## Historical · LFL-203 · 29 December 2026

D075 supersedes all push holds. [Verify GitHub after every commit](RECORDING_CONTRACT.md)
and follow the [release gate](DEPLOYMENT.md). Recheck the actual runtime first.

[Production receipt](LFL203_ATTEMPT_HISTORY.md) covers app and retention scheduler
on PCT128, release lfl203-6d3984d, migration 067 unchanged. Use the explicit
image tag and Compose path in the receipt. All 1,019 release files matched
the GitHub commit before the receipt-only update. Staff Attempt History is live at /test-center/attempts.
Authenticated classroom verification remains pending. Owner Listening review remains open.
Learning Station stays off main and production. Its prototype is on
`draft/learning-station` at 6294eef. The curriculum plan remains on main.

## Historical checkpoints

LFL-193 deployed on PCT128, lfl195 / 8a3a620, migration 065. See `docs/LFL193_ASK_MIKO_FORMATTING.md` for rollback, live browser timings and remaining authenticated acceptance. Default medium with adaptive high. Full composer/toolbar/navigation redesign deferred.

LFL-192: hosted lfl194 (c298e9e), see `docs/LFL192_LAZY_TEACHING.md`. Authenticated browser evidence local only.

Updated: 2026-12-14 after LFL-191 (hosted lfl193, see `docs/LFL191_TEACHING_AND_MIKO.md`; authenticated Teaching latency still open). This is an entry point, not a live health
report.

## Read first

1. Shared `/home/miko/Documents/playground/AGENTS.md`,
   `docs/DEVELOPMENT_WORKFLOW.md`, and `docs/AI_HERO_SKILLS.md` when available;
   then root `AGENTS.md`, `docs/PROJECT_CONTROL.md`, and the relevant nested
   `AGENTS.md` (Test Center: `apps/protefl-center/AGENTS.md`). The root agent
   file repeats this pointer for detached worktrees. In Codex use `/skills`
   then `$skill-name`; in ChatGPT Work select skills with `@`.
2. `docs/CHANGE_LEDGER.md`: claim the next unused Work ID; read the receipts
   linked to the affected feature. Earlier receipts describe earlier revisions.
3. `docs/DECISIONS.md`: D027 separates the assessment domain; D035/D036 govern
   immutable diagnostic delivery; D029 and D050/D051 govern language and Clippy;
   D071/D073 govern Test Center audio delivery and the approved trade-off;
   D072 governs append-only package revisions.
4. For a new test, read
   `apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md` first, then
   `NEW_PACKAGE_CHECKLIST.md`, `FULL_TEST_BOOTSTRAP.md`, the mandatory
   `PACKAGE_ACCEPTANCE.md` gates, and the reference receipt.
5. Every change must leave the record required by
   `docs/RECORDING_CONTRACT.md`.

Run `git status --short`, `git branch --show-current`, and `git log -5 --oneline`
before edits. Preserve existing dirty files and other agents' worktrees. Stage
only owned paths. Every discrete change needs a Work ID, documentation and a
commit; record checks actually run and outstanding gates before handoff.

## Current baseline — 2026-12-14

- Historical Work ID: LFL-190 (Ask Miko provider recovery).
- Ask Miko provider is `FEEDBACK_PROVIDER=openai`,
  `OPENAI_MODEL=gpt-5.4-nano`, medium reasoning. The retired `gpt-5-nano`
  produced `provider_http_404` on 2026-12-14; never restore it. Ask Clippy is
  `CLIPPY_OPENAI_MODEL=gpt-5.4-mini`; `gpt-5-mini` is retired too. Run
  `node scripts/verify-ask-miko-provider.mjs --live` from the release
  environment before/after any app switch; `/api/health` is not provider
  verification. See `docs/LFL190_ASK_MIKO_PROVIDER_RECOVERY.md`.
- Historical deployed app: `rehearse-app:lfl192`
  (`sha256:7c2dc1be561a2b7c53f5cdb8a060e71dceb674327067ea35af03d57f246329d2`)
  on PCT128; migration `064_publish_volume3_practice_test_b.sql`.
- LFL-189 makes `/test-center/scores` account-first: one row per participant,
  one chronological timeline across assignments/packages, full/section test
  counts, latest completed score, active root/reset state, original/effective
  scores, converted ranges and account CSV. `?view=accounts-v1` exposes the
  versioned snapshot; the unversioned `{ candidates }` response remains for
  older callers.
- `ets-volume3-practice-test-b` is a registered full 50/40/50 package and its
  resource is published as `TOEFL ITP Level 1 · Practice Test B Diagnostic`.
  Its audio is the external object
  `rehearse/media/test-center/232924d9f6e6f2e3bb2f105f8fb75571/practice-test-b-listening.m4a`
  (33,870,029 bytes, SHA-256 `232924d9...8552266a8`).
- Authenticated candidate playback, authenticated teacher-browser observation,
  human key/listening review, dev1 propagation and classroom verification remain
  pending.
- `apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md` is the mandatory package
  upload entry point.

## Historical release — LFL-125, 2026-11-21

See `docs/LFL125_LISTENING_RECOVERY_PLAN.md` for the shared Listening disconnect/
resume design and `docs/LFL125_LISTENING_RECOVERY_RECEIPT.md` for implementation,
verification, migration047, admin Play/Pause controls and remaining release gates.
Deployed in PCT128 as `rehearse-app:4af3251e1c6f0a4fea1221092c9c772136d5fd0a`,
with migration047 and Play/Pause enabled by default. Read
`docs/LFL125_DEPLOYMENT_RECEIPT.md` for preservation, live checks and rollback.
Android/classroom acceptance remains pending; recheck runtime before operations.

## Previous release — LFL-124, 2026-11-20

TOEFL Exercise Package 1 (`toefl-exercise-package-1`, v1, 50/40/50) is now
published on PCT128, app image `rehearse-app:aa56e9166719205b36c770320db579c31e2fd68f`.
Migration 046 applied with a verified pre-migration backup. D052 records the
historical internal pilot-key provenance. D056 records the owner's final review
after manually checking the package against the provided keys in the local
archive; candidate presentation is standard per owner instruction. Classroom
verification remains a separate evidence state. See
`apps/protefl-center/docs/LFL124_EXERCISE_PACKAGE_1_RECEIPT.md` for exact evidence,
private staging paths, reusable capture/STT/build recipes and rollback limits.
The baseline below is historical; recheck runtime before further operations.

## Recorded implementation and release baseline

At this audit, source HEAD before documentation edits was `12f9453` on `main`.
The deployment receipt at that audit was LFL-121: PCT128 app image
`rehearse-app:536176723f79bf86628ccedcbb40c8abff17205f`. That receipt records
health/access checks and a provider canary; authenticated teacher visual
inspection is still pending. Recheck runtime read-only before deployment;
this page does not certify current uptime or classroom behavior.

The explicit diagnostic catalogue in
`apps/protefl-center/src/application/diagnostic-package.ts` registers:

| Code | Supported sections | Reference |
|---|---|---|
| `ets-volume1-practice-test-a` | Listening 50, Structure 40, Reading 50 | LFL-088 package receipt; LFL-114 completion compatibility; LFL-118 repair |
| `ets-volume3-practice-test-a` | Listening 50, Structure 40, Reading 50 | LFL-035 full diagnostic; LFL-078–087 generic catalogue work |
| `ets-volume3-practice-test-b` | Listening 50, Structure 40, Reading 50 | LFL-185 full diagnostic; deployed PCT128 lfl186 |
| `ets-toefl-pbt-2005-05-listening` | Listening 50 only | LFL-111 package receipt; LFL-112 retry correction |

The complete current code/directory/section registry, including the four
TOEFL Exercise packages, is in
`apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md`; the descriptor remains
the source of truth.

A source directory alone does not register or publish a package. The May 2005
full-form PDF archive (LFL-113) does not implement its Structure/Reading test.
Volume 3 Test B's old Listening-only checkpoint remains private and is not a
registered complete test; the full `ets-volume3-practice-test-b` code is the
published 50/40/50 form (LFL-185).

Current delivery includes teacher resource discovery/access codes, additive
assignments, full/section attempts, review, focused retries, teacher section
resets, and teacher-only transcripts/Ask Clippy. Follow LFL-069, LFL-095–096,
LFL-102–109 and LFL-115–121 for those boundaries. Earlier MVP descriptions
must not be used to infer current feature absence.

## Upload routes and infrastructure

- Formal Test Center test: structured versioned package, explicit descriptor,
  additive catalogue migration, image build and scoped publication. See the
  new-package checklist; there is no universal PDF-upload-to-published-test CLI.
- Individual listening activity: `docs/IMPORTING_ACTIVITIES.md`.
- Workshop Part A/B/C: LFL-023–025 receipts and their source-specific scripts.
  These are distinct contracts; do not run one importer for another domain.

Test Center diagnostic audio currently comes from bundled server-side package
files through the authenticated media route. The learning activity public
object-storage delivery path is separate. Do not promise CDN/B2 offload for a
new diagnostic without implementing and verifying that boundary.

Production target recorded by receipts: PCT128, `/opt/rehearse`, Compose project
`rehearse`, versioned releases under `/opt/rehearse/.releases/`, HTTPS
`https://rehearse.najala.org`, app port 3001 -> container 3000; PostgreSQL has
no public port. Read `docs/DEPLOYMENT.md` and the latest deployment receipt.
Verify the active release/config paths and transport from the operator's
protected configuration. Never print environment contents or credentials.
Preserve Writing Analysis Studio and unrelated services, volumes and networks.
Do not run first-install admin bootstrap or database recreation on a live stack.

## Evidence and private material

Use a package receipt for source permission, source locations, hashes, review
status, commands/results, release/image/migration evidence and rollback.
Keep keys, tokens, raw learner exports and credentials out of public receipts.
New unreviewed inputs belong in ignored `apps/protefl-center/private/` or
`imports/private/`; protected operational evidence belongs in `.secrets/`.
Check ignore rules before copying. Previous permission to track particular
source forms is not blanket permission for a new one.

At audit start, three tracked LFL026 presentation outputs were dirty and an
untracked Reading TTS PDF existed under `output/pdf/`. LFL-122 does not inspect,
stage or change those artifacts. They are not new-package inputs or accepted
release evidence. Run status again; this snapshot may change.

No new package source/form was identified in the documentation-audit request.
The next content task starts by recording its exact source, sections, audio,
transcript, options, keys, scoring availability and authorization in a new
receipt. Unresolved input/review gates stay explicit; never fabricate content.

## Open integrity finding from this audit

The generic verifier fails on all three registered packages with
`size mismatch: README.md`. A full manifest-entry comparison found only
`README.md` mismatches; every other listed file's length and SHA-256 matches.
This is an existing source/manifest drift finding, not a failed new import.
No package file or manifest was changed by LFL-122. Do not regenerate live
manifests casually: the runtime derives pinned content hashes from their
entries. A follow-up needs a compatibility-aware review of the evidence before
repair. This finding does not establish a production runtime failure; production
was not contacted in this audit. New packages must pass the verifier on their
own final files. See `docs/LFL122_DOCUMENTATION_AUDIT.md` for exact checks.
