# LFL-205 · Sentence Foundations as a composable Learning Station

Status: source complete in isolated branch `codex/lfl205-learning-station`,
based on `origin/main`. Learning Station remains off main and production until
the owner reviews it. LFL-204 owns migration 068; this work uses additive
migration 069.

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

## Six implementation review rounds

1. **Keep one grammar target and exact answer spans.** Checked all three
   authored snapshots and every supported generated subject/action family.
   The fixed items are complete-subject identification only; subject head,
   finite verbs and agreement remain outside this unit. Domain tests validate
   token spans, sentence reconstruction and agreement-family mapping.
2. **Protect evidence and learner ownership.** Applied migration 069 to a
   disposable PostgreSQL 17 database. A synthetic DB journey checked three
   fixed snapshots, hidden answer fields, idempotent begin and event writes,
   payload mismatch rejection, answer/revision/uncertainty/reveal/advance,
   deterministic generated material, refresh restoration, cross-learner 404,
   and update/delete trigger rejection on all three append-only tables.
3. **Make composed practice navigable.** A browser pass found three saved
   question buttons with indistinguishable accessible labels. Replaced these
   with sentence ordinals and pressed state. The desktop flow then selected
   another fixed item and reached the local transfer item.
4. **Keep the selected question through events and reload.** A synthetic
   learner pass found the page returning to the run’s active item after
   selecting another saved item and recording uncertainty. Added `instanceId`
   to the local URL state and retained the event’s viewed item after answer,
   clue, uncertainty and reveal. Rechecked the same question, uncertainty,
   revision history and answer after reload.
5. **Separate teacher use and check responsive/keyboard access.** Synthetic
   teacher projection exposed no learner run state; its API GET returned 403.
   Teacher reveal is local to the projection. Learner desktop and 390 px
   mobile had no horizontal overflow. Tab reached “Arrange blocks” with a
   visible 3 px focus outline; Enter opened its controls. Touch-sized buttons
   remain native buttons.
6. **Reconcile preview and release evidence.** The stand-alone preview’s
   interactions were checked independently (alternate composition, hide and
   restore, clue, correct response and 390 px width). Full ESLint passed;
   `tsc --noEmit` passed; Vitest reported 422 passed and 3 skipped; and
   `next build --webpack` passed with both Learning Station routes present.
   The disposable DB journey and synthetic role-based browser journey passed.
   `pnpm check` itself could not start because the runtime wrapper failed to
   open its SQLite manager store and could not fetch the pinned package
   metadata; its underlying lint, type, test and build commands were run
   directly and passed. Screenshots and the sanitized synthetic browser matrix
   are in the sibling visualization directory linked below. No production data
   was used.

The owner’s review and classroom acceptance remain open. The local preview is
not a production deployment.

## Evidence

See the [grammar-v2 preview, screenshots and synthetic browser evidence](/home/miko/.codex/visualizations/2026/12/20/01a292f5-9c64-7602-9363-3ea5c164a1ab/grammar-v2/README.md)
in the workspace visualization folder for the stand-alone HTML preview,
desktop/mobile/teacher captures and the synthetic-only browser result matrix.

## Rollback and release boundary

Source rollback is a branch revert. Persistence uses only additive tables and
append-only events; do not change published learning activity or Test Center
records. Every commit is pushed immediately to its matching GitHub branch and
the exact remote SHA is verified under D075. Do not merge, deploy, run a live
migration or claim production/classroom acceptance.

## Owner review · focused station

Restore the draft's illustrated example, guided practice and fresh sentence
as one visible task at a time on the authenticated station route. Keep the
optional composition tools out of the default lesson. Check learner and
projection layouts, example contrast, answer visibility, returning to a
selection, saved run links, and the transition after three authored items.
Keep POST and restore routes, access checks, migration 069 and stored evidence
unchanged. No production release.

Restored the initial illustrated example and contrast using the original
draft's diagram and device voice. The shared focused layout shows one
stage at a time. Lesson materials and layout remain optional. The learner
gets a single question with compact history, inline guidance and on-demand
secondary controls. The teacher starts with the diagram covered and can
invite a new spoken sentence without recording classroom responses.

Authenticated local Chromium with disposable PostgreSQL and demo roles
verified the learner contrast, mobile clue, selection across navigation,
revision, three fixed questions, generated follow-up and exact reload.
Teacher projection, diagram, reveal and oral transfer were exercised.
Screenshots are in the local grammar-v3/review.html gallery. Device speech
quality and classroom use remain unverified. Scoped ESLint, TypeScript,
Vitest (422 passed, 3 skipped), next build and diff checks passed. Revert
this UI commit to restore the prior layout. No deployment or main merge.

## LFL-205 · Studio lesson UI

The learner and projection shells will supply practice, help and optional layout
tools. Explore and Guided practice use the verb and head only as clues to the
complete span. Check explicit teacher reveal, keyboard and reduced motion,
stage navigation, preserved input and initial resume. Existing authenticated
routes, role checks, storage, history and API remain with integration.

The new StudioLesson export takes practice, progress, help, project and optional
children. The caller supplies the station stylesheet and ls-visit container.
Local synthetic Chromium checks at 390 × 844 (reduced motion) and 1280 × 850
covered guided reveals, preserved input across stages, started-state resume,
teacher reveal and hide, and horizontal fit. A separate virtual-time check
exercised all three clues and replay. These were temporary isolated harnesses.
Authenticated routes, keyboard journey, persistence, containers and classroom
acceptance remain open for integration. Revert this slice before integration
to remove it. No deployment.

### Interactive guidance revision

Check the learner's verb, noun and complete span locally, with retry at each
step. Keep projection reveal-only. Restore local speech and contrast, supply
the active stage to help, and verify the existing practice slot stays mounted.
No route, role, storage or integration changes.

Temporary isolated Chromium harnesses passed at 390 and 1280 px for wrong
selection, retry, all three targets, teacher reveal/hide, detail contrast,
stage-aware help, resume and mounted input. Timed replay, reduced motion,
keyboard Tab/Space/Enter and focus after retry passed. Mocked browser voices
verified local selection and both utterances. Actual voice quality and the
authenticated integrated journey remain open. Revert this revision to restore
the previous guidance.
