# LFL-200 · Sentence foundations

Draft station 01.01 from LFL-198. Identify a complete subject in a simple
declarative sentence. Keep agreement, subject heads and verb classification
outside this visit. Original, readable examples for individual and projected
use. No learner scoring, provider calls, Test Center data or persistent writes.
Dashboard entry for signed-in users, requireUser on the destination,
existing session guard and return link. Staff-only projection starts clean.
Verify notice, uncertain and partial selections, revision, optional reveal,
a new example with less guidance, keyboard controls, role boundaries,
mobile layout, reload clearing choices and return to dashboard.

## Design and verification

Reuse the dashboard entry pattern, app shell, brand, typography and button
styles. The station keeps its diagram, read-aloud control and word selection
separate from the lesson data. Each sentence declares an optional time
opener, the complete subject and the action. Combining only compatible
subject and action families keeps agreement intact. A new draw changes the
subject. The five families yield 42 pairs with three opening variants each.
New activities can reuse the interaction when the task is marking a span.
Different grammar decisions need their own clues and examples.

Local Chromium with a disposable migrated PostgreSQL database and synthetic
learner, teacher and admin sessions passed dashboard entry, anonymous
redirect, role visibility, class reveal and hide, keyboard selection,
clue, revision, uncertainty, transfer, regeneration and reload. Inspected
1360 and 390 px layouts. Local standalone preview also exercised the
updated explanation and 15 generated diagrams at 390 px. Private evidence
under .secrets/ls200. No recording of personal choices. The local English
voice depends on installed device support. Audio quality, live classroom
use and production deployment remain unverified.

`pnpm check` passed including 738 tests (4 skipped), production build and hosted teaser smoke. Rechecked component lint after wording polish.
