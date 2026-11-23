# LFL-147 — Ask Miko long-thread continuity

Status: deployed to PCT128 with LFL-148. Source commit: `6b5323c`; deployed
2026-11-23 in app release `/opt/rehearse/.releases/fb84423`.

## Outcome

Test Center Ask Miko now preserves teaching continuity when a saved question
conversation grows beyond the provider's 80,000-byte input boundary. The full
learner/teacher/Miko transcript remains append-only and indefinite. Only the
provider-facing request is compacted: the newest prior visible turns remain
verbatim and an older prefix is represented by one bounded, role-labelled,
extractive `context_summary` turn. The current learner message remains in
`messageText` exactly once, and the complete server-resolved question context
continues to accompany each request.

The summary is created in memory at the provider adapter boundary, is never
persisted as a visible message, and is explicitly described to the Test Center
prompt as context rather than instructions. The homepage teaser is unchanged;
its three-exchange cap does not use this compaction path. The Test Center
prompt contract is now `ask-miko-test-center.2026-11-22.v5`.

## Changed boundaries

- Provider contract role vocabulary: `AskMikoProviderTurnRole` adds the
  provider-only `context_summary` role; `AskMikoMessageRole` for persisted
  visible messages is unchanged.
- `src/adapters/feedback/openai-ask-miko-provider.ts` adds bounded request
  compaction, extractive per-turn edge excerpts, and the prompt instruction.
- `src/application/ask-miko.ts` and
  `apps/protefl-center/src/adapters/postgres-diagnostic.ts` record Test Center
  prompt v5. No migration or persisted-row shape changed.
- Provider tests cover oversized history, recent-turn fidelity, source
  context, current-message deduplication, unchanged stored input, and honest
  failure when the base question context cannot fit.
- The plan, decision cabinet (D060), ticket acceptance, Ask Miko naming
  extension, and generated full identifier inventory were updated.

## Verification

- `corepack pnpm exec vitest run src/adapters/feedback/openai-ask-miko-provider.test.ts src/application/ask-miko.test.ts` — 11 tests passed.
- `corepack pnpm exec vitest run src/adapters/feedback/openai-ask-miko-provider.test.ts` — 5 tests passed after the final base-context failure assertion.
- `corepack pnpm run lint` — passed; focused changed-file ESLint also passed.
- `corepack pnpm run typecheck` — passed.
- `corepack pnpm run test` — 65 files, 272 tests passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.
- `node scripts/generate-naming-inventory.mjs` — regenerated 30,833 identifier entries.
- `git diff --check` — passed.

## Code review

- **Intent:** The implementation compacts only Test Center provider payloads,
  retains recent turns verbatim, preserves question/underline/source context,
  sends the current message once, and leaves the saved transcript untouched.
  The provider-only role and v5 prompt contract are recorded in the dictionary
  and decision/spec records.
- **Standards and safety:** No identity, attempt, session, key, or raw provider
  output is added to the payload or logs. The existing `store: false`, output
  validation, no-key guard, retry behavior, and authorization boundaries are
  unchanged. No database migration, deployment, or unrelated output artifact
  was included.
- **Known limitation:** The summary is deterministic and extractive rather
  than a second AI call; it preserves role-labelled turn edges and may clip
  detail when the request is near the hard boundary. If the base question
  context and current message alone exceed 80,000 bytes, the existing safe
  input-size failure remains retryable.

## Deployment evidence

The LFL-147 runtime files were included in the LFL-148 app-only release. The
deployed image is `rehearse-app:1de97fa` with digest
`sha256:db00bd97bad0b2a5ce7790532ecfb8b14559b165e5d5bb9dfa22a31be4e9bb51`.
The pre-deployment PostgreSQL backup and app/LAN/public health and access
checks are recorded in the [LFL-148 deployment receipt](./LFL148_ASK_MIKO_CHAT_RECEIPT.md).

## Rollback

No schema or data rollback is required; recreate the app from the preserved
prior release recorded in the LFL-148 receipt. Existing saved conversations
are unchanged, and v4 prompt-versioned historical replies remain readable.
