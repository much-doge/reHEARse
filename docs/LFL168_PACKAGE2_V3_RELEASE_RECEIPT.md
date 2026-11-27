# LFL-168 Package 2 v3 release

Date: 2026-11-27 21:50 WIB (Asia/Jakarta)
Status: deployed to dev1 and hosted main; public title cleaned

## Release

- Package code: `toefl-exercise-package-2-v3`
- Version: 3
- Public title: **TOEFL Exercise Package 2** (no internal “Reviewed” wording)
- Content: immutable copy of v2 with Listening Q27 options B and D corrected
  from “She” to “He”. The professor’s measured voice is male (~104–128 Hz);
  key B remains correct. See LFL-167.
- Manifest: `version: 3`, `form: TOEFL Exercise Package 2`, question-file hash
  and content hash recomputed.
- Migration `059_publish_toefl_exercise_package_2_v3.sql`: inserts v3 as
  published, sets the clean title on v2, and hides v2 for new assignments.
  Existing v2 assignments and attempts stay pinned to their content hash.

## Deployment

Hosted main (`rehearse.najala.org`, PCT128 LXC 128):

- Release tree `/opt/rehearse/.releases/lfl168`, based on `cb88757-lfl162`
  with the LFL-166 code patch and the v3 content.
- Images built in the guest: `rehearse-app:lfl168` (588 MB),
  `rehearse-tools:lfl168` (916 MB).
- Migration 059 applied; `app_migration` head is 059.
- `rehearse-app-1` healthy on `rehearse-app:lfl168`, zero restarts.
- Public `/api/health`, `/`, `/login` return 200; `/test-center/teaching`
  returns 307; Ask Miko teaser returned 200 in 14.1 s.

Dev1 fallback (`dev1-rehearse.najala.org`):

- Image `rehearse-app:lfl168` (digest `sha256:e0dacff…`), migration 059
  applied, healthy, public 200.

## Database state

| Code | Version | Title | Status |
| --- | ---: | --- | --- |
| toefl-exercise-package-2 | 1 | TOEFL Exercise Package 2 | hidden |
| toefl-exercise-package-2-reviewed | 2 | TOEFL Exercise Package 2 | hidden |
| toefl-exercise-package-2-v3 | 3 | TOEFL Exercise Package 2 | published |

## Rollback

Hosted: restore `REHEARSE_IMAGE_TAG` from
`/opt/rehearse/.env.production.pre-lfl168` (previous container image
`rehearse-app:cb88757-lfl162` remains on the host) and recreate the app.
The migration is additive; to unpublish v3 without deleting it, set its status
to `hidden` and re-publish v2.

## Not verified

- Authenticated teacher dashboard was not visually inspected; the resource
  rows above are the database evidence for the clean title.
- A live candidate retake across a Part B/C cluster was not browser-tested.
