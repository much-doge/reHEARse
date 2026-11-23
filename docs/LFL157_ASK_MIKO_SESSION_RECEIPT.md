# LFL-157 — Public Ask Miko session and exchange limit

Status: deployed to PCT128 on 2026-11-24.

## Owner direction

On 2026-11-24, the owner approved ten successful public prompt/reply
exchanges per browser chat, followed by a fresh empty chat after 72 hours from
the first saved prompt. The old chat remains in the anonymous admin archive
until its one-year retention deadline. A pending failed reply expires with the
old chat; its prompt remains archived. The owner explicitly confirmed that
expiry behavior.

This applies only to the public homepage teaser. Learner and teacher Test
Center Miko policies, answer-key behavior, prompts, and replies are unchanged.

## Implementation

- Raised the server-side exchange limit to ten and migrated the existing
  PostgreSQL check constraint from 0–3 to 0–10 without rewriting session rows.
- Enforced a fixed 72-hour lifetime using the database session `created_at`;
  refreshes do not extend it. The first saved visitor prompt creates the
  session and starts both the 72-hour and one-year clocks.
- Rotated expired HTTP-only browser tokens deterministically so concurrent
  stale requests from the same old cookie converge on the same next token.
  The server returns a blank fresh chat while expired messages remain available
  only through the existing admin archive.
- Prevented a provider reply that finishes after expiry from being appended or
  counted. Failed replies remain retryable during the active chat and expire
  with it.
- Added the server-provided expiry to the v2 public teaser view and refresh an
  already-open homepage chat at the deadline. Keep an unsent new draft so the
  visitor can send it in the fresh chat; clear an expired failed-reply draft.
- Kept provider payloads, `store: false`, content-free logs, visitor
  anonymity, one-year archive retention, and Test Center paths unchanged.

## Review and verification

Code review covered intent and standards/safety. The agreed request is met, the
change is scoped to the homepage teaser, and no review findings remain in the
owned diff. The token remains a high-entropy browser bearer value stored only
as a server-side digest; deterministic rotation does not expose transcript
content to the public or provider.

- `corepack pnpm exec vitest run src/adapters/feedback/ask-miko-teaser-store.test.ts src/app/api/ask-miko/teaser/route.test.ts` — 2 files, 4 tests passed.
- `PATH=/tmp/lfl157-bin:$PATH corepack pnpm check` — passed: ESLint, TypeScript, 68 test files / 283 tests, and Next.js production build. The temporary `pnpm` shim delegates to Corepack because this shell did not expose a bare `pnpm` executable.
- PostgreSQL scratch-table check applied the migration's constraint replacement inside a rolled-back transaction: 10 was accepted and 11 rejected.
- `node scripts/generate-naming-inventory.mjs` — 31,609 entries.
- `git diff --check` — passed.

## Deployment

The authorized app-only release used `/opt/rehearse/.releases/9522e19-lfl157`,
based on active release `/opt/rehearse/.releases/8cbcc46-lfl155` with only the
LFL-157 runtime files and migration overlaid. Production Compose validation,
the migrator image, and app image build passed. The deployed image is
`rehearse-app:9522e19-lfl157`, digest
`sha256:6b3399a4ba9c030f18c191626d6dbdb8ad484e5687cd92e7fcca880aca8246cc`.

Before migration, the protected backup
`/opt/rehearse/.backups/lfl157-before-20261124.dump` was created and validated
with `pg_restore --list`; it is 4,406,418 bytes, mode 600. Migration 054 is
recorded as applied, and the live check constraint reports `exchange_count`
between 0 and 10.

Only `rehearse-app-1` was recreated. It is healthy with zero restarts. Its
container ID is `038b442476ab7415f7ee130ec34b6adb86232a6931585c1111ba880cde0df66a`.
PostgreSQL remains container
`b8d72c028dc252b4d53fb7df208e51ca9d0c7af99ea6d87fb7618095603b03e3`, healthy
with zero restarts. The retention scheduler remains
`dbe454009acb673497d74089e1f1538973fac3285304b8af04c9fa6d2b34468d`, running
with zero restarts.

LAN and public HTTPS health checks returned HTTP 200. The public teaser GET
returned `ask-miko-teaser-view.v2`, an empty conversation, and limit 10. The
signed-out admin archive returned 404. A synthetic session created 73 hours in
the past was sent through the public GET route: the response was a fresh empty
chat, and a read-only archive query confirmed the expired transcript remained
present. The synthetic session was then deleted by exact hash; verification
confirmed zero canary rows remained.

Rollback is app-only to `/opt/rehearse/.releases/8cbcc46-lfl155` and image
`rehearse-app:8cbcc46-lfl155` (digest
`sha256:3bdbe23774642d3b34072f721bcb19ece493460d6e0e69270d93ebd215d515f5`).
Migration 054 is additive and remains applied. No authenticated classroom
journey or provider-backed answer canary was run or claimed.
