# Production deployment (LFL-006)

## Mandatory release gate (D075, LFL-201)

1. Verify the working branch on GitHub per RECORDING_CONTRACT.md. Fetch
   main and pin the full reviewed release SHA reachable from GitHub main.
   Record local HEAD, remote main, selected SHA and the authorized scope.
2. Inspect the running Compose project, image digest, release directory,
   migration state and previous receipt read-only. Compare actual build
   inputs with the recorded Git tree, including extra and missing files.
   Exclude secrets, data and build output from source comparison. A tag or
   ancestry check alone cannot establish parity.
3. Block on unexplained drift. Preserve and review server-only differences,
   reconcile them in Git, push and verify before replacing the live tree.
   Account for every intervening commit in the release receipt as included,
   already live, non-runtime, or explicitly held with owner, reason and
   follow-up. Review both commit history and the resulting file diff.
4. Build from a clean checkout of the pinned SHA. No copied deltas, edited
   release directories or unrecorded exclusions. Keep drafts on pushed
   branches or disabled behind reviewed defaults. If a held feature is
   exposed by the candidate, stop and resolve in source before release.
5. Require deployment authorization, project checks, migration review,
   backup and rollback plan before switching. Verify the running digest,
   migration state, smoke checks and affected journeys after switching.
   Record the source SHA, image digest, migration, checks, gaps and rollback
   in the receipt. Update CONTINUATION.md and CHANGE_LEDGER.md, commit,
   push and verify. Report any remaining delta against GitHub main.

## Original installation

This is the original installation baseline. For an existing production stack,
read `docs/CONTINUATION.md` and the latest deployment receipt in
`docs/CHANGE_LEDGER.md` first. Current releases use named app images and release
trees; discover the active paths read-only. The installation commands below
include first-time account bootstrap and are not an upgrade recipe. Preserve
PostgreSQL and active sessions/attempts; deploy only the reviewed app artifact
and independently reviewed additive migrations. The final LFL-006 classroom
statement below is historical, not a current repository-wide status.

Target: PCT128, /opt/rehearse, project rehearse. Proxmox is only an SSH
transport for guest commands. All deployment operations execute in the guest.
Never operate on Writing Analysis Studio, its port 8000, networks or volumes.

## Configuration and validation

Production secrets live in .env.production (Git-ignored, mode 600), outside
Docker build context. Do not print resolved Compose config or container env.
Run pnpm check, development and production Compose config --quiet, and build
the runner/migrator images before starting services. Keep the
`ask-miko-retention-scheduler` service running with the app; it schedules
anonymous Ask Miko transcript deletion against PostgreSQL expiry timestamps.
Production startup checks
strong generated database/session secrets, secure cookies, an HTTPS origin,
and explicit OpenAI provider/key/model. PostgreSQL waits for that gate.

### Ask Miko provider gate (mandatory)

LFL-191: `pnpm build` now requires a real public production teaser reply after compilation. A cached Docker layer does not repeat it; run `node scripts/ask-miko-smoke.mjs` outside Docker for every release and after switching. The build tests the currently running site, not the candidate. No secrets in build layers. This probe uses a synthetic public turn and needs network access. The laptop watchdog runs the same script every two hours while Hermes is available; it cannot replace release checks.

`/api/health` only proves the Next.js process is alive. It does not prove the
configured OpenAI model still exists or can return Ask Miko's JSON schema. A
retired model returns HTTP 404 from `/v1/responses`, so every learner turn says
`Ask Miko is temporarily unavailable` while health and public routes stay green.

Before switching the app image or declaring a deployment, run the live schema
canary from the release environment:

```sh
set -a; . /opt/rehearse/.env.production; set +a
node scripts/verify-ask-miko-provider.mjs --live
```

The check fails on a missing/deprecated model or an invalid schema reply. A
successful app health check is not a substitute. If the provider check fails,
do not call the deployment successful; fix `OPENAI_MODEL` (or the key/base URL)
and rerun it. After the switch, send one public homepage Ask Miko teaser from a
browser or a synthetic request and confirm a real Indonesian `ask_miko` reply.

On 2026-12-14 the retired `gpt-5-nano` model produced two
`ask_miko_generation_failed provider_http_404` events while `/api/health` was
200. See `docs/LFL190_ASK_MIKO_PROVIDER_RECOVERY.md`; the current production
model is `gpt-5.4-nano`.

Production has no demo seed. Its one-shot bootstrap refuses to run when any
administrator already exists, never overwrites accounts and omits credentials.
Use the tools profile and bootstrap-admin service once. Preserve generated
administrator credentials in a protected handoff file, then remove the bootstrap
password from the runtime environment file after successful creation.

Default binding is 127.0.0.1:3001. For this deployment the operator explicitly
authorized APP_BIND_ADDRESS=192.168.8.63 so external Cloudflare can reach it.
Check ports with ss before starting. PostgreSQL has no published port.
The operator owns https://rehearse.najala.org and the Cloudflare route to
http://192.168.8.63:3001; no Cloudflare service or DNS is changed by this repo.
Public HTTPS and unmatched Cloudflare ingress are separate verification gates.

## Commands (inside PCT128 only)

```sh
cd /opt/rehearse
docker compose --env-file .env.production -f compose.production.yaml -p rehearse config --quiet
docker compose --env-file .env.production -f compose.production.yaml -p rehearse build
docker compose --env-file .env.production -f compose.production.yaml -p rehearse up -d postgres migrate
docker compose --env-file .env.production -f compose.production.yaml -p rehearse --profile tools run --rm bootstrap-admin
docker compose --env-file .env.production -f compose.production.yaml -p rehearse up -d app ask-miko-retention-scheduler
```

Only public authorized audio uploads to najala-dumpster/rehearse/media. Keep
private manifests and receipts in imports/private and .secrets respectively.
Use OBJECT_STORAGE_* and MEDIA_DELIVERY_MODE=public. Confirm the exact public
base with an anonymous canary before publishing activities. Verify type, length,
SHA-256 and HTTP 206. A successful upload alone is not successful publication.

Test Center listening audio follows
`apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md` C-07 and D073: upload the
exact package bytes outside the app image, declare `listeningAudioObject`, and
verify the object with `pnpm package:audio-object -- ...` before deployment
acceptance. The object is public-read and unlisted, not private.

## Scoped rollback

The operator removes only the reHEARse Cloudflare route. Then:

```sh
cd /opt/rehearse
docker compose --env-file .env.production -f compose.production.yaml -p rehearse stop app ask-miko-retention-scheduler
docker compose --env-file .env.production -f compose.production.yaml -p rehearse stop postgres
```

Preserve rehearse_rehearse_postgres. Do not use down -v, prune, or global cleanup.
Keep the previous reHEARse image tag and config for image rollback; never roll
back additive database migrations by restoring another application's data.
Delete only exact identified canary keys if cleanup is authorized and needed.

Source-complete, container-verified, deployed, provider-verified and classroom-
verified evidence remain distinct. No classroom pilot has occurred.
