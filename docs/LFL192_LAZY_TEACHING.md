# LFL-192 — Load Teaching participants on expansion

Source complete only. No migration, production switch, fallback change or push. Baseline 37f106b / lfl193. Rollback: retain lfl193 and the current provider models.

LFL-068 deferred histories; LFL-191 narrowed scores but still awaited the whole roster even for collapsed cards. Teaching now requests the authorized catalog and counts only. Expanding a card mounts a cancellable loader for GET /api/test-center/teaching?view=roster&resourceId=<UUID>. Expanded intentionally loads all opened cards. A successful roster stays in component state until navigation/reload. Failed reads offer Retry; collapsing cancels pending work. Generated-code claimant jumps open the canonical package and wait for the roster before focusing history. Assignment suggestions still load separately. No change to score or reset calculations.

Private no-store; staff identity comes from the session. 401 signed out, 404 learner or unavailable card, 400 malformed ID, 503 read failure. The assignment query filters active grants by staff and resolved resource ID. A request for an invisible resource returns no card.

Verification: red catalog test (two reads instead of one), red route test (400 instead of 200), both green. pnpm check passed: lint, typecheck, 684 tests passed / 2 skipped, Next build, hosted Ask Miko teaser OK. Regenerated naming inventory.

Isolated PostgreSQL 18 migrated through 064, two synthetic teachers, 376 assignments plus one belonging to the other teacher. Chromium production builds: desktop initial decoded HTML 179,384 bytes with participant marker before, 15,325 without it after. 1366 and 390 px: no initial roster request; expanded one package, forced first 503, retried successfully, 376 rows excluding the other teacher, reopen without refetch, no horizontal overflow or page errors. Code claimant jump opened the intended participant at both widths, including after retry. Local fixture only, not a hosted latency measurement. Live authenticated journey, admin and classroom acceptance remain open.
