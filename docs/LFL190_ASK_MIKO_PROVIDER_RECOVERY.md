# LFL-190 — Ask Miko provider outage and recovery

Status: deployed recovery; provider-verified.

## Incident

On 2026-12-14 at 08:16 UTC (15:16 WIB), two learner turns produced:

```json
{"event":"ask_miko_generation_failed","contextKind":"test_center_question_review","code":"provider_http_404"}
```

The learner UI showed “Ask Miko is temporarily unavailable. Your message is
saved; retry it when ready.” The teacher thread showed the learner message with
no reply. `/api/health` remained 200 and the application image was healthy.

The configured provider was:

```text
FEEDBACK_PROVIDER=openai
OPENAI_MODEL=gpt-5-nano
```

A direct model request from the running container returned:

```json
{"error":{"message":"The model `gpt-5-nano` has been deprecated, learn more here: https://platform.openai.com/docs/deprecations","type":"invalid_request_error","code":"model_not_found"}}
```

**Root cause:** OpenAI retired the configured model. This was a provider
configuration failure, not a failure of the LFL-189 score-history code. However,
the LFL-189 deployment was reported as healthy without a provider canary. That
was the process mistake: health and public-route checks were treated as enough
to call the deployment verified.

## Recovery

- Backed up `/opt/rehearse/.env.production` to
  `.env.production.pre-ask-miko-model-20261214`.
- Changed only `OPENAI_MODEL` from `gpt-5-nano` to `gpt-5.4-nano`; no image
  change, no migration, no data change.
- Also changed the shared-account Ask Clippy model from `gpt-5-mini` to
  `gpt-5.4-mini`; `gpt-5-mini` was retired as well and returned 404.
- Recreated only the app container from the existing `rehearse-app:lfl192`
  image.
- Confirmed in the running container: `OPENAI_MODEL=gpt-5.4-nano`,
  `FEEDBACK_PROVIDER=openai`.
- Direct provider probe with the app's JSON schema returned HTTP 200,
  `status=completed`, and `{"contractVersion":"ask-miko-provider-reply.v1",
  "replyText":"..."}`.
- Live public homepage Ask Miko teaser returned HTTP 200 with a real Indonesian
  `ask_miko` reply.
- No new `ask_miko_generation_failed` event after the recovery.

Existing saved failed turns remain saved. The learner can use **Retry Miko's
reply**; new learner turns use the fixed provider configuration.

### Related provider retirement

`CLIPPY_OPENAI_MODEL=gpt-5-mini` was also retired by OpenAI: the same direct
probe returned HTTP 404 `model_not_found`. Production and the Compose default are
now `CLIPPY_OPENAI_MODEL=gpt-5.4-mini`; a direct responses probe with Clippy's
JSON schema returned HTTP 200 / `completed`. This was fixed proactively because
the teacher-facing Ask Clippy surface shares the same provider account.

## Prevention

- Added `scripts/verify-ask-miko-provider.mjs` / `pnpm provider:check`:
  verifies the configured model exists and, by default, performs a live request
  that must return the exact Ask Miko JSON schema. It never prints the key,
  prompt, or reply. `--model-only` is diagnostic only: a retired model can
  still return 200 from `/v1/models` while `/v1/responses` returns 404.
- Added `retired_openai_model` to `scripts/production-config.mjs` as a guard
  against accidentally restoring the known-retired `gpt-5-nano` value.
- Added the mandatory provider gate to `docs/DEPLOYMENT.md`. The rule is:
  app health is not provider health; run the live canary before and after any
  app switch and do not call the deployment successful if it fails.
- Added a regression assertion that the retired model is rejected.
- The next Work ID that changes deployment tooling must keep this gate unless it
  replaces it with a stronger provider check.

## Verification summary

| Check | Result |
|---|---|
| Old model `/v1/responses` | HTTP 404, `model_not_found` (deprecated) |
| New model direct schema probe | HTTP 200, completed, contract valid |
| Ask Clippy model direct schema probe | HTTP 200, completed |
| Public homepage Ask Miko teaser | HTTP 200, Indonesian reply |
| `/api/health` | 200 |
| App image | `rehearse-app:lfl192`, healthy, unchanged |
| Migration | none |
| Authenticated Test Center learner retry | Not performed; no test learner credential was used |

## Rollback

The code/image rollback does not fix this incident. Restore
`.env.production.pre-ask-miko-model-20261214` would restore a retired model and
reintroduce the outage; do not use it as a recovery. Revert the model only to a
provider-verified replacement.
