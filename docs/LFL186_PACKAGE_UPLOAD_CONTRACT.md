# LFL-186 — Test Center package upload contract and gates

Status: source-complete; documentation, runnable gates and tests verified at
the commit containing this receipt. No deployment was performed.

## Problem

Package rules were spread across `NEW_PACKAGE_CHECKLIST.md`,
`FULL_TEST_BOOTSTRAP.md`, `PACKAGE_ACCEPTANCE.md`, D071/D072 and a host-local
skill. The most important rule — audio must live outside the app image — was
missing from the package documents, and the most important retake rule lived
only in the skill. A new agent could pass the repository check without ever
running the package verifier or proving the audio object.

## Changes

- Added `apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md`, the mandatory
  single entry point for package build, registration, publication and delivery.
- Added `docs/RECORDING_CONTRACT.md`, the mandatory record-routing rule for
  every development.
- Added D073: owner-approved public-read/unlisted Test Center audio trade-off,
  with risks and exit criteria.
- Added lifecycle and timing terms to `GLOSSARY.md`: package, package revision,
  registration, publication, delivery object, timing map, context start and
  spoken question cue.
- Updated `PROJECT_CONTROL.md`, `CONTINUATION.md`, the Test Center README, and
  the three package documents to point at the contract and to remove the
  “bundled audio” assumption.
- Added the explicit retake rule to the repository: one shared context per
  Part B/C group, later selected items use their spoken prompt, never restart
  the dialogue.
- Added `scripts/package-upload-check.mjs` (`pnpm package:check`): runs the
  structural verifier and checks the local audio bytes against the manifest.
- Added `scripts/verify-test-center-audio-object.mjs`
  (`pnpm package:audio-object`): reads the external object with the approved
  `OBJECT_STORAGE_*` environment and verifies key, SHA-256 and byte count.
- Added `scripts/package-manifest.mjs` (`pnpm package:manifest`): refreshes the
  manifest source-file list before publication; never for a published package.
- Added `package-delivery-contract.test.ts`: every registered Listening
  descriptor must have a token-form `listeningAudioObject`, matching local
  audio bytes, matching descriptor SHA/size and a matching manifest entry.
- Added `.worktrees/**` to ESLint ignores and `.worktrees` to the naming
  inventory scanner so repository gates stop scanning unrelated worktree
  copies. Regenerated `docs/NAMING_INVENTORY.tsv` (34,324 entries).

## Verification

| Check | Result |
|---|---|
| `pnpm check` (lint, typecheck, tests, production build) | **pass**; 141 test files passed, 2 skipped; 657 tests passed, 2 skipped |
| `pnpm package:check -- apps/protefl-center/content/ets-volume3-practice-test-b-v1` | **pass**; structural verifier and 33,870,029-byte audio hash matched |
| `pnpm package:manifest -- .../ets-volume3-practice-test-b-v1` | **already current** (11 files) |
| `pnpm package:audio-object -- ...` inside `rehearse-app:lfl186` | **pass**; 33,870,029 bytes, SHA-256 `232924d9...8552266a8` |
| Package delivery contract test | **9 passed** across all registered descriptors |
| Naming inventory regeneration | 34,324 entries; scanner excludes `.worktrees` |
| Full ESLint | **pass** after excluding `.worktrees/**` |

## Open gaps / limits

- The direct edit to root `AGENTS.md` was blocked by the protected
  agent-instruction approval prompt. The contract is reachable through
  `docs/PROJECT_CONTROL.md`, `apps/protefl-center/README.md`,
  `NEW_PACKAGE_CHECKLIST.md`, `FULL_TEST_BOOTSTRAP.md` and
  `PACKAGE_ACCEPTANCE.md`, which now carry the mandatory pointer. A future
  approved edit should add the one-line root `AGENTS.md` pointer.
- `pnpm check` does not run `package:check` automatically because historical
  published packages have pre-existing README/manifest drift (three fail the
  strict verifier). The contract requires `package:check` for the package being
  uploaded. Package entries are immutable, so those old manifests were not
  edited.
- Authenticated candidate playback, human key/listening review, dev1
  propagation and classroom acceptance remain pending.
- D073 is a temporary owner-approved trade-off: Test Center audio is
  public-read and unlisted, not private.

## Rollback

Revert this commit. No database migration, package bytes or production image
was changed. Existing package manifests and attempts are untouched.
