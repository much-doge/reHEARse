# LFL-217 · Owner authorization and autonomous execution

## Scope and authority

Owner: Windi. Coordinator and implementer: Codex Default. Criteria revision 1 records the owner's exact requested reusable authorization section for the reHEARse project. The change is documentation-only. It adds the section to the project `AGENTS.md` and makes the same rule available in the active LFL-216 worktree. Existing project and shared-playground controls remain authoritative.

The project checkout begins at `25936ef09f3056bb2642c524162f61ca2a3aacd4` on `codex/lfl216-ask-miko-station`; it contains unrelated uncommitted LFL-216, presentation and output work. The active LFL-216 review worktree begins at `d1ebc936c748c6ae8f40a0b9db6734e20a4a1061` on `codex/lfl216-ask-miko-r1-fixes` and contains uncommitted Round 1 fixes. Both sets of existing changes are outside this work item's commit scope and must be preserved.

## Acceptance criteria · revision 1

- **AC1 · Exact owner instruction in project policy.** Given the current project `AGENTS.md`, append the exact section below once, under a suitable standalone heading. Preserve all existing content and controls. Verify the section's wording and that the surrounding diff contains only this addition.
- **AC2 · Active worktree access.** Make the same section available in the active LFL-216 worktree's `AGENTS.md`, without staging, overwriting or conflating its unrelated implementation and receipt changes. Compare the inserted section byte-for-byte with the project checkout.
- **AC3 · Durable work record.** Link this criteria file from a new LFL-217 row in each changed checkout's `docs/CHANGE_LEDGER.md`. Preserve the pre-existing LFL-216 row and unrelated dirty content. Record exact verification evidence and open gates in this file and the ledger.
- **AC4 · Isolated Git handoff.** If the supported Git path is available, stage only the root `AGENTS.md`, this LFL-217 criteria file, and the LFL-217 ledger addition; commit only this governance work, push its matching branch immediately, and verify the remote SHA. Never stage or commit existing LFL-216 or other user-owned changes. If Git writes are denied, save and verify the project policy edit and report the exact blocker without bypassing it or claiming a push.
- **AC5 · Release boundary.** Do not deploy. No code identifier changed, so no identifier inventory regeneration is required. A diff check and exact-text comparison are required; report any unavailable GitHub verification.

## Owner-approved section to add verbatim

## Owner authorization and autonomous execution

The owner grants standing authorization for routine, reversible engineering operations within the assigned reHEARse project scope, including:

- Reading, editing, creating and testing project files.
- Git fetch, pull, branch creation, commits and pushes to the appropriate project branch.
- Running local services, containers, database migrations against test databases, and automated or browser-based verification.
- Coordinating authorized agents through Siwot and completing review–revision cycles.

Do not repeatedly request permission for these operations. Do not invent restrictions or assume that an operation is forbidden without checking the actual environment. If a tool requires approval, use its supported approval mechanism. Respect actual enforced restrictions and report their exact cause; do not attempt to bypass them.

Resolve reversible blockers independently. Inspect available runtimes, tooling, configuration and logs before declaring a task blocked. Continue unaffected work while resolving blockers.

For every review verdict requiring revision, implement the corrections, rerun relevant checks, publish the verified candidate SHA and request another review. Continue until the recorded acceptance criteria and required review rounds are satisfied.

Preserve unrelated work, project-specific safeguards and existing acceptance requirements. Never misrepresent unverified work as complete. Destructive operations, shared-history rewrites and production deployment require explicit authorization.

## Evidence log

| Criterion | Status | Evidence |
| --- | --- | --- |
| AC1 · project policy | pass | Root project `AGENTS.md` has exactly one appended section; the diff shows only that addition. |
| AC2 · active LFL-216 worktree | pass | The active worktree copy has the identical section; byte comparison against project policy and this approved section passed. Existing LFL-216 files remain present and unstaged. |
| AC3 · durable work record | pass | LFL-217 revision 1 is linked from `docs/CHANGE_LEDGER.md` in project checkout, active LFL-216 worktree, and this clean governance branch. The prior LFL-216 rows were preserved. |
| AC4 · isolated Git handoff | pass | The clean governance branch `codex/lfl217-owner-authorization` is based on verified `d1ebc936c748c6ae8f40a0b9db6734e20a4a1061`. Commit `e87a4c7ed38b969b95428d101a0dc28c0e83151b` stages only `AGENTS.md`, this criteria record and the LFL-217 ledger addition; it was pushed immediately. `git ls-remote` returned the same SHA for `refs/heads/codex/lfl217-owner-authorization`. |
| AC5 · no deployment and verification | pass | Documentation-only; no identifier inventory changes or deployment. Exact section comparison and `git diff --check` passed. |

## Commit and push

- Branch: `codex/lfl217-owner-authorization`
- Base: `d1ebc936c748c6ae8f40a0b9db6734e20a4a1061`
- Governance commit: `e87a4c7ed38b969b95428d101a0dc28c0e83151b`
- Remote branch: `origin/codex/lfl217-owner-authorization`
- Verification: remote ref and local `HEAD` both returned
  `e87a4c7ed38b969b95428d101a0dc28c0e83151b`.
- Deployment: none.
