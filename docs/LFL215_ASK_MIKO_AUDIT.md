# LFL-215 · Ask Miko audit

## Scope and acceptance criteria

Owner request — audit Ask Miko starting in this repository. Solo verifier — Codex. This record is the current shared revision. The audit is source-based unless an additional check is explicitly recorded. No product changes, provider calls, production operations, or learner-data access are in scope.

- AC1. Identify the current entry points, users, request and response paths, persistence and provider boundaries. Trace public and authenticated paths and distinguish the Test Center from learning uses.
- AC2. Check the implementation against documented privacy, authorization, grounding, conversation continuity, failure and recovery contracts. Cite concrete source locations for findings and distinguish observed behavior from inference.
- AC3. Review relevant tests and run feasible isolated checks. Record results, unverified live or browser behavior, and prioritized findings with actionable follow-ups.
- AC4. Preserve unrelated working files and report the audit with a clear scope and limitations. Verify the owned documentation diff and repository checks required by project controls.

The solo auditor acknowledges these criteria before the audit. The owner retains product decisions and acceptance of any follow-up changes.

## Findings

Source baseline `9699d16d4914bcd9eb0e22642bd394474d99c5d8` on `main`. The audit covers the repository implementation. No hosted environment, real conversations, or external provider was accessed.

### High priority · Provider deadline does not cover the response body

`src/adapters/feedback/openai-ask-miko-provider.ts:29-50` clears the abort timer when `fetch` resolves, before reading the body. A response that sends headers and stalls the body can leave a generation running beyond the configured deadline. The worker has six concurrent slots and a 315-second lease at `src/adapters/feedback/ask-miko-worker.ts:10-14,50-59`. A stuck invocation can occupy a slot after the lease expires, allowing another claim while the first is still pending.

An isolated synthetic provider probe used a 20 ms timeout and held the response body for 60 ms. The signal remained un-aborted. This verifies the deadline gap with a stub. It does not establish that the production provider has stalled.

Recommended follow-up — keep the deadline active through body consumption, classify body aborts as timeouts, and test stalled headers and stalled bodies. Exercise lease recovery with the worker after the fix.

### Medium priority · Homepage history can exceed the provider input limit

`src/adapters/feedback/openai-ask-miko-provider.ts:23-28,61-64` rejects inputs above 80,000 bytes and explicitly skips compaction for the homepage. The teaser allows ten successful exchanges and accepts visitor messages up to 4,000 characters, while reply text has no application-defined ceiling. The full history is included in the homepage request. A sufficiently long conversation can therefore leave a saved visitor turn that retries with the same oversized history and fails again.

An isolated synthetic oversized homepage request returned `review_input_too_large` without calling the provider. The probe establishes the boundary behavior, and uses a synthetic history rather than a recorded browser session. Test Center requests have a separate compaction path.

Recommended follow-up — retain the complete saved conversation, bound the homepage provider context with a tested continuity policy, and give users a recoverable state when the current request itself cannot fit.

### Medium priority · Anonymous send recovery lacks a client turn identifier

`src/app/api/ask-miko/teaser/route.ts:14,70-75` accepts text and an optional retry ID. `src/adapters/feedback/ask-miko-teaser-store.ts:77-89` creates a new turn when no retry ID is supplied and the prior turn has been answered. The browser attempts a read after a transport failure at `src/components/ask-miko-homepage-teaser.tsx:96-108`. If the POST succeeded, its response was lost, and the recovery GET also fails, a later send of the same draft has no identifier linking it to the completed turn. This can duplicate a conversation turn and consume another exchange.

This is a source-path inference. No browser fault-injection test was run. Recommended follow-up — add a client-generated idempotency identifier with a compatible storage contract and test loss of both the POST response and recovery GET. Test Center already carries a `clientMessageId`.

### Medium priority · Public request size is checked after reading the body

`src/app/api/ask-miko/teaser/route.ts:64-73` reads the entire body before checking its 12,000-byte limit or admitting the request through the public limiter. The application check alone does not bound memory consumed while reading a large request. An upstream request-body limit may mitigate this. The deployed ingress configuration was not inspected.

Recommended follow-up — verify the ingress limit and add a bounded streaming read at the application boundary where needed. Test oversized and chunked requests without invoking the provider.

## Current paths and boundaries

| Surface | Path and behavior |
|---|---|
| Public homepage | `src/app/page.tsx` mounts `AskMikoHomepageTeaser`. The teaser API uses an HTTP-only cookie, stores its hash, and saves visitor and Miko turns. The session lasts 72 hours from creation, with ten successful exchanges and one-year transcript retention. Admin-only archive pages under `src/app/admin/ask-miko/` expose saved conversations to authorized admins. |
| Completed Test Center review | `src/components/test-center/diagnostic-test.tsx` mounts `AskMikoThread` for incorrect or omitted questions. `src/app/api/test-center/ask-miko/route.ts` requires a learner session. `apps/protefl-center/src/adapters/postgres-diagnostic.ts:63-125` resolves the owned completed attempt, pinned content/key hashes and source context on the server. The private provider context includes the key. D070 allows a direct answer when explicitly requested and a clue without disclosure when a clue is requested. |
| Teacher collaboration | `src/app/api/test-center/teaching/ask-miko/route.ts` requires a teacher or admin role. The adapter checks the active assignment's issuing staff actor and completed incorrect/omitted question before reading or appending teacher turns. Teacher replies are stored in the same question conversation. Ask Clippy remains a separate teacher-only feature. |
| Learning Station | `src/app/api/learning-station/ask-miko/route.ts` requires a learner and station assignment, checks ownership of the supplied run, and limits help to twelve requests per minute. `src/adapters/learning-station/subject-tutor.ts` selects bounded English lesson guidance, with optional model selection of reviewed choices. It is a separate help path using the shared chat presentation. Station progress and Test Center scores remain separate. |

The public and Test Center provider adapter uses a versioned JSON reply contract and `store: false`. The Test Center adapter represents prior learner and Miko turns as native dialogue, labels teacher guidance, and compacts older context if needed. The complete saved history remains in the database. The worker persists a pending turn before generation, permits retry and avoids appending a second reply for the same pending learner turn. The public limiter has a global cap and uses a network digest only when the trusted ingress setting is enabled. Per-network protection depends on that deployment configuration.

## Verification and remaining gaps

- Focused Vitest run covering application validation, provider, jobs, teaser store, routes, chat and rich rendering passed 62 tests with two skipped across 16 passed and one skipped files.
- `corepack pnpm lint`, `corepack pnpm typecheck`, `corepack pnpm test` and `corepack pnpm exec next build` passed under Node 24.12.0. The full test run reported 819 passed and five skipped across 175 passed and four skipped files.
- The hosted smoke step in `pnpm check` was deliberately not run because it sends a public provider request and saves a teaser conversation. The component checks and local build above were run separately.
- Two isolated synthetic provider probes verified the deadline and oversized-input findings. No provider credentials or real learner content were used.
- Authenticated browser journeys, live provider quality, actual ingress limits and production configuration remain unverified. Existing tests cover several authorization, prompt, retry and rendering paths, but do not establish live classroom acceptance.
- No product code was changed. Follow-up fixes require their own acceptance criteria and verification. Rollback of this audit consists of reverting the documentation commit.
