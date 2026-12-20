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
