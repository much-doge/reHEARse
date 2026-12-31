# Project control

Status: active

This page routes work to its authority. It is intentionally smaller than the
system it borrows from.

| Subject | Authority |
|---|---|
| Every work item before implementation or delegation | [Written acceptance criteria](RECORDING_CONTRACT.md#acceptance-criteria) and the linked Work ID in CHANGE_LEDGER.md |
| Mandatory push and release alignment | D075, root AGENTS.md, docs/RECORDING_CONTRACT.md and docs/DEPLOYMENT.md |
| Agent onboarding, recorded baseline and continuation | `docs/CONTINUATION.md` |
| Shared Codex/ChatGPT workflow and installed skills | `/home/miko/Documents/playground/AGENTS.md`; `/home/miko/Documents/playground/docs/DEVELOPMENT_WORKFLOW.md`; `/home/miko/Documents/playground/docs/AI_HERO_SKILLS.md`; this repository's root `AGENTS.md` routes worktree sessions to them |
| New Test Center package intake and publication | `apps/protefl-center/docs/PACKAGE_UPLOAD_CONTRACT.md` (mandatory); `apps/protefl-center/docs/NEW_PACKAGE_CHECKLIST.md`; `apps/protefl-center/docs/FULL_TEST_BOOTSTRAP.md`; `apps/protefl-center/docs/PACKAGE_ACCEPTANCE.md` |
| Recording, handoff and state evidence | `docs/RECORDING_CONTRACT.md`; `docs/CHANGE_LEDGER.md`; relevant receipt |
| Deployment procedure and dated evidence | `docs/DEPLOYMENT.md`; latest relevant deployment receipt in `docs/CHANGE_LEDGER.md` |
| Product purpose and learning contract | `docs/PRODUCT_SPEC.md` |
| Architecture and boundaries | `docs/ARCHITECTURE.md` |
| Product and technical decisions | `docs/DECISIONS.md` |
| Canonical domain terms and all code identifiers | `GLOSSARY.md`; `docs/NAMING_DICTIONARY.md`; `docs/NAMING_INVENTORY.tsv`; linked domain-specific extensions |
| Delivery order and acceptance | `docs/DELIVERY_PLAN.md` |
| Reuse provenance | `docs/REUSE_REGISTER.md` |
| Listening-source provenance | `docs/SOURCE_REGISTER.md` |
| Design language (language exceptions: D029/D050/D051) | `docs/DESIGN_SYSTEM.md` |
| Work status and verification | `docs/CHANGE_LEDGER.md` |
| ProTEFL companion product boundary | `apps/protefl-center/README.md` |

## Precedence

Safety, privacy, source integrity, the no-score invariant, and access control
win conflicts. A newer decision wins only when it explicitly supersedes an
older one. Code demonstrates current behaviour but does not silently authorize
a changed product rule.

The shared workflow supplies the cross-project session path and skill
invocation. This repository's controls remain authoritative for its domain,
Work IDs, verification, commits, data, deployment, and release. Where the
shared and project instructions differ, follow the stricter applicable rule
and resolve real conflicts before the affected mutation.

## Completion language

- **Planned:** accepted in the repository plan.
- **Source-complete:** implemented and locally verified at a named commit.
- **Container-verified:** the production-shaped Compose path passed locally.
- **Deployed:** a named artifact is running in a named environment.
- **Classroom-verified:** the actual teacher/learner journey was observed.

These states are never interchangeable.
