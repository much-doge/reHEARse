# LFL-205 · Sentence Foundations as a composable Learning Station

Status: implementation in an isolated branch from `origin/main`; local source
and preview only. Learning Station remains off main and production until the
owner reviews it. LFL-204 owns migration 068; this work uses the next additive
migration only if persistence requires it.

## Purpose and boundary

Continue Learning Station 01.01, “Find the complete subject,” as a focused
independent and teacher-led grammar activity. Its content is a Body without
Organs: lesson blocks are independently addressable and can be combined,
omitted, revisited or reordered. Any displayed arrangement is one composition,
not a required curriculum sequence. Related concepts and blocks connect by
explicit links. The app shell owns navigation, access and learner session;
content blocks do not depend on a particular shell.

## Approved behavior

- Reuse and revise the held 01.01 station source from `draft/learning-station`
  on a fresh `origin/main` branch. Do not import other draft changes.
- Make reusable templates for explanation, example, illustration, materials,
  learner question, worked reveal, clue, revision and transfer. Compose them
  in at least two valid orders and allow the learner to add, hide and reorder
  blocks with keyboard and touch controls.
- Keep one learning target: mark the complete subject span in a sentence.
  Exclude subject head, verb classification, agreement and sentence-completion
  instruction from this unit.
- Start each learner practice run with exactly three fixed authored questions.
  Only then offer locally generated, grammar-valid practice. Generate from
  reviewed subject/action families, preserve agreement, and adapt the next
  example from the learner’s correct, incorrect or uncertain response.
- Provide clear neutral clues, a revisable choice, optional reveal and a fresh
  transfer question. Show no score, progress percentage, rank or mastery.
- Persist every exact fixed/generated question instance with template and
  generator versions, prompt, choices, solution and basis. Append response,
  uncertainty, clue, revision and reveal events. Reload restores the same
  instance and events; retry creates a new run; no silent reroll.
- Validate all writes against server-owned immutable instance data. Require
  signed-in learner ownership, input bounds and idempotency. Answer keys and
  event history never appear in unrelated views or public APIs.
- Keep teacher projection on a separate read-only path, with no learner
  choices, run history, answer events, analytics or autosaved state.
- Use no external model, telemetry or provider calls. Preserve the Test Center
  boundary and append-only evidence.

## Review rounds and verification

Complete up to six meaningful self-review rounds. For each, record the issue
found, evidence, change and recheck. Exercise domain validation, migration,
ownership, idempotency, immutable instance retrieval, refresh/resume, retry,
teacher isolation, composition reuse, keyboard/touch, narrow layout and local
preview screenshots. Run project checks and a disposable local database/API
journey if available. Distinguish generated synthetic examples from authored
seed material. The owner’s review and acceptance remain open.

## Rollback and release boundary

Source rollback is a branch revert. Persistence uses only additive tables and
append-only events; do not change published learning activity or Test Center
records. Every commit is pushed immediately to its matching GitHub branch and
the exact remote SHA is verified under D075. Do not merge, deploy, run a live
migration or claim production/classroom acceptance.
