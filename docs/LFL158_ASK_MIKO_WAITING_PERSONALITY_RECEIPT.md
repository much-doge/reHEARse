# LFL-158 — Ask Miko waiting personality

Status: source complete; deployment is not recorded by this receipt.

## Owner direction

- Provide at least fifteen witty waiting messages.
- Alternate them across turns instead of showing the same sequence every time.
- Let Miko's character be playful and surprising, including harmless absurdity
  such as cooking, taking a short vacation, or doomscrolling.
- Implement the agreed behavior after recording it durably.

## Agreed behavior

D069 and AM-12 are the canonical decision and ticket. Miko has a bilingual
pool of character-driven waiting lines. A generated-reply request still moves
through the existing four elapsed-time phases, while the initiating chat-turn
count selects a different four-line set. Teacher-save progress remains truthful
teacher copy because no Miko generation occurs there.

The playful lines are presented as obvious character voice, not provider
telemetry. The shared timeline, accessibility semantics, reduced-motion CSS,
optimistic message, retry flow, timeout, and data boundaries do not change.

## Verification

- `corepack pnpm exec vitest run src/components/ask-miko-chat-timeline.test.ts`
  passed 1 file / 3 tests during the focused implementation checkpoint.
- Final exact-revision `pnpm check` passed through the repository's Corepack
  fallback path: ESLint, TypeScript, 68 files / 284 tests, and the Next 16.3.4
  production build.
- `node scripts/generate-naming-inventory.mjs` wrote 31,621 entries, including
  `progressTurnIndex` and `turnIndex` at their current source locations.
- `git diff --check` passed.
- Final intent review found all 20 English and all 20 Indonesian lines reachable
  across five successive turns. Consecutive turns begin with different lines,
  and elapsed-time phases remain clamped to the original four stages.
- Standards/safety review found no provider, API, persistence, authorization,
  retention, timeout, or teacher-action behavior change. No blocking findings
  remain.

## Known gaps and rollback

- Human review of the joke cadence over a real 90-second provider wait remains
  pending. Automated checks do not establish whether every line lands equally
  well with learners.
- Deployment and live browser verification are separate release evidence.
- Roll back the LFL-158 source commit to restore the previous four Miko lines;
  no database, provider contract, or saved conversation migration is involved.
