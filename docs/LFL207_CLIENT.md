# LFL-207 · Practice history UI

Assigned learner → dashboard station → Sentence practice → history → set.
The learner-only station GET returns owned practices newest first. Number
from oldest to newest. Use practice-list.v2 set targets in ordinal order.
A set opens at the first unfinished sentence, or at the first saved sentence
when complete. Same-practice choices use onView. Other practices load a
native runId and instanceId link. Never post an event just for browsing.

Keep the current practice, set and sentence visible with history closed.
Check a second practice at sentence two with an unfinished ten in the first,
multiple generated sets, completed sets, reload, keyboard and narrow layouts.
Keep an explicit route to another ten without resetting progress. Confirm
a new practice before begin. Original client scope excluded teacher, assignment, event, report and
persistence changes. Server contracts and authenticated integration are
coordinated separately.

History stays above the prompt. The shortcut prefers an unfinished generated
set in the current practice, then the newest other eligible practice. The
header tracks the viewed set. Each set shows saved actions, never correctness.
A confirmed final anchor event prepares the first ten automatically while
retaining the result. Reopening completed anchors cannot prepare a batch by
itself. Explicit addition remains available on a completed last set. A native
confirmation separates a fresh practice from extending the current one.

The UI accepts v1 lists during integration, deriving the loaded set summaries
from the current questions. Direct links into other sets require v2. Verified
component types with the coordinator's v2 contract in an isolated copy.
Chromium with synthetic v2 responses, reduced motion and muted sound at
1366 and 390 px passed Practice 2 sentence 2 → Practice 1 set 1 sentence 5,
reload, same-run draft retention, completed-set review, return to set 2,
zero writes while browsing or cancelling, a single confirmed begin, automatic
first ten, explicit further ten, and concealed teacher projection. Authenticated
server and assignment checks remain with integration. Revert the client
commit to restore the previous controls. No production changes.

## Owner revision · focus on the sentence

The earlier top banner and inline list compete with the question and push it
down when history opens. Keep the current location and sentence selector next
to progress. Place history after answering controls. A native modal keeps the
task in place, groups actual sets by practice, and restores focus on dismissal.
Provide a quiet direct return to unfinished work. Keep new practice separate
from adding sentences. Verify keyboard dismissal, mobile reachability,
focus after selection, read-only navigation and preserved in-tab drafts.

## Owner extension · guided submissions and feedback
Learner Guided practice → Check → assigned learner API → immutable migration 072 → personal guided history, including retries across sessions. Sentence answers, revisions, clues, uncertainty and reveals remain on the existing run API. No draft clicks, teacher submissions, scores or diagnostic changes. Check duplicate requests, storage failure and retry, role and owner isolation, legacy runs, reload, keyboard, narrow screens, silent review and muted feedback. A brief retry prompt must leave the instruction available afterwards.

### Implementation and local evidence

The owner explicitly extended the original client scope to include guided persistence. Apply 072 before serving this build. The learner-only guided endpoint stores the dog exercise version, step and chosen word indices per Check. Keep the v1 prompts, word order and targets immutable for historical rendering. A repeated request ID with a different payload fails. Read newest first in pages of 20. Earlier unsaved guided work cannot be recovered. For rollback revert the application change and retain 072 and the evidence.

The finished count refers to closed sentences. All submitted choices are accessible separately. Feedback uses local Web Audio only. A fresh partial or incorrect result shows a nonblocking 2.6 second prompt above the task. The persistent hint and token markings remain. Muting leaves the visual path intact.

Local PG17 migration 072 and authenticated Chromium with the separate practice-list.v2 server snapshot 07c12c7 passed guided retry after lost acknowledgment, conflict rejection, second browser session, sound and mute, sentence retry, silent reload, review and exact cross-practice resume at sentence 5 of 10. Screens checked at 390 and 1366 with overflow checks at 320. Synthetic fixtures also covered keyboard dismissal, draft retention, new practice confirmation, additional sets and teacher concealment. API tests covered role, assignment, origin and owner scoping. Local evidence in ~/.local/share/siwot/evidence/lfl207-ux/index.html. This branch alone retains the v1 fallback for other practices until integration.

pnpm check passed lint, typecheck, 462 tests (3 skipped) and Next build, then intentionally stopped before hosted smoke (77). After final prompt placement and finished-count wording, 16 focused tests, synthetic Chromium and authenticated browser checks passed. No application container build, production change or classroom acceptance.
