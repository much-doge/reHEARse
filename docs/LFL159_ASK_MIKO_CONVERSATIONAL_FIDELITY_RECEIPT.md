# LFL-159 — Ask Miko conversational fidelity

Status: source complete on 2026-11-24. Deployment is authorized by the owner
and remains pending. Synthetic provider canaries have not yet been run.

Work item: AM-13. Decision: D070. Test Center prompt version:
`ask-miko-test-center.2026-11-24.v9`.

## Implementation

- Reframed the Test Center prompt around the learner's latest conversational
  act: clue request, explicit answer request, accepted offer, difficulty,
  challenge/correction, or elaboration. It keeps Miko flexible in tone,
  teaching move, response order, examples, humor, and length.
- Converted Test Center provider input from one JSON-valued user message to
  ordered Responses API dialogue turns. Prior learner messages are `user`,
  Miko messages are `assistant`, teacher guidance and continuity summaries are
  labelled `user` context, and the current learner message is the final user
  turn exactly once. Resolved question, answer-key, source, transcript, and
  underlined-option context remains a separate labelled study-data block.
- Provider-side compaction measures the exact serialized input array sent to
  the provider against 80,000 bytes. It retains complete question context and
  current message, preserves recent turns verbatim, and summarizes only an
  older prefix. The saved transcript is untouched.
- Kept the homepage teaser's existing system prompt and serialized request
  shape unchanged. `store: false`, structured output validation, privacy
  omissions, output limits, timeout, persistence schema, access checks, and
  retention remain unchanged. No migration was introduced.
- Updated request and persisted Miko prompt-version metadata to v9 without
  rewriting historical messages.

The official [Responses API conversation-state guide](https://developers.openai.com/api/docs/guides/conversation-state)
shows manually constructed `input` histories with ordered `user` and
`assistant` messages. That supports the native dialogue shape used here.

## Source verification

- `PATH=/home/miko/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/fallback:$PATH pnpm check` — passed: ESLint, TypeScript, 68 test files / 285 tests, and Next.js 16.3.4 production build.
- `node scripts/generate-naming-inventory.mjs` — wrote 31,679 identifier entries.
- `git diff --check` — passed.
- Intent review verified prompt coverage for clue-only support, explicit direct
  answers, accepted-offer follow-through, difficulty acknowledgement,
  correction, and continuation without a fixed template.
- Standards/safety review found the provider payload remains limited to
  current question study data and visible conversation; no learner, teacher,
  attempt, assignment, conversation, retry, or browser identifiers are added.
  The homepage request shape, authorization and persistence behavior remain
  unchanged.

The Responses API role format is documentation-verified; automated tests prove
the exact input ordering, labels, current-message uniqueness, context
inclusion, no-identity boundary, storage disablement, structured output, and
compaction boundary. Tests do not establish live model behavior.

## Pending acceptance

- Five synthetic, `store: false` provider canaries remain pending: clue fidelity,
  accepted-offer follow-through, difficulty acknowledgement, explicit direct
  answer, and learner correction. They must use synthetic content and record
  only sanitized observations.
- Deployment to PCT128 remains pending. The authorized release must preserve
  PostgreSQL and the Ask Miko retention scheduler, use no migration, and deploy
  the complete committed app source including the previously source-complete
  LFL-158 waiting-message rotation, which is not in the recorded LFL-157 live
  image.
- Authenticated learner/teacher browser and classroom review remain separate
  acceptance states.

## Rollback

Rollback is app-only to the preceding healthy named release and image. No
migration or saved-message schema change exists. Rollback restores the earlier
provider prompt and single-message JSON history, so the reported clue and
accepted-offer failures may recur.
