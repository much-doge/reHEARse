# LFL-176 deployment

PCT128 · 2026-12-06 · Source commit 151aaca

The production release directory is `/opt/rehearse/.releases/lfl176`. The release combines the five runtime files from LFL-176 with the existing LFL-174 production baseline. A three-way merge preserves the LFL-174 compact results projection in the PostgreSQL adapter. The first build attempt with incomplete source failed typechecking. The final build used the verified overlay and both images built successfully.

- App image `rehearse-app:lfl176`, ID `sha256:588b4d327ee6cc8a616f0d65deccac81c05acffe8c66bffb05307c9978840f17`.
- Pre-migration dump `/opt/rehearse/backups/pre-lfl176-0a8tctwV.dump`. Verified its table of contents with pg_restore. Compose migrator applied additive migration 062.
- Verified zero recent diagnostic events on in-progress attempts before recreating only the app. Used a command-local image tag. PostgreSQL and the retention scheduler stayed running.
- App health was healthy. LAN checks returned 200 for home, health and login, 307 for the signed-out teacher page and 401 for signed-out invite history.
- A read-only production query returned 137 historical invite rows for the admin branch, with 5 active, 66 claimed and 66 expired. No participant names or codes were printed.
- Local lint and Vitest excluded the pre-existing nested worktree. Typecheck and production build passed. Vitest reported 319 passing and one skipped. The production staff browser journey, including code copy and post-claim refresh, remains unverified.

For rollback, use the previous release directory and env file with a command-local `REHEARSE_IMAGE_TAG=lfl174-8453b36` and Compose `up -d --no-deps --no-build app`. Retain migration 062 and its history data.
