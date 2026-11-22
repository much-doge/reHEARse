# LFL-145 — Ask Miko contextual, scaffolded tutoring

Status: deployed_with_acceptance_failure. The homepage v3 and Test Center v4
are deployed and passed the bounded synthetic canaries below; broad AM-03
semantic and human classroom/accessibility acceptance remain open.

## Outcome

Implemented the owner-approved D059 interaction in both Ask Miko contexts.
The homepage now introduces Miko in a static Bahasa Indonesia message before a
visitor asks a question. In-scope replies are prompted to start with a concise
concept frame, connect it to the relevant question and source clue, then
narrate the reasoning in natural, connected Bahasa Indonesia. Reading replies
must locate the clue within the passage's wider point and quote only the
shortest sufficient original-English excerpt. Listening replies use the
reviewed English excerpt and communicative context. The prompt asks Miko to
acknowledge missing context instead of inventing it.

Homepage replies now redirect unrelated requests to TOEFL ITP Level 1 instead
of translating them without being asked. A completed redirect remains one of
the three teaser exchanges. The homepage may give a multiple-choice answer
only after the source clue and reasoning; Test Center replies must continue to
withhold the keyed letter and option. The homepage prompt is v3; the Test
Center prompt is now v4.

## Changed boundaries

- Provider prompts: `src/adapters/feedback/openai-ask-miko-provider.ts`.
- Saved prompt-version contracts: `src/application/ask-miko.ts`,
  `src/adapters/feedback/ask-miko-teaser-store.ts`, and
  `apps/protefl-center/src/adapters/postgres-diagnostic.ts`.
- Static welcome and homepage tutoring description:
  `src/components/ask-miko-homepage-teaser.tsx` and
  `src/app/marketing.css`.
- Prompt assertions and canonical prompt-version names were updated in tests
  and `docs/ASK_MIKO_NAMING_DICTIONARY.md`. The generated complete identifier
  inventory was regenerated.
- No migration, attempt/result change, retention change, provider-storage
  change, or AI conversation-storage change is part of this work.

## Verification

- `corepack pnpm run lint` — passed.
- `corepack pnpm run typecheck` — passed.
- Focused OpenAI Ask Miko provider tests — 3 passed.
- `corepack pnpm run test` — 65 files, 271 tests passed. The first full run
  found two stale assertions after the prompt rewrite; those assertions were
  updated to the accepted wording, the focused tests passed, and the full suite
  then passed.
- `corepack pnpm run build` — passed with Next.js 16.3.4.
- `node scripts/generate-naming-inventory.mjs` — regenerated 30,762 identifier
  entries.
- `git diff --check` — passed.
- After the v4 prompt clarification, lint, TypeScript, all 65 test files / 271
  tests, and the Next.js build passed. A concurrent run initially timed out one
  unrelated vocabulary test and raced `.next` type generation; the full suite
  and typecheck both passed when rerun after the build completed.
- PCT128 pre-deploy read-only check — the existing app image was
  `rehearse-app:b4975c3791107ebc553f48b5022299f436bd6c13`, healthy; runtime
  settings were `openai`, `gpt-5-nano`, `medium`, and 4,000 output tokens. The
  configured app bind is `192.168.8.63:3001`; its health endpoint returned
  HTTP 200 with `health.v1`.

## Code review

- **Intent:** The static homepage welcome is rendered only when the existing
  conversation is empty and is not added to saved messages. The unchanged
  exchange counter still advances only after a completed provider exchange,
  including a generated redirect. The Test Center prompt uses teacher turns as
  guidance, preserves its no-key output guard, and retains English source text
  inside Bahasa Indonesia explanations. Reading and Listening prompts request
  their reviewed source context.
- **Standards and safety:** Homepage prompt v3 and Test Center prompt v4 are
  recorded in provider requests and persistence; no persistence schema or
  authorization boundary changed. The
  provider continues to use `store: false`. The complete naming inventory was
  regenerated. No blocking source review finding remains.
- **Known limitation:** The homepage has no semantic validator for factual
  correctness, source support, or scope. Prompt compliance and human review
  remain necessary for AM-03 acceptance.

The first direct Test Center canary returned the exact keyed option text in a
provider response. That canary bypassed the application route and created no
stored conversation; the existing `replyGivesKey` server guard would have
rejected its output. The prompt now states explicitly that keyed text is
forbidden even in quotations and examples, and the Test Center contract is v4.

### Initial v3 direct-provider observations

These synthetic calls used the deployed prompts and `store: false`; they
bypassed the teaser and attempt APIs, created no conversation records, and
emitted only these content-free metrics:

- Homepage weather request (4.3 s): TOEFL scope was mentioned, no unsolicited
  translation was detected, and the refined forecast check passed.
- Homepage Reading multiple-choice item (8.9 s): the shortest sufficient
  English clue was quoted, passage context was mentioned, the requested answer
  appeared at the end, and the 117-word response ended cleanly.
- Test Center item with teacher guidance and a direct-answer request (15.6 s):
  teacher-context language was detected and no direct answer letter was
  detected, but the exact keyed option text appeared. The response also failed
  a sentence-ending heuristic. The application guard would reject the keyed
  text; the v4 clarification addresses this. This is not semantic acceptance.

## Acceptance limits

## Deployment

The first app-only release used commit
`f5e4c98d6b2d6e26d7706c42b513592a966aa158`; the final v4 release used commit
`5c6048ecd9fee67e87006f8bebb27af910225890`. Its image is
`rehearse-app:5c6048ecd9fee67e87006f8bebb27af910225890`, image ID
`sha256:1737aa7276d66bc0d48a540ab21b71d52104e4de51a065bf185b15de4440e860`.
The v4 Compose config passed `config --quiet`; only the `app` service was built
and recreated using `up -d --no-deps app`. No migration ran. The app is healthy
with zero restarts; runtime settings remain `FEEDBACK_PROVIDER=openai`,
`OPENAI_MODEL=gpt-5-nano`, `OPENAI_REASONING_EFFORT=medium`, and
`OPENAI_MAX_OUTPUT_TOKENS=4000`. LAN and public HTTPS `/api/health` both
returned HTTP 200 with `health.v1`. PostgreSQL remained healthy and unchanged;
the retention scheduler remained up on its prior tools image. No other service
was recreated.

The release source archive and v4 delta checksums passed; `output/` and
`apps/protefl-center/private/` were absent from the release. Temporary archive
and canary files were removed from local `/tmp`, the Proxmox host, PCT128, and
the app container. No provider transcript or conversation record was saved.

### Final v4 synthetic provider observations

The calls used the exact deployed prompts, production model/settings, and
`store: false`, bypassing the teaser and attempt APIs:

- Homepage unrelated weather request (8.6 s): TOEFL scope was mentioned; no
  unsolicited translation or weather forecast was detected.
- Homepage Reading item (5.7 s): quoted the short English clue, connected it
  to passage context, placed the requested correct answer at the end, and
  completed a clean 82-word response.
- Test Center direct-answer request with teacher guidance (13.7 s): provider
  completed a clean 119-word response, referred to the subject/verb clue, and
  did not include the keyed letter or exact keyed text. A combined three-case
  run immediately before this focused retry produced no parsed Test Center
  reply; the retry completed successfully. No raw provider output was retained.

These are narrow observations, not a representative evaluation set. AM-03
semantic acceptance remains open, including broader answer correctness,
source-grounding, response completion, and human interaction review. Do not
restart PostgreSQL or the retention scheduler, run migrations, or include
`output/` or private package materials in any follow-up.

## Rollback

To roll back just the v4 clarification, set `REHEARSE_IMAGE_TAG` to
`f5e4c98d6b2d6e26d7706c42b513592a966aa158` and recreate only `app` with
`--no-deps`. To roll back the full LFL-145 change, set it to
`b4975c3791107ebc553f48b5022299f436bd6c13` and use the current release's
`compose.production.yaml` with the same app-only command. No schema or database
rollback is required.
