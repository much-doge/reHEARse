# LFL-162 — TOEFL Exercise Package 2 validity and release review

Status: in progress; deployment blocked by content-acceptance failures

Date: 2026-11-26

## Authorized outcome

Review all recovered and reconstructed TOEFL Exercise Package 2 content against
the package transcript, questions, ordered choices, answer key, source lineage,
distractor quality and intended difficulty. Preserve the deployed v1 package and
all attempt evidence. Publish any accepted correction as a separate immutable
package revision and deploy it to PCT128 only after the applicable package gates
pass.

The owner expressly authorized review and correction of the transcript-grounded
Listening Part A items and requested PCT128 deployment. That authorization does
not convert reconstructed distractors into historical source choices or supply
empirical item statistics.

## Governing distinction

This review distinguishes:

- **source-faithful content**: wording, ordered choices and key recovered from a
  matching source copy;
- **source-matched dialogue**: the exchange and spoken cue match, but the printed
  ordered choices remain unavailable;
- **transcript-grounded reconstruction**: one answer and three distractors were
  authored from the package audio/transcript;
- **intended difficulty**: an editorial judgment based on inference depth and
  distractor plausibility; and
- **empirical validity**: item difficulty, discrimination and reliability based
  on representative response data. No empirical validation dataset is present.

A reviewed practice package may use transparently labelled reconstruction under
the owner's direction. It must not be represented as a source-faithful historical
form or a psychometrically validated TOEFL instrument.

## Fresh structural observations

The v1 package verifier passes with 50 Listening, 40 Structure and 50 Reading
items. The Listening audio is 2,000.407098 seconds / 32,007,775 bytes. The teacher
transcript covers 50 unique question numbers from 1 through 50. These structural
results do not establish semantic correctness, audibility or source fidelity.

Answer-position distribution in v1 is:

| Scope | A | B | C | D |
|---|---:|---:|---:|---:|
| Listening 1–30 | 8 | 12 | 9 | 1 |
| Listening 31–50 | 5 | 5 | 6 | 4 |
| Listening 1–50 | 13 | 17 | 15 | 5 |
| Structure 1–40 | 9 | 11 | 9 | 11 |
| Reading 1–50 | 13 | 12 | 15 | 10 |

The Part A distribution is a release-blocking construction defect. One D key in
30 reconstructed items is not a credible natural distribution and can create a
test-wise answer-position cue. Reordering choices merely to balance letters is
also insufficient: each reordered distractor must remain coherent with the
spoken question and transcript.

## Listening 1–30 source review

Complete historical ordered choices have currently been recovered for package
items 4, 6, 26, 29 and 30. Exact historical dialogue/source positions without a
complete printed choice set have been identified for items 1, 5, 8, 9, 13, 17,
21 and 25. The other seventeen items remain transcript-grounded reconstructions.

The recovered sets establish these material corrections:

| Package item | v1 key | recovered key | Finding |
|---:|:---:|:---:|---|
| 4 | B | A | Original option order was not preserved. The response meaning is attendance after work; speaker/pronoun assignment must be confirmed from audio before importing the recovered wording. |
| 6 | A | D | The answer meaning is unchanged: the speaker will pay for lunch. The letter differs because v1 reordered the choices. |
| 26 | C | D | The answer meaning is unchanged: Mary could not attend because she was ill. The letter differs because v1 reordered the choices. |
| 29 | A | A | Correct meaning and letter agree; v1 distractors are not the recovered historical distractors. |
| 30 | B | C | The recovered set asks whether Paul has finished preparing his presentation. V1 paraphrases the same problem but does not preserve the printed choice set or order. |

No evidence currently proves a wrong answer *meaning* among these five. The
defect is source fidelity and option order, not automatically semantic scoring.

## Reconstructed-item quality review

Every v1 Part A key is supported by its associated transcript, but several
distractor sets do not yet meet the requested editorial standard:

- Q1 and Q9 contain extreme or weakly motivated alternatives rather than four
  comparably plausible interpretations.
- Q3 has only one transcript-grounded interpretation and three weak actions or
  claims that neither speaker suggests.
- Q7 is ambiguous in emphasis: the salesperson will check for blue, but the
  final move also proposes white. The spoken question must determine which
  implication is tested; the current authored stem may not reproduce that cue.
- Q11 includes alternatives about cleaning and location that are not competitive
  interpretations of “I would never have noticed.”
- Q16 includes a speculative future-restock alternative unsupported by the
  exchange.
- Q24 correctly infers shrinkage risk, but “buy a larger size” is more specific
  than the spoken response. A source cue or carefully bounded implication is
  needed to keep one unambiguously best answer.
- Q27 includes an implausible home-delivery distractor that is too easy to
  eliminate.
- Q30 must use the recovered printed set rather than the v1 authored set.

Other reconstructed sets are semantically coherent but still lack evidence that
their wording, order or difficulty matches the historical source. They remain
practice content, not recovered source content.

## Topic-similar candidate review

Loose matches for grand-opening sales, postal services, blue shirts, coffee
spills, public speaking, historical novels, wrong bus stops, cotton shirts,
reserve articles and stew were reviewed. They are phrase or topic collisions,
not matching historical choice pages. A later school-listening adaptation of
Q30 changes engineering to economics and adds advice to consult a professor;
it is downstream adaptation evidence, not the original choice source. None of
these loose candidates is accepted as an original A–D set.

## Grammar and Reading state

Grammar and Reading are structurally complete and their key-position
distributions are not anomalous. LFL-161 records Grammar 1–15 as a boundary
reconstruction from the October 2003 form, Grammar 16–40 as local source-image
transcription, and Reading as five source-matched blocks. LFL-162 has not yet
repeated the required item-by-item visual comparison of every Grammar blank or
underline and every Reading source line/reference. Those checks remain required
before the reviewed package can pass content acceptance.

## Acceptance decision at this checkpoint

Do not deploy a reviewed revision yet. Required open gates are:

1. confirm each recovered Part A set against the matching spoken cue and audio;
2. resolve Q4 speaker/pronoun wording and Q7/Q24 implication scope;
3. replace or revise every weak reconstructed distractor under a recorded rubric,
   while retaining an explicit reconstruction label;
4. review the resulting answer-position distribution without treating balance
   alone as evidence of quality;
5. repeat the complete Grammar blank/underline and Reading line/reference audit;
6. listen to every mapped audio boundary using the browser asset;
7. regenerate all package hashes and pass the package verifier, `pnpm check`,
   build-asset inspection and required full/section/retry/reset/access journeys;
8. verify PCT128 state read-only, create and validate a protected backup, apply
   only an additive reviewed-package migration, and verify authenticated hosted
   candidate and teacher behavior.

The deployed v1 package remains immutable. No production state or learner data
was changed by this checkpoint.

## Checks run at this checkpoint

- `python3 apps/protefl-center/scripts/verify-diagnostic-package.py apps/protefl-center/content/toefl-exercise-package-2-v1` — passed, 50/40/50.
- `ffprobe` on the bundled Listening audio — 2,000.407098 seconds and 32,007,775 bytes.
- transcript coverage query — 50 unique questions, exact range 1–50.
- answer-key distribution queries — counts recorded above.
- `git diff --check` — passed.

No application tests, production build, browser journey, production access,
migration or deployment was run at this checkpoint.
