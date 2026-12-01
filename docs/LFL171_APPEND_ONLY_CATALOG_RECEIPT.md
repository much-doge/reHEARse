# LFL-171 Append-only package revisions in the catalog and on dev1

Date: 2026-12-01 19:15 WIB (Asia/Jakarta)
Status: deployed to hosted and dev1

## What was wrong

Package 2 was published as a duplicate v3 resource and v2 was hidden. On the
hosted site migration 060 / LFL-170 had already turned that into an append-only
lineage, but two problems remained:

1. Dev1 was still on lfl168 / migration 059: v3 published as a separate resource
   and v2 hidden with active assignments. The fallback did not have the D072
   delivery path.
2. The teacher management list still rendered the legacy revision rows as
   separate entries. The screenshot showed “v2 hidden, 40 active assignments”
   above “v3 published, 0 assignments”, which looks like a lost cohort even
   though learner delivery resolved correctly.

D072 already records the rule: append an immutable revision under the same
identity, never duplicate-and-hide, never require reassignment. An addendum now
also fixes the staff-facing presentation: the management list resolves legacy
rows to the identity and aggregates their assignments.

## Code

`listManagedResources` now:

- excludes rows listed in `protefl_diagnostic_legacy_resource` from the catalog;
- counts assignments across the identity and its legacy revisions;
- maps candidate rows to the identity resource so the cohort stays under the
  single package entry.

Tests assert the legacy exclusion and the candidate identity mapping.
D072 has an addendum covering the staff view.

## Verification (hosted, real data)

| Check | Result |
| --- | --- |
| v2-assigned learner (`ne.windianto@gmail.com`) | one entry: code `toefl-exercise-package-2-reviewed`, **version 3**, status **published**, title “TOEFL Exercise Package 2” |
| Teacher catalog row | one row: `toefl-exercise-package-2`, version 3, published, **40 active assignments** |
| Historical attempts | 67 pinned to `toefl-exercise-package-2-reviewed` (v2), 5 pinned to `toefl-exercise-package-2-v3` |
| Public routes | health 200, home 200, login 200, teaching 307 |
| Ask Miko | teaser 200, no error |
| App logs | no protected-audio or migration errors |

The learner’s entry keeps the v2 code because the assignment was issued against
that legacy row; delivery resolves it to revision v3. That is the intended D072
behaviour, not a duplicate catalog entry.

## Deployment

| Target | Image | Migration | Notes |
| --- | --- | --- | --- |
| Hosted PCT128 | `rehearse-app:lfl171` (`65588ef3f2ff`, 213 MB) | 060 | release `/opt/rehearse/.releases/lfl171` from lfl170 + catalog patch; healthy |
| Dev1 | `rehearse-app:lfl171` (`d72b81161777`) | 060 | safety dump `backups/dev1-pre-060-20261201.dump`; healthy |

The hosted `.env.production` had **zero** `TEST_CENTER_AUDIO_*` entries even
though the running container had all six. They were persisted (backup
`.env.production.pre-audio-env`) so a restart cannot silently drop protected
audio configuration.

Dev1 needs the same six values. They live in the ignored, mode-0600 override
`.secrets/dev1-audio-20261201.yaml`; start dev1 with all three compose files:

```text
docker compose -f compose.yaml \
  -f .secrets/dev1-showcase-override-20261127.yaml \
  -f .secrets/dev1-audio-20261201.yaml up -d --no-deps app
```

## Not verified

- Authenticated browser rendering of the collapsed teacher list (the catalog
  SQL above is the evidence; no teacher session was used).
- Actual audio playback from the private bucket on dev1.
- The opt-in PGlite revision integration test remains skipped; the SQL proof
  above was run against the hosted Postgres.

## Rollback

Hosted: restore `REHEARSE_IMAGE_TAG` from `.env.production.pre-lfl171` and
recreate the app. `rehearse-app:lfl170` remains on the host. Dev1: restore the
safety dump and redeploy lfl168 if the catalog change itself is at fault.
Migration 060 is additive (tables, view, function); reverting the code leaves
them unused rather than destructive.
