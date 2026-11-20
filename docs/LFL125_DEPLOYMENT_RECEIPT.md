# LFL-125 — Listening recovery production deployment

Date: 2026-11-21. Status: deployed; device/classroom acceptance pending.
The owner explicitly requested deployment after local acceptance. The intervening
Proxmox/Codex hosting question was withdrawn as a wrong-chat message.

## Artifact and target

- Source: `4af3251e1c6f0a4fea1221092c9c772136d5fd0a` (implementation `054b248`).
- Target: PCT128, Compose project `rehearse`, existing production environment.
- Release: `/opt/rehearse/.releases/4af3251e1c6f0a4fea1221092c9c772136d5fd0a`.
- App: `rehearse-app:4af3251e1c6f0a4fea1221092c9c772136d5fd0a`.
- Running image digest:
  `sha256:71fa866ee6e1ebbdb78b83a2cc5c7f61dd8ef5234076cce5090afc8505fc7202`.
- Previous app: `rehearse-app:aa56e9166719205b36c770320db579c31e2fd68f`.

The release was independently copied from the known active release and overlaid
with the committed 21-file delta. All 21 transfer checksums passed. Unrelated
local presentation/PDF changes were excluded. No GitHub push, Cloudflare change,
new production account, assignment or synthetic production attempt was created.

## Rollout and preservation

Production Compose validation, app/tools builds and the production-configuration
validation command passed with secrets omitted. Protected scoped backup:
`/opt/rehearse/.backups/lfl125-before-047-20261121.dump`.
Its pg_restore listing validation passed before the app stop.

Only reHEARse's app was stopped for migration and cutover. PostgreSQL stayed up.
Migration `047_diagnostic_listening_playback.sql` was the only pending migration
and applied successfully. While the app was stopped, before/after snapshots of
attempt count, event count, result count and ordered result-data digest matched.
All 223 pre-existing attempts retained the `legacy` Listening window policy at
cutover. New attempts default to `checkpoint-v1`; saved answers/results were not
regraded or rewritten. The admin Play/Pause preference is enabled by default.

Before/after running-container ID comparison showed only reHEARse app changing:
`f98f0a53d28a` to `f83085a575c0`. reHEARse PostgreSQL remained `b8d72c028dc2`.
Writing Analysis Studio services, Consumer gateway/worker/API/database and the
other running app retained their container IDs. No host services, networks or
volumes were modified. Operational snapshots are retained in the release tree;
no participant-level records were copied into this receipt.

## Live checks

- New app container: healthy, named image/digest verified.
- LAN `/api/health`: ok.
- Public `https://rehearse.najala.org/api/health`: ok.
- Anonymous Test Center: 307 sign-in redirect.
- New playback POST with correct public Origin but no session: 401.
- Admin playback-policy POST without an authenticated admin: 403; no setting change.
- Compiled playback route present in the running image.
- `.secrets` and private import/STT staging absent from the running image.

Authenticated recovery, single-Play presentation and fault tests were performed
locally as recorded in the implementation receipt. No production learner was
impersonated to repeat them. Actual Android notification/lock-screen behaviour,
Firefox and classroom/WAN audio concurrency remain unverified. Deployed does
not mean classroom accepted.

## User and operator continuation

Reload Test Center to receive the new player. Existing attempts preserve their
original window rules; their first recovery starts from the historical saved
marker and subsequent progress is checkpointed. New attempts use the complete
checkpoint/window policy. Learning Play/Pause remains enabled.

The admin teaching workspace has “Allow Play/Pause in Test Center”. Enabled is
the default; disabled offers initial Play without voluntary Pause, with Resume
still available after interruptions. The setting is pinned when Listening begins.

Backups and both images are retained. Once new-policy attempts exist, use a
checkpoint-compatible build for rollback; the earlier image does not understand
the new policy. Do not restore an old database over new attempts or remove the
checkpoint table to roll back an app. Never operate on other Compose projects.

Implementation/tests: `docs/LFL125_LISTENING_RECOVERY_RECEIPT.md`.
Design: `docs/LFL125_LISTENING_RECOVERY_PLAN.md`. Decision: D053.
