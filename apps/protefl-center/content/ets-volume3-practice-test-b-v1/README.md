# ETS TOEFL ITP Level 1 Volume 3 · Practice Test B

Full structured Test Center package for Practice Test B of the owner-authorized
ETS TOEFL ITP Level 1 Practice Tests, Volume 3. The candidate interface renders
editable web content; source page images and the book PDF are not candidate
content.

## Sections

| Section | Questions | Source |
|---|---:|---|
| Listening | 50 | book pages 63–72; complete matched recording |
| Structure | 40 | book pages 73–81; Q1–15 completion, Q16–40 written expression |
| Reading | 50 | book pages 82–103; five passages, Q1–50 |

The answer key is from book page 105. The shared raw-score table is retained;
raw scores without a source entry use the explicitly labelled Volume 1
Practice Test A crosswalk.

## Files

- `metadata/questions-practice-test-b-v1.json` — all 140 questions with A–D
  options, part identity, exact Structure blanks/underlines, and Reading
  passage lines.
- `metadata/answer-key-practice-test-b-v1.json` — 50/40/50 key.
- `metadata/instructions-practice-test-b-v1.json` — Listening, Structure and
  Reading directions.
- `metadata/score-conversion-practice-test-b-v1.json` — source-backed ranges.
- `metadata/listening-pauses-v1.json` and
  `metadata/listening-question-map-v1.json` — native answer windows and
  per-question/group playback boundaries on the original audio clock.
- `metadata/listening-alignment-audit-v1.json` — recording/script and group
  transition evidence.
- `source/practice-test-b-listening.m4a` — complete Listening recording,
  AAC, 2,094.254 s.
- `teacher/listening-transcript-v1.json` — per-question and complete B/C group
  transcript for authorized teacher review.

## Source boundary

The complete book source remains in the adjacent immutable
`ets-volume3-practice-test-a-v1/source/` package, as recorded by the Test B
Listening source checkpoint. Audio matching and the 50 native answer windows
are documented by that checkpoint; this package reuses them unchanged.

## Status

Structured content and structural verification are complete when the receipt
records them. Classroom playback and an independent human listening/key review
remain separate acceptance states; this README does not claim them.
