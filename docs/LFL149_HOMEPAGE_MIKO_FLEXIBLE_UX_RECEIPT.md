# LFL-149 — Flexible homepage Miko and responsive wait/retry UX

Status: deployed to PCT128 on 2026-11-23. Source commit: `738765b`.

## Decision trail covered

This change reconciles the homepage direction across the owner review and
grilling sessions recorded in LFL-143 through LFL-146, D058/D059, and this
LFL-149 grill. LFL-143 records the confidently wrong multiple-choice answer
and failure to incorporate correction. LFL-144 records the medium-reasoning /
4,000-token trial and its incomplete first homepage answer. LFL-145 records
the rigid scope redirect and structured tutoring prompt. LFL-146 records the
owner's preference for natural, cumulative teacher-like narration without
exposed scaffold labels. The latest owner decisions, D062, loosen the homepage
scope and response order while retaining the previously accepted language,
source-fidelity, privacy, exchange-limit, retention, and Test Center boundaries.

## Outcome

The homepage presents TOEFL ITP Level 1 as Miko's main focus without refusing
ordinary or adjacent questions through a blanket redirect. The provider prompt
lets Miko choose whether to answer directly, explain context or evidence, give
an example, or ask a follow-up based on what helps. It remains candid about
uncertainty and does not invent source details. Instruction stays in Bahasa
Indonesia, and original English study text stays verbatim. Pasted TOEFL
multiple-choice exercises retain clear answer-and-evidence help. Test Center
prompting and its server-side no-key guard are unchanged.

After submit, the visitor message appears optimistically while the current
non-streaming provider request runs. An accessible status pairs animated dots
with “Miko sedang mengetik…”. The complete validated reply replaces the
waiting state. If the server saved the visitor turn but generation failed, the
turn remains in the chat and has an inline retry button. Retrying supplies the
same saved visitor turn, so it neither duplicates the turn nor consumes an
extra teaser exchange. Reduced-motion preferences disable the dot animation.

## Changed boundaries

- `src/adapters/feedback/openai-ask-miko-provider.ts`: replaced the homepage
  redirect and fixed response order with TOEFL-first, adaptive tutor guidance.
- `src/adapters/feedback/ask-miko-teaser-store.ts` and
  `src/application/ask-miko.ts`: version the homepage prompt as
  `ask-miko-homepage.2026-11-23.v4`.
- `src/components/ask-miko-homepage-teaser.tsx` and
  `src/app/marketing.css`: optimistic visitor message, accessible animated
  typing state, inline saved-turn retry, and flexible homepage copy.
- Provider tests assert the new prompt behavior. The generated full identifier
  inventory was updated.
- No persistence, route, privacy, provider-storage, exchange-count, retention,
  or Test Center behavior changed.

## Verification

- `node scripts/generate-naming-inventory.mjs` — wrote 30,948 entries.
- `git diff --check` — passed.
- `corepack pnpm run lint` — passed.
- Focused Ask Miko provider/factory tests — 7 passed.
- `corepack pnpm run test` — 65 files, 273 tests passed.
- `corepack pnpm run typecheck` — passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.

## Review and limits

- **Intent:** The homepage can respond beyond TOEFL without a mandatory
  redirect, and the tutoring flow no longer requires a frame-first or
  answer-last structure. Visitor text, typing state, and retry are visible in
  the chat. Failed generations remain retryable and outside the successful
  teaser count.
- **Standards and safety:** English source wording, Indonesian instruction,
  `store: false`, server-managed session identity, validation, one-year
  transcript retention, the three-successful-exchange cap, and Test Center
  answer-key safeguards remain intact. The inventory was regenerated for
  changed declarations and CSS selectors.
- **Known limits:** No provider-backed semantic canary or human visual,
  keyboard, screen-reader, or classroom review was run for this change. Prompt
  changes alone cannot establish factual answer quality; AM-03's broader
  semantic acceptance remains open.

## Deployment

- Target: PCT128, Compose project `rehearse`, public host
  `https://rehearse.najala.org`.
- Release: `/opt/rehearse/.releases/738765b`, cloned from the active
  `fb84423` release with only five runtime files overlaid.
- Image: `rehearse-app:738765b`, digest
  `sha256:bb47a14f3bb5f87ea87f011c6200a62ff8c2cc1f47ca9af455f6ff2913d0df99`.
- Backup: `/opt/rehearse/.backups/lfl149-before-20261123.dump`, 4,436,992
  bytes, mode 600; `pg_restore --list` passed.
- Only the app service was recreated. PostgreSQL container
  `b8d72c028dc252b4d53fb7df208e51ca9d0c7af99ea6d87fb7618095603b03e3` and
  retention scheduler container
  `dbe454009acb673497d74089e1f1538973fac3285304b8af04c9fa6d2b34468d` stayed
  unchanged.
- LAN and public HTTPS `/api/health` returned the expected `health.v1` OK
  response. Public teaser API returned `200`; signed-out learner and teacher
  Test Center Ask Miko APIs returned `401`.
- Rollback source release: `/opt/rehearse/.releases/fb84423`; rollback image
  `rehearse-app:fb84423`, digest
  `sha256:62f34f35668cc221c64d319862e54c35ce4789ed23bdc7cee2b772841844e0b9`.
  Recreate only the app from that release using
  `REHEARSE_IMAGE_TAG=fb84423`.

## Rollback

Revert the LFL-149 application commit and recreate the app from the preceding
production release. No migration or data rollback is required; saved visitor
turns remain compatible because only the prompt-version value changes.
