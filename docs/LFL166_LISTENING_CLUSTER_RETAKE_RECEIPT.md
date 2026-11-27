# LFL-166 Listening cluster retake playback

Date: 2026-11-27 (Asia/Jakarta)
Status: source and dev1 verified; hosted/main release not updated

## Defect

The Package 2 Listening map maps every Part B/C question in a conversation or
talk group to the group's `contextStartMs` (for example, questions 38–41 all
start at 1535127 ms). The client and the server playback session used
`questionAudioStartMs` for a prompt-only start, so:

- “Play this question” actually replayed the whole shared passage;
- a focused autoplay retake replayed the passage for every selected item in the
  same group, instead of once per cluster.

Example: question 39 has a spoken prompt clip start of 1606723 ms, but started
at 1535127 ms — replaying the talk and question 38 before question 39.

## Fix

Commit `18178c8`:

- `listening-playback.ts` and `listening-session.ts` prefer
  `spokenQuestionClipStartMs` for prompt-only playback, falling back to
  `questionAudioStartMs` for older maps;
- the first selected item in a group still starts at `contextStartMs`;
- the question-click panel now exposes separate “Play this question” and
  “Play conversation or talk + question” controls;
- review audio uses the spoken prompt start;
- the client’s boundary list includes the spoken prompt start.

## Verification

- `pnpm lint`, `pnpm typecheck`, and `pnpm test` pass: 68 files, 294 tests.
- New unit tests cover prompt-only starts for later group items on both the
  client and the playback session.
- Dev1 image `rehearse-app:18178c8`,
  digest `sha256:73b6b307f28270d2e4e16c424ede4e6514560fe828e64684d954cde69088616c`;
  container healthy with zero restarts.
- Public dev1 `/api/health` 200 and Ask Miko teaser 200 after redeploy.

## Limits

- An authenticated browser retake journey was not run; the cluster behavior is
  verified by unit tests and the map values, not by a live candidate attempt.
- Hosted `rehearse.najala.org` still runs `rehearse-app:cb88757-lfl162`; the
  fix has not been released there. Deploying requires a PCT128 release build.

## Rollback

Revert `18178c8` and rebuild the app image. No migration or database change was
made.

## Hosted update — 21:50 WIB

The fix is now on the main site as part of the LFL-168 release
(`rehearse-app:lfl168`). See
[LFL-168](LFL168_PACKAGE2_V3_RELEASE_RECEIPT.md).
