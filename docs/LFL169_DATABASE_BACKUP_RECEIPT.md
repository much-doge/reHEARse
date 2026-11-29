# LFL-169 Hosted database dump and B2 backup

Date: 2026-11-29 16:30 WIB (Asia/Jakarta)
Status: operational on PCT128; restore path proven

## Destination

Dumps go to the **private** Backblaze B2 bucket `miko-backup`:

```text
was-b2:miko-backup/rehearse/db/hosted/YYYY/MM/rehearse-hosted-YYYYMMDD-HHMM-{day|night|manual}.dump
```

They do **not** go to `najala-dumpster`. That bucket serves public media, and
D-014 explicitly forbids putting backups, learner evidence or credentials
there. The laptop reaches the same private path through the
`mdl-practice-b2` rclone remote.

Each dump has a sidecar `.sha256` file with the digest, name and byte size.

## Schedule

Installed on PCT128 (LXC 128, host timezone `Asia/Jakarta`):

```text
/etc/cron.d/rehearse-db-dump
0 6  * * * root /usr/local/sbin/rehearse-db-dump.sh day
0 18 * * * root /usr/local/sbin/rehearse-db-dump.sh night
```

- Script: `/usr/local/sbin/rehearse-db-dump.sh`
- Log: `/var/log/rehearse-db-dump.log` (0600)
- Local copies: `/opt/rehearse/.backups` (0600), kept 7 days
- Remote copies: kept 30 days
- The script takes a `flock`, writes `pg_dump -Fc`, checks `pg_restore --list`,
  uploads, and compares local and remote byte sizes before logging `ok`.

## First dumps

| Dump | Size | SHA-256 |
| --- | ---: | --- |
| `rehearse-hosted-20261129-0926-manual.dump` | 5,571,748 | `3b0101d93371706b6be5e99fc0ba72bf7fe15f9c42194426e80b33fb475a886b` |
| `rehearse-hosted-20261129-0929-day.dump` | 5,572,102 | `53fc0de2ccaed0a74444190d9fe545a999cb3401b61b858ed9b1523a8a84a80b` |

Both were downloaded back from B2; the manual dump’s hash matched on the
laptop. The day dump’s remote `.sha256` matched its contents.

## Restore proof

The day-1 manual dump was restored into a throwaway `postgres:18-alpine`
container as user `listening` with `--no-owner --no-privileges`:

```text
users=215
assignments=327
diagnostic_attempts=536
diagnostic_results=414
protefl_attempts=57
migration=059_publish_toefl_exercise_package_2_v3.sql
```

This is the same Postgres major version as dev1, so the dump is usable for the
fallback database.

## Dev1 emergency restore

Helper: `scripts/rehearse-dev1-restore-from-b2.sh`

```text
./scripts/rehearse-dev1-restore-from-b2.sh              # download + verify only
./scripts/rehearse-dev1-restore-from-b2.sh --yes        # replace dev1 DB
./scripts/rehearse-dev1-restore-from-b2.sh --yes 2026/11/<name>.dump
```

The `--yes` path takes a safety dump of the current dev1 database first, stops
the app, recreates the `public` schema, restores with `--no-owner`, restarts the
app through the dev1 override, and prints row counts. It never runs
`seed-demo`.

Dry run on 2026-11-29 selected and verified
`2026/11/rehearse-hosted-20261129-0929-day.dump` with the expected SHA-256.

## Dev1 state

Dev1 containers were absent (the `rehearse_listening_db_v18` volume was
intact). The database container was recreated, migration 059 was applied, and
the app returned to healthy with package 2 v3 published. Dev1 is available as
the fallback again.

## Not verified

- The first scheduled cron firing (06:00 and 18:00 WIB) has not happened yet.
- The live `--yes` restore path was not run against the current dev1 data;
  restore mechanics were proven in the scratch database instead.
