# LFL-202 · Reconcile production and GitHub

Owner authorized all outstanding changes except Learning Station. PCT128
lfl199 (49eb701f) is the rollback app with migration 067 retained. No schema
changes. Preserve the database, sessions, attempts and retention service.

- Base 6dbb0ca security controls and e1436d5 / 52d0daf Listening runtime
  already live. Include the offline reviewer, 42eb199 package tools,
  tests, inventory generator, lint and sample environment from GitHub.
- 97fb0f9 and 209559d restore staff background checks and illustrated
  learner lock states through the existing session endpoint.
- e0c777a and 4feba12 remain available on draft/learning-station at
  6294eef. Reverse only the prototype source on main. Preserve planning.
- Preserve the exact hosted diagnostic-effective-result.ts helper. No
  production caller found in either tree. Do not change scoring callers.
- 4321a74, 3aa2e90, 0392e85, 21792e5, 6915ea6, 9978bec, dbc9a0c,
  ee88a2b, a91fce7 and 6294eef record reviews, guidance and plans.

Check the complete tree, all migration IDs, role-dependent session states,
private routes, Listening, release digests, backup integrity and smoke checks.

Reconciled the lfl199 directory including two obsolete patch artifacts
(DECISIONS.md.orig and .rej) retained only in the rollback tree. Candidate
uses GitHub-tracked documents and sample configuration. No uncommitted
workstation artifacts included. The app and scheduler use one release tag.
Local pnpm check passed (737 tests, 4 skipped, production build and public
teaser). Chromium against the local production build and disposable PostgreSQL
verified anonymous redirect, role flag, learner-only routine focus dialog,
503 retry, real cookie expiry and absent dashboard link for all three roles.

## Production receipt · 28 December 2026

PCT128 Compose project `rehearse`, explicit `REHEARSE_IMAGE_TAG=lfl202-73e89d2`,
`/opt/rehearse/.releases/lfl202-73e89d2/compose.production.yaml`,
`/opt/rehearse/.env.production` unchanged. Never rely on the old default tag.
GitHub main at switch was `73e89d2084c52ed6a71153c0cc323c20ff427dd4`.
The subsequent receipt commit changes documentation only.

- Git archive SHA-256 `8f181bc0d0bac85b93e6e6171c21dda18b4ff4c5456216f92960b0e9a9b5a228`.
  Slow full transfer stopped before extraction. Reconstructed identical archive
  using digest-checked existing bytes, verified full hash, extracted into an
  empty release directory. Post-switch all 1,010 files compared by name and
  SHA-256 with zero missing, extra or changed files.
- App `sha256:5e0036a52ab05c1730a1f665ac47ee155dfcaae4c0a9b9095b7f6d7698f29ae5`.
  Tools and retention scheduler
  `sha256:79782fd7adb0c0ffe1da592fa208e9501681926cca572bbb190a3d760c02ce1a`.
  Development and production Compose configs, both builds, production
  validation, isolated candidate health, session and route checks passed.
  Initial map count assertion expected eight. Verified all nine image files
  by path and SHA against source, eight registered plus the separate
  ets-volume3-practice-test-b-listening-v1 file. No registry change.
- Backup `/opt/rehearse/.backups/pre-lfl202-73e89d2-20261228-212037.dump`
  mode 0600, 6,925,286 bytes. Checksum, listing and full restore decode passed.
  All 67 migration IDs matched, no migration executed. Only app and scheduler
  recreated with --no-deps --no-build --wait. PostgreSQL container unchanged.
  At switch three recent attempts within the wider lookback. Zero unarchived
  in-progress attempts with active section deadlines or Listening starts or
  checkpoints in the last 90 seconds. Before and after, 738 attempts, 565
  completed, 98 unexpired sessions.
- App healthy, scheduler running, digests matched. Live provider canary
  and public teaser passed before and after. Public health, anonymous
  session, login and register passed. Dashboard and Teaching 307, Learning
  Station 404. Public session chunk 0zfux9ehaozyr.js matched candidate
  SHA-256 `a710b13b745aff9be4c1753b4146c74b62e628a896a58c020e31fa5154bbac49`.
  Authenticated focus checks were local only. No live learner attempt or
  classroom acceptance claimed. Personal Listening review remains open.

Rollback app only with project rehearse, same env file, explicit tag lfl199,
previous .releases/lfl199-52d0daf/compose.production.yaml and
`up -d --no-deps --no-build --wait app`. Keep migration 067. If the scheduler
also requires rollback, its prior image was
`rehearse-tools:d0e8f875cea4671fa59012cde84827d99e2d6282` in .releases/d0e8f87.
Verify digests, health, canary and scheduler after rollback.
