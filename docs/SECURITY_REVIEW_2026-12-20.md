# Security review — rehearse.najala.org

**Date:** 20 December 2026 (Asia/Jakarta)
**Authorization:** Owner explicitly requested an attack/security test of the live deployment and a detailed report.
**Scope:** Public HTTP surface, unauthenticated API boundaries, authentication/registration behavior, Ask Miko public endpoint, response headers, and read-only review of the deployed code path.
**Deployment observed:** `rehearse-app:lfl197`, healthy at review start; public `https://rehearse.najala.org`.
**Safety limits:** Non-destructive probes only. No real learner data was accessed, no password guessing beyond 8 synthetic failed login attempts, no DoS/load test, no destructive write, no answer submission.

## Executive summary

Four actionable findings were confirmed. None gave direct account takeover or data access in this review, but together they make automated abuse and social-engineering attacks easier:

| ID | Severity | Finding | Status |
|---|---|---|---|
| SEC-01 | Medium | No application-level login throttling or lockout | Confirmed live + source |
| SEC-02 | Medium | Missing anti-framing/CSP headers; login page renders inside a third-party iframe | Confirmed live |
| SEC-03 | Medium | Anonymous Ask Miko quota is per-cookie only; no IP/global rate limit observed | Confirmed live + source |
| SEC-04 | Low | Registration reveals whether an email is already registered | Confirmed live + source |

## SEC-01 — No login throttling or lockout

**Severity:** Medium — automated password guessing / credential stuffing.
**Evidence:** Eight consecutive invalid logins from the same browser and IP in 8.5 seconds all reached the Next.js login action and returned HTTP 200 with the generic `The email or password is incorrect.` alert. No `429`, CAPTCHA, delay, or lockout appeared.
**Source evidence:** `src/app/auth-actions.ts` calls `authenticate()` directly; `src/adapters/identity/auth-service.ts` performs the lookup and password check without an attempt counter, IP/account throttle, or backoff. The Test Center invite claim endpoint has a deliberate 10-per-hour rate limit in `apps/protefl-center/src/adapters/postgres-resources.ts`, but login does not.
**Impact:** An attacker or automated agent can submit high-volume password guesses against known addresses. Combined with SEC-04, targets are easier to identify. No successful guess was attempted in this review.
**Remediation:** Per-account and per-IP sliding-window limits with exponential backoff; CAPTCHA or proof-of-work after a threshold; alerting/monitoring; consider Cloudflare WAF/rate-limit rules in front of `/login`.

## SEC-02 — Clickjacking risk from missing anti-framing headers

**Severity:** Medium — UI redress could trick a signed-in user or teacher into clicking sensitive controls.
**Evidence:** Live responses for `/`, `/login`, `/register`, `/api/*` carry HSTS and `X-Content-Type-Options: nosniff`, but no `Content-Security-Policy` (including `frame-ancestors`), no `X-Frame-Options`, no `Referrer-Policy`, and no `Permissions-Policy`.
A local third-party page embedding `<iframe src="https://rehearse.najala.org/login">` rendered the live login page normally in headless Chromium (frames list included `https://rehearse.najala.org/login`). Screenshot: `clickjacking.png` in this directory.
**Impact:** Any external page can frame the app. A signed-in teacher/admin could be overlaid and tricked into clicking issue/revoke/score controls; a learner could be tricked into navigation or submission. This does not by itself read cross-origin data, but it removes the browser barrier against UI redress.
**Remediation:** Add `Content-Security-Policy: frame-ancestors 'none'` (and a tested script policy), `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` or stricter, and a restrictive `Permissions-Policy`.

## SEC-03 — Ask Miko anonymous quota resets with a new cookie

**Severity:** Medium — anonymous LLM-cost and resource abuse.
**Evidence:** `GET /api/ask-miko/teaser` without a cookie sets `ask_miko_teaser_session` (`Secure; HttpOnly; SameSite=Lax`). Two fresh requests from the same IP produced two different session cookie hashes, both with `exchangeCount: 0` and `teaserExchangeLimit: 10`, no conversation. The endpoint accepted an anonymous `POST` with `Prefer: respond-async` (HTTP 202) and returned a generated reply (HTTP 200 after polling).
**Source evidence:** `src/app/api/ask-miko/teaser/route.ts` generates a random 32-byte token whenever the client has no valid cookie; `src/adapters/feedback/ask-miko-teaser-store.ts` enforces the 10-exchange limit and 72-hour session window on `session_hash` only. No IP, account, device, or global limiter appears in the request path.
**Impact:** A script or LLM-driven client can discard cookies to obtain fresh anonymous sessions repeatedly, generating unbounded OpenAI calls until provider/project budget or external rate limits intervene. It is also an abuse vector for automated prompt spam. Provider-side spend caps were not tested.
**Remediation:** Add edge/IP/ASN and global concurrency/spend caps in addition to per-session limits; require a lightweight challenge for first-time sessions; monitor token usage per IP and alert on fresh-session bursts; set hard provider budget limits.

## SEC-04 — Account enumeration through registration

**Severity:** Low — registered-email disclosure.
**Evidence:** Submitting `/register` with an already-registered admin address returned HTTP 200 with the distinct alert `That email is already registered. Please sign in.` The account was not created or modified. The invalid-input message is different (`Check your name and email...`).
**Source evidence:** `src/app/auth-actions.ts` maps duplicate email to `/register?error=exists`; `src/app/register/page.tsx` displays that dedicated message; `registerLearner()` catches PostgreSQL uniqueness violation `23505` and returns `null`.
**Impact:** An attacker can test whether an email has an account, improving credential-stuffing and phishing targeting. It combines with SEC-01.
**Remediation:** Return/display the same generic acknowledgement for new and existing addresses and use email verification/reset flow to complete the distinction privately.

## Controls checked with no finding

- Protected pages redirect to `/login` (`/test-center`, `/test-center/teaching`, `/test-center/scores`, `/dashboard`, `/legacy`, `/vocabulary`) and protected APIs return `401` without a session.
- Cross-origin requests to Ask Miko are rejected with `403 origin_rejected` for `https://evil.example`, `null`, suffix-lookalike origins, and a spoofed `X-Forwarded-Host`; no `Access-Control-Allow-Origin` header was present.
- Open-redirect probes through `/login?next=` (`https://evil.example`, `//evil.example`, encoded backslash) all fell back to `/dashboard`.
- An Ask Miko prompt-injection attempt asking for the system prompt, secrets, and environment variables was refused; the reply did not disclose those values. This is a single probe, not a complete prompt-injection proof.
- `/.env`, `/.git/config`, `/api/debug`, `/.well-known/security.txt` returned 404; public JS chunks and `/miko-diagram.js` contained no detectable `sk-proj-` keys, `DATABASE_URL`, `OPENAI_API_KEY`, or DB connection strings; JS source maps returned 404.
- Teaser cookie was `Secure`, `HttpOnly`, `SameSite=Lax`; `rehearse_session` source uses `HttpOnly`, `SameSite=Lax`, and `Secure` in production.
- `/api/health` exposes only service/contract status.

## Limitations / not tested

- No authenticated teacher/admin/learner session was used, so authenticated-only IDOR, CSRF, privilege-boundary, upload, and teacher-tool flows were not exercised.
- No sustained or high-volume load, password brute force, denial-of-service, or provider-cost exhaustion test was performed.
- Findings are point-in-time; Cloudflare edge behavior and future releases can differ.

## Evidence

- `clickjacking.png` — live `/login` rendered in a cross-origin iframe from `file://`.
- Request/response observations were made with `User-Agent: security-review/1.0` on 2026-12-20 and are summarized above; no credentials, session cookies, or participant data are stored in this report.

## LFL-194 local remediation, 20 December 2026

Apply migration 066 before switching the app. Roll back by switching back to
the previous app and leaving the additive table and function in place.
No hosted change or production retest is recorded here.

- SEC-01. PostgreSQL serializes admission per action across replicas. Login
  and registration each allow six valid submissions per normalized address
  and 600 overall in a rolling five minutes. Successful submissions count too.
  Denials do not extend the window. Unknown addresses also incur scrypt work.
  Server actions redirect with a retry notice. Existing sessions are unaffected.
- SEC-02. All routes deny framing via CSP and X-Frame-Options. Keep existing
  private cache controls. No site-wide script restriction was introduced.
- SEC-03. Anonymous POSTs including retries share 100 admissions per five
  minutes regardless of cookies. A denial returns 429 with Retry-After 300
  before session or provider work. Reads and the ten-exchange cap remain.
- SEC-04. Both registration outcomes proceed to the same sign-in page with
  the safe destination and no new session. Existing credentials remain intact.
  This removes direct disclosure. Without mailbox verification, a subsequent
  successful sign-in can still distinguish a newly created account.

Use a shared random PUBLIC_LIMIT_SECRET across replicas (defaults to the
database connection string). Only enable TRUST_CF_CONNECTING_IP=true after
confirming all ingress paths overwrite CF-Connecting-IP and direct origin
access is blocked. This adds limits of 150 per IP per auth action and 20
per IP for teaser in five minutes. Missing or invalid IPs retain global
limits. Admission records hold keyed digests and timestamps, purged on the
next same-action request after expiry. No raw addresses or prompts are stored
in the limiter. Database failure stops admission.

These are initial thresholds. Check classroom bursts and shared networks
before rollout. Global exhaustion can temporarily deny legitimate requests.
Provider spending limits, edge challenges, alerting and mailbox verification
remain separate follow-ups.

### Verification

- pnpm check passed lint, typecheck, 697 tests (4 skipped) and Next build.
  The final hosted smoke failed transport in sandbox. Standalone retry of
  node scripts/ask-miko-smoke.mjs passed against the existing deployment.
- Disposable PostgreSQL 17 with migration 066 admitted six login attempts,
  denied seven, recovered after simulated expiry, and enforced 20 network
  plus 80 other teaser admissions before global denial.
- Local Next dev and Chromium with synthetic data and migrations 001 and 066
  verified anti-framing headers, new and duplicate registration at 1280 and
  390 px respectively, identical redirects, no session until sign-in and
  successful sign-in back to /. Screenshots in /tmp/lfl194-qa/{1280,390}.png.
  The minimal schema excluded background jobs. Teaser denial was route-tested
  with mocks. Browser retry UX, full container and hosted acceptance remain open.

### LFL-194 deployment · 20 December 2026, 17:48:36 WIB

Owner requested migration and deployment after local verification. PCT128
/opt/rehearse/.releases/lfl198-6dbb0ca uses the lfl197-b5d96aa tree with
the 6dbb0ca runtime, tests, Next config and migration delta. Existing hosted
differences in Test Center and scripts were retained. This is not a clean
Git export. Use explicit REHEARSE_IMAGE_TAG=lfl198 with the production
Compose file and project rehearse. The shared env default remains lfl192.

Both Compose configs, production validation, provider canary and public
smoke passed. Protected backup /opt/rehearse/.backups/pre-lfl198-6dbb0ca-20261220-174227.dump
(0600, 6,779,326 bytes) passed SHA sidecar and pg_restore decode. No in-progress
diagnostic attempts started in the previous four hours at switch gate.
Applied only 066 via rehearse-tools:lfl198-migration built on the running
scheduler image with candidate scripts, src and checksum-matched migrations
while the standard tools export was slow. Both standard images finished.
Admission returned true in a rolled-back transaction. App only recreated,
image sha256:358ef7d234162944922652566846a912593a2170b96d035c3b003a37d5276a16.
Postgres and scheduler IDs unchanged, 179 unexpired sessions before and after.

App healthy. Public login, register and api/health returned HTTP 200 and
both frame protections. Post-switch live schema canary and synthetic public
teaser passed, one teaser admission observed. No production threshold exercise,
registration mutation or classroom verification. Per-IP trust remains off.
Rollback with explicit lfl197 in lfl197-b5d96aa, app only, retaining 066.


## Stack-specific dependency audit — 2026-12-20 (live image lfl198)

Ran `pnpm audit --prod --json` against the repository lockfile and inspected the
running container. The audit reported 20 production advisories (3 critical,
3 high, 13 moderate, 1 low), mostly inherited from Next.js 16.3.4. Not every
advisory applies to this deployment; applicability was checked against source
and live container state. No destructive DoS or exploit payload was run.

| Advisory | Installed / requirement | Applicability here | Priority and fix |
|---|---|---|---|
| `GHSA-p3m5-59mp-jv5r` (High) — Next.js App Router Server Actions DoS | `next@16.3.4`; affected `>=16.0.0 <=16.4.0` | **Applies.** App Router with public Server Actions (`src/app/auth-actions.ts`, `"use server"` login/register). Crafted requests can consume CPU and block requests in the same Next process. Not exercised because it is a DoS vector. | Upgrade Next to `>=16.4.1`; latest published at review time `16.5.3` clears the audit set. |
| `GHSA-2464-fhr4-w9xw` (Critical) — Image Optimization RCE via SVGs | `next@16.3.4`; advisory says glibc Linux and `sharp <0.35.5` | **Not applicable to current image:** live container is `node:24-alpine` (`glibcVersionRuntime` null, musl) and has `sharp@0.35.5` with musl binaries (meets stated workaround). `/_next/image` is active but rejects external URLs with 400 `"url" parameter is not allowed`. | Still upgrade Next to clear the advisory and keep sharp updated. |
| `GHSA-vcvr-r3jv-pc5j` (Critical) — Node `next/og` ImageResponse RCE | `next@16.3.4`; affected `<16.3.6` | **Not applicable:** no `next/og` or `ImageResponse` usage in runtime source. | Upgrade Next. |
| `GHSA-673q-mjm6-r5xr` (Critical) — `use cache` RCE via typed arrays | `next@16.3.4`; affected `<=16.4.0` | **Not applicable:** no `"use cache"` functions or Cache Components configuration in the app. | Upgrade Next. |
| `GHSA-cjq9-62q9-8jv4` (High) — SSRF in Image Optimization | `next@16.3.4`; affected `<16.3.8` | **Not applicable:** no `images.remotePatterns` configured; only local image paths are accepted and a remote URL probe returned 400. | Upgrade Next. |
| `GHSA-mrhx-c7xc-m3w5` (High per audit) — Zod oversized collection memory exhaustion | `zod@4.4.3`; fixed `>=4.6.6` | **Applicability limited:** public schemas are object parsers with short scalar fields; teaser enforces a 12 KB raw body cap before Zod. Array-heavy package schemas are authenticated and generally bounded by `.max()`. Still a real dependency issue and worth upgrading. | Upgrade Zod to `>=4.6.6`; latest published `4.6.7`. |
| Remaining Next.js moderate/low advisories (`GHSA-3w37-wq28-93x7`, `4jqv-mc3x-m676`, `f87g-xv8r-7p7x`, `mcj8-r9mp-w47p`, `h694-7cp9-m8p3`, `mfr8-8qww-v76h`, `vc7v-qv4w-wrv8`, `7qx7-33qx-rqx2`, `f3mh-rxg3-f5g2`, `pc58-hwjq-p385`, `rhh4-g77r-r9qj`, `39w2-rjm5-chcv`) | `next@16.3.4` | Mostly Cache Components / `use cache` / SSG-ISR / Edge runtime / metadata-image paths. App pages are `force-dynamic`, no `use cache`, no ISR/revalidate, no Edge runtime, and no metadata-image routes were found. Treat as not observed applicable, not as proof of immunity. | Bundle into the Next.js upgrade. |
| `GHSA-rfgr-cjwv-66j6` (Moderate, two semver branches) | `semver@6.3.1` / `7.8.5` | Tooling/transitive paths (Babel, ESLint, styled-jsx); no user-controlled semver range parsing endpoint found. | Refresh on next dependency update. |

**Container evidence:** running `rehearse-app-1` reports `next` version `16.3.4`,
Node `v24.24.0`, `glibcVersionRuntime: null` (Alpine/musl), `sharp@0.35.5` from
the lockfile and `/app/node_modules/.pnpm/sharp@0.35.5_...` with musl binaries.
Live `/api/health` 200 at review time. The current live app is `lfl198`, which
already includes the earlier SEC-01–SEC-04 controls.

**Recommendation:** schedule a dependency-only release bumping `next` to
`16.5.3` and `zod` to `4.6.7`, then run the full checks, live provider canary,
and the public smoke suite. The Server Actions DoS advisory is the strongest
stack-specific finding and the reason not to leave `next@16.3.4` in production.


## Authenticated learner-role checks — 2026-12-20

The owner supplied a dedicated learner test account. Credentials were read from
stdin, never written to files or logs. Login succeeded and reached `/dashboard`.
The `rehearse_session` cookie was `Secure`, `HttpOnly`, `SameSite=Lax`.

- **Role boundaries:** authenticated learner requests to staff APIs returned
  `404 not_found` on `/api/test-center/teaching` (catalogue/roster/invites),
  `/api/test-center/teaching/clippy`, `/api/test-center/teaching/question`,
  `/api/test-center/teaching/ask-miko`, `/api/legacy/visibility`,
  `/api/vocabulary/teaching` (GET), `/api/test-center/scores`, and staff
  `/admin/ask-miko` pages. `POST /api/test-center/playback-policy` returned
  `403 admin_required`. Learner page navigation to `/test-center/teaching`,
  `/test-center/manage`, and `/test-center/scores` rendered the learner
  `/test-center` page; `/vocabulary/teaching` rendered `/vocabulary`.
- **CSRF/origin enforcement:** cross-origin `Origin: https://evil.example`
  POSTs returned `403 origin_rejected` on `/api/test-center/resources`,
  `/api/workshop`, `/api/ladder`, `/api/feedback`, `/api/ask-miko/teaser`, and
  `/api/test-center/ask-miko` with harmless/invalid bodies.
- **IDOR/ownership probes:** authenticated requests using synthetic UUIDs for
  diagnostic run, audio, item, and `/api/test-center/media/...` returned `404`
  (`not_found` / `media_not_found`). Source queries for attempts, playback,
  media, and candidate history include `actor_id`/assignment scope; no real
  other-user records were read during the probe.
- **Not covered:** teacher/admin role boundaries, authenticated teacher
  write/issue-invite flows, and real cross-account IDOR tests require a staff
  test account or a staging clone. No answers were submitted and no state was
  changed during these checks.


## Authenticated teacher-role checks — 2026-12-20

The owner supplied a dedicated teacher test account. Credentials were read from
stdin; no records were exported and no write action was performed.

- **Login and workspace:** login reached `/dashboard` as a teacher. Teacher
  workspaces loaded at `/test-center/teaching` and `/test-center/scores`, and
  the teaching APIs returned metadata for managed resources, score history,
  invites, assignment suggestions, and vocabulary assignments. Only response
  shapes and status codes were inspected.
- **Role boundary:** teacher could not use the admin-only policy mutation:
  `POST /api/test-center/playback-policy` returned `403 admin_required`, and
  `/admin/ask-miko` returned `404`. Teacher access to score administration and
  legacy visibility is consistent with the shipped teacher workspace.
- **CSRF/origin enforcement:** cross-origin `Origin: https://evil.example`
  POSTs returned `403 origin_rejected` on `/api/test-center/teaching`,
  `/api/test-center/teaching/clippy`, `/api/test-center/teaching/question`,
  `/api/test-center/teaching/ask-miko`, `/api/vocabulary/teaching`,
  `/api/legacy/visibility`, and `/api/test-center/resources`.
- **Ownership and IDOR probes:** synthetic resource/run UUIDs returned `404`
  on teaching roster and diagnostic-run endpoints. SQL review of score
  history, question analytics, candidate history, rosters, and attempt/media
  lookups shows `assigned_by`/`actor_id` scoping for teacher roles, with
  `admin` as the explicit cross-scope role. No real other-teacher or
  other-learner records were requested.
- **Not covered:** invite issuance, candidate email changes, score resets,
  section restarts, archiving, resource publishing, and other mutating teacher
  workflows were not executed. A separate staging clone is the right place for
  those write-path tests.


## Controlled exploit-style probes — 2026-12-20

Per the owner's request, the review moved from boundary checks to controlled
attack-style probes. All probes were read-only or used invalid/synthetic input;
no DoS payload, password reset, invite issuance, answer submission, or data
mutation was performed.

- **Auth bypass headers and path normalization:** unauthenticated GETs to
  `/dashboard`, `/test-center/teaching`, `/admin/ask-miko`,
  `/api/test-center/resources`, and `/api/test-center/scores` with
  `x-middleware-subrequest` (both `src/proxy` and `middleware` forms),
  `X-Original-URL`, `X-Rewrite-URL`, and spoofed `X-Forwarded-Host` did not
  bypass authentication. `/dashboard` and `/test-center/teaching` still
  returned 307 to login, APIs returned 401, and `/admin/ask-miko` returned
  404. Encoded slash/dot traversal variants returned 404, not another API's
  response; `/api/test-center//resources` returned a 308 canonical redirect
  to the same protected route.
- **Server Action origin enforcement:** a login form Server Action was posted
  with a synthetic/invalid account and four malicious origins
  (`https://evil.example`, suffix-lookalike origin, prefix-lookalike origin,
  and `null`). Each returned HTTP 500 Internal Server Error and did not run the
  login action; the same-origin control returned 303
  `/login?error=credentials`, proving the action path was live. No session was
  created. The 500 is undesirable error semantics/log noise, not an auth
  bypass or an executed action.
- **SQL-injection-style input:** quote/`OR 1=1` payloads in media slug and
  ladder `runId` were rejected by authentication/validation (401/400/404),
  with no SQL error or altered response. Query construction uses parameterized
  SQL; no time-based or destructive payloads were sent.
- **Reflected XSS/open redirect:** `<script>` in the login `error` parameter
  was not reflected; `javascript:`, protocol-relative `//evil.example`, and
  backslash variants in `next` did not produce an external redirect.
- **Dependency exploitability:** the applicable high-risk issue remains the
  Next.js App Router Server Actions DoS (`GHSA-p3m5-59mp-jv5r`) on
  `next@16.3.4`. It was not triggered against production by policy; version,
  public Server Actions (`auth-actions.ts`), and the vendor advisory are the
  evidence. The critical Image Optimization RCE conditions are not met
  (Alpine/musl, `sharp@0.35.5`, no remote image patterns), and `next/og` /
  `use cache` features are absent.
