# LFL-195 · Session checks on return

The root layout mounts src/components/session-notice.tsx above dashboard,
Test Center and legacy pages. It responds to focus, restored pages and
visibility becoming visible. It does not record departures or change test
timers, listening recovery, answers or attempts.

GET /api/session retains the private no-store auth-session.v1 response and
adds an optional staff boolean from currentUser (teacher or admin). No
identity fields are sent. Older responses without the hint get learner
presentation on shared routes. Staff-only Teaching, Manage and Scores start
in background mode while the first check resolves. The hint grants no access.

Staff continue using the page during routine checks. Learners get a modal
while the return check runs. A confirmed signed-out response offers sign-in
in another tab. Failed checks, including timeout or malformed replies, give
a separate retry action. All roles retain the 15-second interval, online
recovery and blocking on a failed or expired check under LFL-034. Only one
request runs at a time. The native dialog keeps underlying content mounted
and inert and prevents Escape dismissal. Teaching and Scores are now safe
return destinations and still enforce staff authorization on the server.

Rollback by reverting the session UI, optional response field and return
allowlist together. No migration, session changes or provider changes.

## Local verification, 20 December 2026

- pnpm check passed ESLint, TypeScript, 701 tests (4 skipped) and Next build.
  Hosted teaser transport failed inside sandbox and passed on standalone retry.
- Disposable PostgreSQL 17 with migrations 001–066 and synthetic sessions.
  Chromium dev and production builds verified learner modal and automatic
  dismissal, Escape protection, simulated 503 and manual retry at 360 px,
  sign-out and restored session plus reload for all three roles. Delayed
  session responses left teacher and admin dashboard and Teaching usable.
  Production run switched to another browser page and back with focus
  emulation off. The original page lost focus but remained visible.
  Screenshots in /tmp/lfl195-qa/{checking,retry,learner,teacher,admin}.png.
- No hosted rollout, hidden mobile app lifecycle, live classroom, or full
  sign-in form journey in this check. Recovery used restored session cookies.

## LFL-196 · Illustrated lock explanations

The learner return dialog now explains why switching windows leads to a
temporary lock and asks the learner to stay on the page. The retry action
uses its own pending explanation so it does not imply a window switch.
Failed verification and confirmed sign-out have distinct instructions and
buttons. Inline SVG pairs a lock with switch arrows, connection status or
an account. The text conveys the full meaning without color or imagery.
No new requests, tracking, session fields, timers or database changes.
Staff still verify in the background. Revert this presentation change alone
to restore LFL-195 wording and styling.

Local Chromium with synthetic accounts and disposable PostgreSQL 17 verified
focus return on the learner dashboard, teacher/admin dashboard and Teaching,
Escape protection, automatic unlock, simulated HTTP 503, retry, signed-out
state, session restoration and reload. Desktop and 360 × 720 screenshots
were inspected under /tmp/lfl196-qa/ (checking.png, mobile.png, retry.png,
learner.png). Focus moved between browser pages. Native mobile app switching
and classroom use remain unverified.

The production build also passed the Chromium journeys including the separate
pending retry message. pnpm check passed lint, typecheck, 701 tests (4 skipped)
and Next build. Its final hosted smoke failed transport inside sandbox and
passed on standalone retry. No deployment.
