# LFL-144 — Ask Miko reasoning and output-budget trial

Status: owner-approved experiment; implementation and evaluation in progress.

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

## Rollback

Restore the prior PCT128 values (`OPENAI_REASONING_EFFORT=minimal` and
`OPENAI_MAX_OUTPUT_TOKENS=1200`) and recreate only the reHEARse app service.
The previous application image remains available for code rollback. No schema
or database rollback is part of this work.
