# LFL-199 · Listening precision

Sprint acceptance pending independent review. LS-01 to LS-07 cover explicit click intent,
selected-only clips, dedicated directions, package boundaries, missing prompt starts,
clock alignment and mandatory evidence. Scope includes the candidate player, recovery
hook, authenticated playback commands, saved session, teacher-pinned mode, historical
attempts and review. Verify full and sparse playback, retry, reload, interruption,
ownership, answer windows and both display sizes. No production change.

## Governance review

Root review corrected the distinction between the start of Part C (Q38 or Q39)
and the form count (50), retained look-ahead and closed-window safeguards,
and scoped exhaustive combinations to each group plus cross-group fixtures.
The historical LFL-166 allowance for earlier unselected prompts is superseded.
D074 applies to full playback, click and retakes. Existing evidence remains
immutable under D072. No deployment or sprint acceptance follows from these
criteria. Documentation verification used git diff --cached --check.
