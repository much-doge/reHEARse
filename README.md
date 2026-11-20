# reHEARse

reHEARse is a digital TOEFL ITP and ProTEFL preparation platform. The public
homepage introduces the preparation offering in Indonesian; the authenticated
learning and Test Center experiences remain English-only. Listening practice
continues to use the focused learning loop below, while formal diagnostic
attempts and results stay inside the separately bounded ProTEFL Test Center.

The first loop is:

`listen → jot/reconstruct → diagnostic guidance → relisten → revise → compare`

Start with [the product specification](docs/PRODUCT_SPEC.md), then read
[the delivery plan](docs/DELIVERY_PLAN.md) and [architecture](docs/ARCHITECTURE.md).
For current work, begin with [the continuation guide](docs/CONTINUATION.md)
and [project control](docs/PROJECT_CONTROL.md). To add a new assessment, use
[the package checklist](apps/protefl-center/docs/NEW_PACKAGE_CHECKLIST.md)
and [the full bootstrap guide](apps/protefl-center/docs/FULL_TEST_BOOTSTRAP.md).
Recorded release evidence and pending acceptance gates live in
[the change ledger](docs/CHANGE_LEDGER.md), with per-feature receipts.

## Run the MVP

```sh
docker compose up --build
```

Open <http://localhost:3000>, create a local learner account, and use the
published sample activity. The Compose path runs PostgreSQL migrations before
seeding its local demo roles and starting the application.

### Local demo accounts

These credentials are intentionally known and only for the local Compose MVP:

| Role | Email | Password |
|---|---|---|
| Learner | `student@rehearse.local` | `ReHEARse-Learner-2026!` |
| Teacher | `teacher@rehearse.local` | `ReHEARse-Teacher-2026!` |
| Admin | `admin@rehearse.local` | `ReHEARse-Admin-2026!` |

The seeder requires `ALLOW_DEMO_SEED=true`; these accounts are local demo
fixtures, not production credentials. Preserve production users and attempts;
never run demo seeding or first-install bootstrap on an existing deployment.

The application includes persistent listening practice and a separately bounded
Test Center with registered diagnostic packages, assignments, timed delivery,
review, retakes and teacher controls. See [the Test Center overview](apps/protefl-center/README.md)
for the implemented boundary. Production releases are recorded on PCT128;
per-feature browser/classroom gaps remain explicit in their receipts.

## Import activities and move audio off-host

Activity content uses the versioned `listening-activity-package.v1` JSON
contract. See [the import guide](docs/IMPORTING_ACTIVITIES.md) and the checked-in
example under `imports/examples/`.

This activity-import route is separate from diagnostic test packages. Test Center
audio currently uses protected bundled assets. For learning activities,
Backblaze B2 is supported through its S3-compatible API. With
`MEDIA_STORAGE_PROVIDER=s3`, imports upload audio to a private bucket and the
authorized media route redirects learners to a short-lived signed B2 URL. The
application host therefore authorizes playback but does not relay the audio
bytes.

Production learning activities use the configured public object prefix rather
than the optional private signed-URL mode described above; see the import and
deployment guides for the respective configuration.
