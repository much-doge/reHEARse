# LFL-143 — Ask Miko homepage teaser semantic failure

Status: semantic acceptance failed on an owner-provided homepage-preview
transcript. Its originating environment was not independently verified. This
record captures the observed defect; no application code or production data was
changed under this Work ID.

## Observed interaction

The homepage teaser showed exchange 2 of 3. The learner pasted a TOEFL ITP
multiple-choice Structure question. In the transcript supplied by the owner,
Ask Miko selected option A, presented it as the answer, and gave a confident
grammatical rationale. The owner stated that the key is option C. After the
learner corrected Ask Miko, it again declared A correct and repeated the same
rationale.

The exact passage and full chat are omitted here because the defect can be
tracked without copying the source item or duplicating the stored anonymous
transcript.

## Why this fails

The homepage teaser is allowed to identify an answer to a pasted multiple-
choice exercise, unlike the Test Center tutor. It is still required to give a
correct answer and clear evidence hints. This response confidently selected a
wrong option and did not respond appropriately when the learner corrected it.
The observable behavior fails factual accuracy and correction handling; it is
not evidence that the Test Center tutor disclosed the keyed answer.

The current Test Center `replyGivesKey` check only detects the keyed letter or
keyed option text. This teaser conversation uses the separate public prompt and
is not protected by that Test Center check. The failure therefore needs a
teaser-specific semantic evaluation and suitable correction behavior rather
than treating the Test Center key guard as a fix.

## Required follow-up before AM-03 acceptance

- Add a regression case where the provider gives a confidently wrong option,
  then receives a learner correction. Verify the resulting learner-facing
  behavior against the reviewed key and source sentence.
- Evaluate the configured provider on a bounded set of reviewed TOEFL ITP
  examples across Structure, Reading, and Listening. Record answer accuracy,
  evidence-hint quality, language matching, and behavior when a learner
  challenges an answer; do not store raw provider output in operational logs.
- Define a safe response when Ask Miko cannot resolve a challenge from the
  supplied source: it should acknowledge uncertainty and guide the learner to
  the evidence instead of confidently repeating an unverified choice.
- Re-run the production teaser interaction after a code or prompt correction
  and record the resulting acceptance evidence. Keep AM-03 acceptance failed
  until these checks pass.

## Scope and preservation

This Work ID records the owner-reported defect only. It does not modify provider
configuration, stored transcripts, learner attempts, answer keys, production
data, deployment state, or the unrelated presentation and PDF files. Any
corrective implementation must use a separate authorized Work ID and follow
the existing Ask Miko privacy, provider, retention, and deployment controls.
