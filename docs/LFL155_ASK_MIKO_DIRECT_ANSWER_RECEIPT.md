# LFL-155 — Direct, pedagogically explained Test Center answers

Status: deployed to PCT128 on 2026-11-23; authenticated retry remains pending.

## Owner direction

The owner clarified that Miko may answer “what is the answer?” directly, so
long as the reply follows with a substantial pedagogical explanation in an
engaging narrative style. The answer should not be withheld or replaced with a
hint. D067 records this change for completed Test Center review.

## Code-review finding

**Intent, high:** LFL-154 removed phrase matching but retained a guard against
any explicit keyed letter or direct statement. That still discarded the exact
kind of direct answer the owner now wants, even if it continued with a useful
explanation. The retry message also told learners Miko had been too direct.

**Standards and safety:** The correct key is resolved in server-side question
context and is not included in the candidate conversation DTO. The same
completed-attempt, missed-question, assignment ownership, teacher access,
provider storage, and append-only conversation boundaries remain in place.

## Implementation

- Removed the direct-answer censor and its `unsafe_reply` failure path.
- Test Center prompt v8 tells Miko to state the answer plainly when asked, then
  explain the source evidence and reasoning in a substantial, pedagogical,
  narratively engaging way, including relevant alternatives.
- Kept malformed/empty provider response rejection and existing provider error
  retry behavior.
- Kept no application-defined output token or reply-character ceiling.
- Candidate DTOs remain key-free before the permitted completed-review state.

## Review and verification

Review range: `23a57d5` to this working change. Intent and standards/safety
review were completed in-session. Existing unrelated dirty presentation/PDF
outputs were left untouched.

Checks passed via the repository `pnpm check` script through Corepack: ESLint,
TypeScript, 66 test files / 279 tests, and Next.js production build. The naming
inventory generator wrote 31,410 identifier entries. `git diff --check` passed.

Code review found no remaining issue in the owned diff. The prior direct-key
rejection is intentionally removed per the owner's clarified product rule.

PCT128 release: `/opt/rehearse/.releases/8cbcc46-lfl155`, cloned from the
running `/opt/rehearse/.releases/23a57d5-lfl154` tree with four committed
runtime files overlaid. Production Compose configuration and image build
passed. Image `rehearse-app:8cbcc46-lfl155` has digest
`sha256:3bdbe23774642d3b34072f721bcb19ece493460d6e0e69270d93ebd215d515f5`.
Only the app container was recreated; it is healthy with zero restarts.
PostgreSQL and retention scheduler container IDs were unchanged and have zero
restarts. No migration or database write occurred for LFL-155. LAN and public
health returned HTTP 200; signed-out `/test-center` returned HTTP 307.

Rollback: recreate the app from retained release
`/opt/rehearse/.releases/23a57d5-lfl154` and image
`rehearse-app:23a57d5-lfl154`. An authenticated retry of the saved learner
turn remains unverified; this receipt does not claim classroom acceptance.

## Data and rollback

No migration or learner-data mutation is required. Rollback restores the
previous app image; existing conversation messages and retryable learner turns
remain unchanged.
