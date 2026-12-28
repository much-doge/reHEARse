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
