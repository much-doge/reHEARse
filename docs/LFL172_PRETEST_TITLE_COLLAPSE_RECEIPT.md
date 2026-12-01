# LFL-172 — one assignment name for the Dec 01 pretest

Date: 2026-12-01. Scope: hosted (`rehearse.najala.org`, PCT128) and dev1.

## What was wrong

The teacher types an invite title, and that title is copied onto the assignment.
The Dec 01 pretest was handed out one candidate at a time, each with the
candidate's name appended, so a single assignment to *TOEFL Exercise Package 1*
was split across nine titles:

```text
Pretest Dec 01 - Evening Class        (4 candidates)
Pretest Dec 01 - Hadi Dohmad          (1)
Pretest Dec 01 - Imas Hartati         (1)
Pretest Dec 01 - Nisrina Hanifah      (1)
Pretest Dec 01 - Oyoi Yuliana Dewi    (1)
Pretest Dec 01 - Puji Murniati        (1)
Pretest Dec 01 - Wulan Mayasari       (1)
Pretest Dec 01 - Yorida Saridewi      (1)
```

The teaching catalog groups candidates by `assignment_title`, so this produced
nine filter groups for one assignment, and candidates saw nine different
headings for the same test.

## What changed

`migrations/061_collapse_pretest_dec01_assignment_titles.sql` rewrites every
title matching `^pretest dec 01 - <suffix>` to `Pretest Dec 01`, in both
`protefl_resource_invite` (12 rows, so unclaimed invites cannot reintroduce the
suffix) and `protefl_resource_assignment` (11 rows). The column comment now says
the title is a grouping key and should stay one per assignment.

`assignment_title` is teacher-authored, descriptive, and never used for
authorization (030_assignment_titles.sql), so this changes grouping and the
candidate-facing heading only. Access, delivery scope, attempt windows, resets
and the 333 assignment / 132 invite row counts are unchanged.

Deliberately untouched, because they belong to a different resource
(`ets-volume3-practice-test-a`) and a different test: `Pretest - Nisrina Diva
Adhani` and the two `Diagnostic Pretest <name>` invites.

Merging `Evening Class` into the single title is a consequence of "one name".
The class grouping is recoverable from the pre-change snapshot if the owner
wants it kept apart.

## Applied

Hosted: 12 invite rows and 11 assignment rows updated in one transaction, then
`app_migration` row `061_collapse_pretest_dec01_assignment_titles.sql`. Verified
after: one `Pretest Dec 01` group with 11 candidates, migration count 61, row
counts unchanged.

dev1: same file, 0 rows (its database predates the Dec 01 assignments — it only
holds `Diagnostic Pretest Farizatul Qamariyah`), recorded as migration 61 so the
two sites stay at the same schema version.

## Deployment-path finding

The migration was applied with `psql` plus an explicit `app_migration` insert
rather than through `docker compose run --rm migrate`, because the hosted release
tree cannot run it:

- `/opt/rehearse/migrations/` stops at `037` (37 files) although 60 migrations
  are recorded in `app_migration`;
- `/opt/rehearse` is checked out at `f75779f`, while the running app is
  `rehearse-app:lfl171`;
- `rehearse-tools:lfl171` does not exist on the host, and the production compose
  names the migrate service `rehearse-tools:${REHEARSE_IMAGE_TAG}` — so the
  service would try to pull an image that is not published.

The same file was also copied into `/opt/rehearse/migrations/` so the tree
carries it. Rebuilding the migrator image is a separate repair; it is not needed
for this change and was not attempted on production.

## Backup

- `/opt/rehearse/backups/hosted-pre-061-20261201T131420Z.dump` (5.6 MB, 0600),
  copy at `backups/` in the repository (gitignored).
- `pre061-assignments.csv` (12 rows) and `pre061-invites.csv` (15 rows): the
  exact titles as they were, for reversal.

## Not verified

- The teacher catalog and the candidate heading were read back in SQL, not in a
  browser. An authenticated look at `/test-center/teaching` is still owed.
- Whether the owner wants the Evening Class sub-group preserved.

## Update 22:00 WIB — migration artifacts repaired

The deployed release tree `/opt/rehearse/.releases/lfl171` carried migrations
through 060, and no `rehearse-tools:lfl171` image existed; the 061 row in
`app_migration` therefore could not be reproduced from the deployed artifacts.

Repair:

- copied `061_collapse_pretest_dec01_assignment_titles.sql` into the release
  tree (now 001–061, no gaps);
- built `rehearse-tools:lfl171` and confirmed the image lists 061;
- created a scratch database, ran the normal migrate service from the release
  tree, and reached `061_collapse_pretest_dec01_assignment_titles.sql` with 62
  public tables and 7 resources; dropped the scratch database.

The earlier sentence that the tree “stops at migration 037” was wrong; it
carried 001–060. The preimage directory `/opt/rehearse/backups` is 0700 and the
two CSVs are 0600.
