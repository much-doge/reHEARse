# LFL-167 Package 2 Listening Q27 pronoun defect

Date: 2026-11-27 (Asia/Jakarta)
Status: confirmed; content revision not yet published

## Finding

The latest uploaded resource on the main site is
`toefl-exercise-package-2-reviewed` version 2 (created 2026-11-26 WIB). Its
Listening item **27** is the item with the gender mismatch, not item 29.

- Prompt: “What does the professor mean?”
- Key: **B** — “She will investigate why the reserve articles are unavailable.”
- Distractor D: “She will postpone the papers until the articles are returned.”

The professor is the second speaker in the exchange and is male. Pitch analysis
of the mapped segment (855.446–879.258 s) gives approximately 180–250 Hz for the
student’s long turn and approximately 104–128 Hz for the professor’s reply
(“Really? Well, I’ll look into it and get back to you in class.”). Options B and
D therefore use the wrong pronoun.

Item 29 is a different item (next-bus question, key A) and has no gender defect.

## Classification

- Key content is correct: the professor will investigate the missing reserve
  articles. Key **B** stands.
- Option wording is wrong: B and D should say “He”, not “She”.
- This is a content correction to a published package revision, not a code
  defect. The v2 manifest hashes cover the questions file, so it must be issued
  as a new reviewed package revision (v3), not edited in place.

## Evidence

- Package questions and key:
  `apps/protefl-center/content/toefl-exercise-package-2-reviewed-v2/metadata/`
- Timing: `listening-question-map-v1.json`, question 27, context 855446 ms,
  question end 879258 ms.
- Local pitch measurement of the segment; method is a draft check, not speaker
  diarization.
