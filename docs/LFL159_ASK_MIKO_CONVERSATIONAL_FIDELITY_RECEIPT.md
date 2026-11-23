# LFL-159 — Ask Miko conversational fidelity

Status: deployed to PCT128 on 2026-11-24. All five synthetic semantic
canaries passed. Authenticated learner/teacher and classroom review remain
pending.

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

## Semantic canaries

Five synthetic provider calls used the exact deployed v9 system prompt, the
production-configured model and reasoning effort, `store: false`, and no
learner or attempt identity. The temporary harness emitted only sanitized
traits; it and the copied prompt source were removed after the run.

| Scenario | Result | Sanitized observation |
|---|---|---|
| Clue fidelity | Pass | Useful subject/verb clue; no keyed answer disclosure. |
| Accepted offer | Pass | Supplied new practice; did not repeat the prior polar-bear answer. |
| Difficulty acknowledgement | Pass | Acknowledged difficulty and offered a scaffold without disclosing the key. |
| Explicit direct answer | Pass | Answered directly with substantial teaching. |
| Learner correction | Pass | Recognized the supplied key and acknowledged the correction. |

These were direct synthetic provider calls, not authenticated application
requests or saved conversations. They do not establish the authenticated
learner/teacher journey or classroom acceptance.

## Deployment

- Source commit: `9b3b6f2e55b9f550c509d02e439e1187504a04cd`.
- Release: `/opt/rehearse/.releases/9b3b6f2-lfl159`, copied from active
  `/opt/rehearse/.releases/9522e19-lfl157` with four reviewed runtime files
  overlaid: LFL-158 `src/components/ask-miko-chat-timeline.tsx`, plus LFL-159
  `src/application/ask-miko.ts`,
  `src/adapters/feedback/openai-ask-miko-provider.ts`, and
  `apps/protefl-center/src/adapters/postgres-diagnostic.ts`. Their transferred
  SHA-256 values matched the committed source.
- Production Compose validation passed. The app image build passed using the
  release tree and protected production configuration. No migration files
  changed and no migration was run. The synthetic provider calls bypassed
  application persistence and created no learner conversations.
- App image: `rehearse-app:9b3b6f2-lfl159`, image ID
  `sha256:f598484ef5d738e10f5383e152c114d185f2a94fca85d4898717c307409d4ff1`.
- Only `rehearse-app-1` was recreated. It is healthy with zero restarts; its
  container ID is `03e0c6b1679f1a00922199340f67aea8a121be781ff4fc4c422590c23bb4c05c`.
  PostgreSQL remains container
  `b8d72c028dc252b4d53fb7df208e51ca9d0c7af99ea6d87fb7618095603b03e3`;
  the retention scheduler remains
  `dbe454009acb673497d74089e1f1538973fac3285304b8af04c9fa6d2b34468d`.
- Runtime configuration remains `gpt-5-nano`, medium reasoning, and the
  90,000 ms Ask Miko timeout.
- LAN and public health returned HTTP 200; public homepage returned HTTP 200;
  signed-out `/test-center` returned 307; signed-out same-origin Ask Miko API
  returned 401. The bundled app contains prompt version v9.
- Temporary synthetic-canary files were removed from the app container,
  PCT128 guest, Proxmox transport host, and local `/tmp`; their absence was
  verified.

Authenticated learner/teacher browser review and classroom use remain
unverified. No classroom acceptance is claimed.

## Rollback

Rollback is app-only to `/opt/rehearse/.releases/9522e19-lfl157` and image
`rehearse-app:9522e19-lfl157`. No migration or saved-message schema change
exists. This also rolls back the LFL-158 waiting-message rotation. Restoring
the old Test Center prompt and single-message JSON history may reintroduce the
reported clue and accepted-offer failures.
