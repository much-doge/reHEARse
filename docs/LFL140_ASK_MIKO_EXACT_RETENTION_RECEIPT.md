# LFL-140 — Ask Miko teaser expiry scheduler

Status: source implementation checkpoint. Production migration, scheduler, and
timed expiry evidence are recorded in the later [LFL-142 receipt](./LFL142_ASK_MIKO_ACCEPTANCE_RECEIPT.md).

## Changes

- Added migration 051, which emits the payload-free
  `ask_miko_teaser_retention_schedule` PostgreSQL notification when a teaser
  session is inserted or its expiry changes.
- Added `scripts/ask-miko-retention-scheduler.mjs`. It listens before its
  initial scan, deletes all expired sessions using `clock_timestamp()`, queries
  the next expiry from PostgreSQL, and schedules a timer for that duration.
  Notifications reschedule the timer when a new expiry arrives. A reconnect
  failure exits so Compose's restart policy starts a fresh worker and rescan.
  Cascading foreign keys remove the conversation and message text in the same
  database deletion.
- Added the restartable `ask-miko-retention-scheduler` service to development
  and production Compose. It uses the existing migrator image and needs only
  database access; it does not receive the AI provider key or read transcript
  contents.
- Updated deployment instructions. Request-time expiry enforcement and cleanup
  remain as a fallback if the scheduler is not running.

## Verification and limits

- `node --check scripts/ask-miko-retention-scheduler.mjs` — passed.
- `docker compose -f compose.yaml config --quiet` — passed.
- Production Compose configuration validation with dummy non-secret values —
  passed. The protected `.env.production` file is not present in this workspace,
  so its actual configuration was not inspected.
- `git diff --check` — passed.
- Automated tests were not run and none were added.
- Migration 051 is not applied, and the scheduler is not deployed. Runtime
  expiry execution therefore remains unverified. While deployed and connected,
  the worker schedules deletion from the stored database expiry and checks the
  cutoff with PostgreSQL's clock. Actual deletion can still be delayed if the
  database, worker, host, or process is unavailable at that moment; restart
  recovery deletes overdue rows before scheduling the next expiry.

## Privacy, operation, and rollback

Only the random session digest and expiry values are inspected by the scheduler.
It never selects or logs transcript text or identifiers. PostgreSQL's cascading
delete removes both transcript messages and the parent session when the expiry
is reached. Admin and public read paths continue to deny expired records even
before the scheduled physical deletion runs.

Before migration application, rollback is a source revert. After application,
the worker can be stopped or reverted while request-time cleanup remains; keep
the notification function and trigger unless the scheduler is also removed.
Do not claim exact-time production behavior until migration 051 and the
restartable Compose service are deployed and observed.
