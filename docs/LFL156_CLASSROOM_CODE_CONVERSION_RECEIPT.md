# LFL-156 — Convert workshop practice codes to classroom codes

Status: authorized; production conversion in progress.

## Owner direction

The owner corrected the requested access-code type: the two supplied Full Test
practice codes are to be classroom codes, not private codes.

## Read-only production evidence

PCT128 lookup matched the supplied code hashes to two active, unexpired private
invitations:

| Workshop label | Resource | Current state |
|---|---|---|
| Full Test 1 | `ets-volume1-practice-test-a` | One existing claimed assignment; expires 2026-11-30 |
| Full Test 2 | `ets-volume3-practice-test-a` | One existing claimed assignment; expires 2026-11-30 |

The database stores only code hashes. The codes and hashes are not written to
this receipt.

## Authorized operation

Change only `protefl_resource_invite.invite_kind` from `private` to
`classroom` for the two matched invitations. Preserve each invite ID, claim
fields, expiry, resource and assignment scope, assignment title, existing
learner assignment, and every attempt/result/event. No code regeneration,
revocation, database migration, or app restart is needed. The existing
classroom-claim implementation creates a separate assignment for each
authenticated learner.

## Verification and rollback

Post-update verification is pending. Confirm both matching rows are classroom,
unexpired, and unrevoked, and confirm each retains its prior claim and active
assignment. Roll back only these two `invite_kind` values to `private` if
required; do not delete or rewrite assignments or attempt history.
