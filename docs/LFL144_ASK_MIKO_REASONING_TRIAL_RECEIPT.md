# LFL-144 — Ask Miko reasoning and output-budget trial

Status: deployed and evaluated on PCT128; broad semantic acceptance and owner
review of the trial settings remain open.

## Decision

On 2026-11-22 the owner approved this first trial:

- Keep the deployed model `gpt-5-nano` fixed to avoid mixing a model change into
  the experiment.
- Raise `OPENAI_REASONING_EFFORT` from `minimal` to `medium` for both the
  homepage teaser and Test Center tutor, which currently share one provider
  configuration.
- Raise `OPENAI_MAX_OUTPUT_TOKENS` from 1,200 to 4,000. Increase the application
  hard cap accordingly so the configured value reaches the Responses API.
- Keep the 80,000-byte provider-request limit, 4,000-character public message
  limit, model, Test Center prompt, and provider `store: false` behavior
  unchanged.
- As the owner added before implementation, apply D058 to the homepage prompt:
  Bahasa Indonesia instruction regardless of visitor input language, with
  original English sources/quotes/passages/snippets preserved verbatim; bump
  its prompt version to v2.

D057 records the reason and revisit criteria. No earlier record explaining the
`minimal`/1,200 settings was found; this receipt does not invent one. This is a
trial, not a permanent model-selection or quality-acceptance decision. Because
D058 changes homepage prompt behavior in the same release, a before/after
result cannot isolate reasoning effort and output budget from the language-
instruction change.

## Why the budget changes

The model's context window is distinct from the application's input and output
limits. The Responses API's `max_output_tokens` includes reasoning tokens and
visible reply tokens. A higher reasoning effort with the previous 1,200-token
limit could leave less budget for the visible tutoring reply or produce an
incomplete response. The chosen 4,000 cap is a moderate trial budget; it can
increase per-request latency and cost.

## Verification plan

- Confirm both contexts send `reasoning.effort=medium` and
  `max_output_tokens=4000`; confirm the existing input bounds remain unchanged.
- Run the configured provider against a synthetic copy of the owner-shared
  Structure example with provider storage disabled. Do not write this canary
  into the reHEARse transcript archive or log its prompt or raw reply.
- Evaluate whether the response identifies the correct connector, explains the
  causal relationship using the sentence, follows D058's Bahasa Indonesia
  instruction while quoting source English verbatim, and changes course when
  the learner supplies a correction. One example is diagnostic evidence, not
  full semantic acceptance across TOEFL sections.
- Record safe status, latency, and pass/fail observations only. Keep AM-03
  semantic acceptance failed until a bounded, reviewed evaluation set passes.
- Deploy only the reHEARse app service on PCT128 if source verification passes;
  preserve PostgreSQL, scheduler, attempts, unrelated services, and the user's
  presentation/PDF artifacts.

## Implementation and production evidence

- Commit: `b4975c3791107ebc553f48b5022299f436bd6c13`.
- Release source: `/opt/rehearse/.releases/b4975c3791107ebc553f48b5022299f436bd6c13`.
  It was based on the active `d0e8f87` release, with private package material
  excluded; the 22-file committed delta passed SHA-256 verification. The entire
  local `output/` tree was excluded.
- App image: `rehearse-app:b4975c3791107ebc553f48b5022299f436bd6c13`, image ID
  `sha256:35f37cd18936644f61b414daa48a356fab01759c6fc2b23af7af9bc70b9f5e8f`.
- Production Compose validation and the app image build passed. The rollout
  used `up -d --no-deps app`; Compose recreated only `rehearse-app-1`. No
  migration ran. PostgreSQL remained up and the existing retention scheduler
  remained on its previous tools image.
- The app reports healthy. LAN and public HTTPS `/api/health` both returned
  `{"status":"ok","service":"rehearse","contractVersion":"health.v1"}`.
  The running app reports `FEEDBACK_PROVIDER=openai`, model `gpt-5-nano`,
  reasoning `medium`, output limit `4000`, timeout 30,000 ms, and API-key
  presence. The key value was not read. The protected environment file did not
  override the two trial settings, so the release Compose defaults are active.

## Synthetic provider observations

Three direct Responses API calls were made from the app container using
synthetic copies of the owner-shared Structure item. Each request set
`store: false`, used `gpt-5-nano`, medium reasoning, and the 4,000-token cap.
They bypassed the teaser and attempt APIs; no reHEARse conversation or attempt
was created. The temporary runner and transfer files were removed. Raw model
replies are deliberately not retained in this receipt.

- Homepage initial explanation (14.5 s): identified `(C) so`, used Bahasa
  Indonesia, and reproduced the English question/options. The reply stopped
  at an unfinished list marker despite a completed provider status. This is a
  completion-quality failure and shows that a larger output cap alone does not
  guarantee a complete response.
- Test Center explanation (14.2 s): explained the cause/result relationship
  in Bahasa Indonesia, pointed the learner back to the two clauses, and gave
  an independent English example. It did not name the keyed letter or repeat
  the keyed option text. This single item passes the narrow no-spoonfeeding
  observation only.
- Homepage correction follow-up (11.1 s; 2,395 output tokens): after the prior
  wrong answer and learner correction were included in history, it revised to
  `(C) so`, explained why the connector fits and why the alternatives do not,
  gave the sentence-level clue, and added a parallel English example in
  Bahasa Indonesia instruction. Source question/example text remained
  English. This response completed coherently.

The observed latency and single-item behavior are diagnostic, not a controlled
benchmark or AM-03 acceptance. D058 changed the homepage prompt in the same
release, so these calls cannot isolate reasoning/output-budget effects. Keep
AM-03 semantic acceptance failed until the bounded reviewed evaluation set and
correction/retry checks pass. Mobile/accessibility/classroom review and the
owner's decision on whether to retain the trial settings remain pending.

## Rollback

Restore the prior PCT128 values (`OPENAI_REASONING_EFFORT=minimal` and
`OPENAI_MAX_OUTPUT_TOKENS=1200`) and recreate only the reHEARse app service.
The previous application image
`rehearse-app:d0e8f875cea4671fa59012cde84827d99e2d6282` remains available for
code rollback. No schema or database rollback is part of this work.
