# LFL-152 — Score-conversion coverage receipt

Status: source complete on 2026-11-23

## Outcome

Completed Test Center results now prefer each package's source-backed score
conversion and use the approved Volume 1 Practice Test A crosswalk only for a
missing raw-score conversion. Estimated section and total ranges are visibly
labelled with their basis. Standalone Listening results never receive a
fabricated three-section total.

The reported Exercise Package 1 result with raw section scores 24/19/23 now
projects estimated ranges of 46–47, 45–47, and 44–46, producing an estimated
total range of 450–467.

## Preservation and privacy

- Historical result JSON, attempt rows, package manifests, pinned hashes,
  answer keys, and source files are unchanged.
- Historical rows are enriched only in the authenticated read projection from
  their stored raw counts.
- New result records preserve the conversion range and whether it was
  source-backed or estimated.
- No migration, new personal data, provider payload, credential, or external
  service is involved.

## Future-package gate

Every registered package descriptor now explicitly chooses either no fallback
or the approved crosswalk. The catalogue test checks every integer raw score
from zero through each supported section maximum, so empty and partially
covered conversion tables cannot silently pass registration.

## Verification

- Focused scoring and package tests: 2 files, 25 tests passed.
- Added standalone Listening regression; the complete suite contains 283
  passing tests across 66 files.
- Focused ESLint for all changed runtime/test files passed.
- `pnpm check` passed with the bundled runtime on the second complete run:
  repository lint, TypeScript, 66 test files / 283 tests, and production build.
- The first complete run had one unrelated vocabulary-package test exceed its
  five-second timeout; that test passed in isolation (3/3), then passed in the
  complete rerun.
- Naming inventory regeneration completed without a tracked inventory diff.
- `git diff --check` passed.

## Evidence boundary

This is source-complete local evidence. It is not a deployment or real-user
browser verification claim.

## Rollback

Revert the LFL-152 source commit. No database or package-content rollback is
required.
