# LFL-157 — Public Ask Miko session and exchange limit

Status: source-complete; PCT128 deployment pending.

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

Pending the authorized app-only PCT128 release. Apply migration 054 only after
a validated protected backup. Record the app image and digest, migration
result, health/session-boundary checks, unchanged PostgreSQL and scheduler
containers, and rollback release before marking deployed. No authenticated
classroom journey has been run or claimed.
