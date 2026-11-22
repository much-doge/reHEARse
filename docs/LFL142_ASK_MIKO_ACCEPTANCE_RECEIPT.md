# LFL-142 — Ask Miko acceptance and release receipt

Status: deployed on PCT128 as `rehearse-app:d0e8f875cea4671fa59012cde84827d99e2d6282`, with the matching Ask Miko retention scheduler image.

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

## Production deployment

Read-only preflight found the prior app image at LFL-125, PostgreSQL healthy on
the existing `rehearse_rehearse_postgres` volume, migration 047 as latest, and
20 GB free. The documented LAN binding and public HTTPS health checks returned
HTTP 200. The app binds to `192.168.8.63:3001`, not loopback.

- Created `/opt/rehearse/.backups/lfl142-pre-migration-20261122.dump` as a
  reHEARse-only custom-format backup. Its 4,172,681 bytes passed
  `pg_restore --list` using the PostgreSQL 18 image.
- Built the app and tools images from the committed archive. The archive
  excluded the entire `output/` tree, including the user's presentation and
  PDF artifacts. The new versioned release directory also has no `output/`.
- Stopped only the reHEARse app during migration. Applied migrations 048–052
  to the existing database.
- Aggregate attempts/events/results before and after migrations were exactly
  243 / 17,732 / 170, with matching row digests. No diagnostic records were
  changed by the migrations.
- Started only `rehearse-app:d0e8f875cea4671fa59012cde84827d99e2d6282` and
  the matching `ask-miko-retention-scheduler`. PostgreSQL retained the same
  container and volume. Every non-reHEARse running container ID matched its
  pre-deploy snapshot.
- The app is healthy; LAN and public HTTPS `/api/health` both return HTTP 200.
  Signed-out `/admin/ask-miko` returns 404, the learner Ask Miko API returns
  401, and the public teaser API returns 200.
- Inserted one content-free synthetic session with a three-second expiry.
  The deployed scheduler removed it at expiry after receiving the database
  notification. No transcript/message content was inserted for this canary.
- During the post-restart audit, live traffic advanced aggregate counts to
  244 attempts / 17,814 events / 170 results. Compared with the migration
  snapshot, one attempt and 82 events had been appended. The 17,732 pre-deploy
  events still match their original digest, and the result count/digest is
  unchanged. No learner identifiers, answers, or event contents were read.

## Remaining human and provider evidence

- No controlled live AI provider canary was performed. The owner later supplied
  a homepage-teaser transcript recorded in
  [LFL-143](./LFL143_ASK_MIKO_TEASER_SEMANTIC_FAILURE_RECEIPT.md): Ask Miko
  answered a pasted TOEFL multiple-choice question with option A although the
  owner reports C as the key, gave a confident rationale, and repeated A after
  the learner corrected it. The homepage teaser may answer pasted questions,
  so this is a factual-accuracy and correction-handling failure, not a
  Test Center key-disclosure finding. The transcript's originating environment
  was not independently verified; AM-03 semantic acceptance is failed.
- Local provider tests confirm `store: false`, the source payload contract,
  and rejection of direct keyed-answer patterns; they do not establish factual
  correctness or robust response to learner corrections.
- The homepage teaser was visually reviewed at desktop size. Narrow-phone
  rendering, keyboard-only use, screen-reader announcements, authenticated
  learner/teacher/admin browser screens, and a real classroom journey remain
  human acceptance gates.
- Production is deployed and healthy; that does not claim a classroom pilot.

## Rollback and preservation

The previous app image is retained as
`rehearse-app:4af3251e1c6f0a4fea1221092c9c772136d5fd0a`. To roll back source,
stop only the new app and scheduler and recreate the prior app from the prior
release/config. Keep migrations 048–052 and their data in place; do not restore
the database backup over the live database and do not remove the PostgreSQL
volume. Cloudflare, Writing Analysis Studio, other containers, networks, and
volumes were not changed.
