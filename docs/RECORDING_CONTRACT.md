# Recording contract

Status: **mandatory** for every repository change.
Owner-approved: 2026-12-13.
Work ID: LFL-186.

Every development, including documentation-only, configuration, wording, test
and follow-up changes, must leave an appropriate durable record. Chat messages
and commit messages alone are not records. If a change cannot be recorded, stop
and report the exact blocker; do not present the working tree as complete.

## 1. Before editing

1. Claim the next unused Work ID in `docs/CHANGE_LEDGER.md`.
2. Add a ledger row with status `in_progress`, title and intended outcome.
3. Read the controls and the relevant receipt for the area.
4. Record any durable decision before implementation when the choice changes
   behavior, data, security, publication or acceptance.

### Acceptance criteria

Every Work ID requires readable, written acceptance criteria before any
implementation or delegation. This includes documentation, tests, operations,
release receipts, one-word edits and follow-ups. Claiming the ID and writing
its criteria are the opening planning step. For coordinated work the
coordinator writes and publishes them before assigning tasks. For solo work
the implementer does so first. A reviewer cannot supply missing criteria
retroactively to justify finished work.

Use the ledger row for tiny tasks or link a tracked Markdown checklist from it.
Publish a shared revision accessible to all participants. Keep private data
out of the record. Chat, tickets and private paths alone are insufficient.
Every brief and handoff must identify the Work ID, path and revision.
Everyone including implementers, reviewers, testers and release operators must
read, acknowledge and follow that revision before their part. Record the
acknowledgement in the work record or linked handoff. Solo authors record
their own review. When scope changes, pause affected work, update the criteria,
record the reason, notify participants and require a reread before resuming.
Do not silently lower criteria to match implementation.

Copy this minimum format, adapting detail to risk.

- Work ID, scope and owner. Link the shared revision and name the verifier.
- AC1. Given the relevant starting state, describe one observable outcome.
  Name the check, expected result and relevant failure or regression case.
  Repeat for each outcome, including access and recovery where relevant.
- Evidence per ID. Record pass, fail or open, who verified it, and the actual
  result or accessible evidence. Record remaining gaps and the next owner.

For a typo, one line can specify the exact replacement, location and a diff
check that surrounding text stayed unchanged. For a coordinated feature,
assign each criterion to a verifier and reference it in the review.
Missing, unreadable or unmet criteria block the corresponding acceptance,
merge, release and completion. Post-release checks remain open until observed.
Keep implementation, deployment and classroom evidence separate.

## 2. Route each fact to its record

| Fact or change | Required record |
|---|---|
| Work status, scope, checks, gaps, commit/image | `docs/CHANGE_LEDGER.md` row |
| Package content, source, hashes, audio object, human gates | package receipt under `docs/LFL<ID>_*.md` |
| Deployment, migration, image, rollback | deployment/package receipt + ledger |
| Durable product, security, architecture or data decision | `docs/DECISIONS.md` ADR |
| Domain term, preferred name or legacy mapping | `GLOSSARY.md` and/or `docs/NAMING_DICTIONARY.md` |
| Code identifier change | regenerate `docs/NAMING_INVENTORY.tsv` |
| Current release, registered package list or baseline | `docs/CONTINUATION.md` |
| Source authorization or provenance | package receipt + `docs/SOURCE_REGISTER.md` where applicable |
| Reusable procedure or pitfall | the matching skill/reference, with the repo contract as authority |
| Verification evidence | receipt/ledger, naming the exact command and result |

Do not put a durable decision only in a commit body, a chat message or a code
comment. Do not put private source bytes, keys, credentials, learner data or raw
authenticated captures in any shared record.

## 3. After implementation

1. Run the checks required by the contract and record exact commands/results,
   including failures and checks not run.
2. Update the ledger row from `in_progress` to the strongest truthful state
   (`source_complete`, `container-verified`, `deployed`, etc.).
3. Add or update the receipt with source, hashes, files, gates and rollback.
4. If the baseline changed, update `CONTINUATION.md` and the package registry
   table in `PACKAGE_UPLOAD_CONTRACT.md`.
5. Stage only owned paths; commit with `type(scope): outcome` and a body naming
   the Work ID, invariant/security effects, rollback and tests actually run.
6. Immediately push and verify each commit (D075). Leave unrelated dirty
   work untouched and report it.

### Mandatory GitHub check

Before work confirm the fetch and push targets are much-doge/reHEARse.
Fetch origin and inspect divergence from the matching branch and main.
Use a named branch. Review outgoing paths for secrets, private evidence,
unrelated commits and generated artifacts before committing. After every
commit run the following from that checkout and require success.

```sh
(
  set -eu
  branch=$(git symbolic-ref --quiet --short HEAD)
  ref="refs/heads/$branch"
  sha=$(git rev-parse HEAD)
  git push origin "$sha:$ref"
  remote=$(git ls-remote --exit-code origin "$ref")
  test "${remote%%[[:space:]]*}" = "$sha"
  printf 'Verified %s %s\n' "$ref" "$sha"
)
```

Report the verified branch and SHA in handoff. Avoid a recursive receipt
commit for its own SHA. On failure check the remote again, fetch and
inspect divergence. Resolve safely within authorization and retry. If
blocked, report the unverified commit immediately. Never bypass protection,
overwrite remote work or substitute a local tracking ref as proof.

## 4. State language

Use the states in `docs/PROJECT_CONTROL.md` exactly. A local test is not a
container verification; a deployed image is not a classroom verification; a
generated inventory is not owner approval; a structural verifier pass is not
semantic key acceptance.

## 5. Package work

Package work must also follow
`apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md`, including its external
audio-object rule, playback/retake rule, stop conditions and receipt
requirements. This recording contract does not replace those gates.
