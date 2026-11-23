# LFL-154 — Ask Miko direct-disclosure boundary

Status: source complete on 2026-11-23; deployment pending.

## Reported failure

In completed student review, the learner asked `jawabnya apa?` about the
Structure item whose sentence ends with `_____ of scientific and intellectual
research.` The saved turn was marked `unsafe_reply` and Miko's generated reply
was discarded.

## Code-review finding

**Intent, high:** `replyGivesKey` treated any occurrence of the normalized keyed
option as direct disclosure. A correct option such as `a wide range` is also
ordinary language needed to explain noun-phrase structure, determiners, and
word order. The validator therefore censored useful teaching independently of
whether the reply actually stated the answer.

**Standards and safety:** The structured/non-empty provider contract, private
server-side key, role/ownership checks, input/context bounds, timeout,
non-stored provider request, append-only retry state, and content-free logs are
separate controls and do not require blanket substring censorship. D066 keeps
direct answer disclosure blocked while allowing natural option analysis.

## Implementation

- `replyGivesKey` now accepts ordinary quotation, comparison, transformation,
  and grammatical discussion of keyed option text. It rejects explicit keyed
  letters, answer declarations, and selection instructions.
- Test Center prompt v7 tells Miko to teach generously and creatively, use
  every option freely, and avoid only direct key disclosure. It retains no
  required narrative structure or response length.
- The learner-facing failure copy now explains the rare remaining boundary as
  a too-direct answer rather than a generic safety rejection.
- No `max_output_tokens`, verbosity, or reply-character ceiling was added.

## Code review

**Intent:** The original blanket substring rule was the cause of both supplied
examples failing: common answer language could not appear in any explanation.
The new seam distinguishes pedagogical use of option language from an explicit
answer declaration. No additional tutoring constraint was introduced.

**Standards and safety:** Candidate DTOs still receive no key. The private key
remains server-side grounding, the structured reply envelope is validated, and
only explicit disclosure is rejected before persistence. Access, append-only
history, retry behavior, privacy, context bounds, and provider storage are
unchanged. No unresolved review finding remains in the owned diff.

## Verification

- Focused application/provider tests: 2 files, 18 tests passed.
- Repository ESLint passed.
- TypeScript check passed.
- Full Vitest suite: 66 files, 289 tests passed.
- Next.js production build passed.
- Naming inventory regenerated with 31,449 entries.
- `git diff --check` passed.

Production deployment and an authenticated retry of the saved learner turns
remain separate evidence gates.

## Data and rollback

No migration, attempt/result mutation, or conversation rewrite is planned.
Rollback restores the prior application image/commit; saved pending learner
turns remain available for retry.
