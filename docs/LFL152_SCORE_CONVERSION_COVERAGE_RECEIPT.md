# LFL-152 — Score-conversion coverage receipt

Status: deployed to PCT128 on 2026-11-23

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

## Deployment

- Target: PCT128, Compose project `rehearse`, public host
  `https://rehearse.najala.org`.
- Release: `/opt/rehearse/.releases/62bba56-on-d8bb81c`, based on the deployed
  LFL-151 release `d8bb81c` with only the four committed LFL-152 runtime files
  overlaid. Overlay archive SHA-256:
  `606799a2ace075e46b263ee3333ecef44fdd182898d045a626a5f709cd0c197a`.
- Production Compose validation and the app image build passed. Image:
  `rehearse-app:62bba56-on-d8bb81c`, digest
  `sha256:1072dc1f3fbcfb5501555ee5b3cae0c75afa3acbc41d1f8ead2f79e9b84cd570`.
- Only the app container was recreated. PostgreSQL and the Ask Miko retention
  scheduler container IDs remained unchanged. No migration or database write
  was performed. The app is healthy with zero restarts.
- LAN and public HTTPS `/api/health` returned `health.v1` OK. Signed-out
  `/test-center` returned the expected `307` sign-in redirect.
- Rollback: recreate the app from the retained
  `/opt/rehearse/.releases/d8bb81c` release and image
  `rehearse-app:d8bb81c`. No database rollback is required.

The authenticated candidate result page was not browser-tested. This receipt
does not claim an authenticated learner journey or classroom acceptance.

## Rollback

Revert the LFL-152 source commit. No database or package-content rollback is
required.
