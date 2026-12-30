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
a new practice before begin. No teacher, assignment, event, report or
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
