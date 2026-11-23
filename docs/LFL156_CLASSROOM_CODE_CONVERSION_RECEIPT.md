# LFL-156 — Convert workshop practice codes to classroom codes

Status: converted and verified on PCT128 on 2026-11-23.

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

The guarded PCT128 transaction updated exactly two rows and committed. A
separate post-commit query confirmed both are `classroom`, unexpired through
2026-11-30, and unrevoked. Both remain claimed, each retains its one active
assignment, and both resource/package bindings and assignment titles are
unchanged. No app restart or migration occurred. Existing attempts, results,
and events were not modified.

Rollback only these two `invite_kind` values to `private` if required; do not
delete or rewrite assignments or attempt history.
