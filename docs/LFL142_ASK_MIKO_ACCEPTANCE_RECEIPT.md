# LFL-142 — Ask Miko acceptance and release receipt

Status: local acceptance and container verification complete; PCT128 release
pending.

## Scope

Complete AM-01 through AM-04 acceptance work that can be verified without a
real class, repair the Vitest path-alias failure, and prepare the approved
Proxmox release. Preserve the three pre-existing dirty workshop presentations
and the untracked Reading TTS PDF. They are excluded from this work and from
the deployment artifact.

## Implementation and local evidence

- Added stable Vitest aliases for `@/` and `@protefl/`. Added application and
  provider tests covering unsafe keyed replies, schema/output validation,
  provider `store: false`, source/context payloads including Structure
  underlines, direct-learner prompting, and absence of learner identifiers.
- Added learner and assigned-teacher route tests for role checks, authenticated
  identity, same-origin writes, no-store reads, required stable retry IDs, and
  delegation to the ownership-checked adapter operations.
- `./node_modules/.bin/eslint .` — passed.
- `./node_modules/.bin/tsc --noEmit` — passed after the Next build completed.
  An earlier concurrent run overlapped generated `.next/types` and failed;
  the serial rerun passed.
- `./node_modules/.bin/vitest run` — 64 files, 269 tests passed.
- `./node_modules/.bin/next build` — passed; the Ask Miko home, learner,
  teacher, and admin routes are included in the production route manifest.
- `docker compose config --quiet` — passed.
- `node scripts/generate-naming-inventory.mjs` — generated 30,710 identifier
  entries after the new tests and resolver config.
- Applied migrations 001–052 to fresh, uniquely named local acceptance
  databases in the existing local reHEARse PostgreSQL container. The existing
  `lfl124` database was not changed.
- Synthetic teaser-store/worker acceptance passed: three successful exchanges
  are allowed; provider failure remains retryable and does not consume a
  round; the one-year clock begins with the first persisted turn; the archive
  lists the conversation; a fourth exchange is denied; and a running worker
  deletes a synthetic row at its scheduled two-second expiry after a database
  notification.
- Synthetic completed-attempt adapter acceptance passed for incorrect and
  omitted items in Listening, Structure, and Reading. The provider context
  contains the reviewed Listening transcript, Reading passage, and exact
  Structure underlines; it contains no learner or attempt ID and no audio.
  Learner state omits keyed answer fields; an unrelated learner is denied; an
  assigned teacher can reply; a repeated teacher retry ID creates no duplicate;
  teacher guidance appears in later provider history; unread state is set and
  cleared by learner read; and attempt/result data remain unchanged.
- Reviewed the homepage at desktop size in a local browser. The Ask Miko
  section, text-only prompt, three-round count, one-year provider/storage
  notice, and personal-information reminder are visible.

The completed attempt used a synthetic database fixture rather than a full
140-question timed playback attempt. No live OpenAI call or semantic evaluation
of real provider output was performed. Browser checks did not cover a real
learner/teacher/admin class, narrow-phone layout, keyboard-only operation, or a
screen reader. These remain explicitly separate acceptance evidence.

## Production preparation

Read-only preflight on 2026-11-22 confirmed PCT128 running, the current app
image at LFL-125 (`4af3251e1c6f0a4fea1221092c9c772136d5fd0a`), PostgreSQL
healthy on the existing `rehearse_rehearse_postgres` volume, migration 047 as
the latest applied migration, and aggregate counts of 243 diagnostic attempts,
17,633 events, and 170 results. The documented LAN binding and public HTTPS
health checks returned HTTP 200. The loopback health check was not applicable
because the app binds to `192.168.8.63:3001`.

The production filesystem had 20 GB free. No production data or services have
been changed at this checkpoint. Before release, create and validate a
reHEARse-only custom-format PostgreSQL backup; build from a committed source
archive that excludes `output/`; apply only migrations 048–052; preserve the
existing PostgreSQL volume and unrelated services; and deploy only the app and
Ask Miko retention scheduler.

## Remaining evidence

- Production backup, migrations 048–052, app/scheduler deployment, health and
  access checks, unchanged aggregate attempt/event/result data, and release
  rollback information.
- Semantic evaluation of live provider output with a synthetic question.
- Human review on a narrow phone, keyboard-only and screen-reader checks, and
  a real learner/assigned-teacher classroom journey.

No learner, teacher, or classroom acceptance is inferred from automated checks.
