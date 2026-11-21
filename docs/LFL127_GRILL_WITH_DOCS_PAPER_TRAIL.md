# LFL-127 — Grill-with-docs paper trail

Status: documentation complete; no application implementation.

## Why this changed

During the Ask Miko design grill, the interview accumulated accepted product
decisions without creating a repository artifact. The closing chat summary
therefore did not satisfy the user's expectation for `grill-with-docs`.

AI Hero describes the skill as an interview that records resolved vocabulary
and decisions as the session proceeds. Its companion `grilling` skill uses a
user-led decision frontier, while `domain-modeling` writes settled terms and
reserves ADRs for consequential trade-offs. The local adaptation already
required shaping a plan/spec but did not make writing that artifact a required
completion condition.

## Change

Updated `/home/miko/.agents/skills/grill-with-docs/SKILL.md` to require:

- reading and following the sibling `grilling` and `domain-modeling` skills;
- interviewing from the current decision frontier and waiting for answers to
  dependent questions, including incomplete numbered replies;
- writing glossary terms and qualifying decisions as they settle;
- creating or updating one repository-native plan/spec once the design has
  enough shape, preserving accepted, proposed, and open states;
- checking the actual artifact against the user's answers and linking it in the
  closing handoff; a chat-only summary is explicitly not completion; and
- waiting for shared-understanding confirmation before implementation.

The existing explicit-only invocation setting in `agents/openai.yaml` is
unchanged. A duplicate `disable-model-invocation` frontmatter key was removed
because the installed skill validator rejects it; explicit-only invocation
remains enforced by `agents/openai.yaml`.

## Verification

- Reviewed the AI Hero `grill-with-docs` and `grilling` source pages and their
  linked upstream skill files on 2026-11-22.
- `quick_validate.py /home/miko/.agents/skills/grill-with-docs`: passed after
  removing the unsupported duplicate frontmatter key. The initial validation
  correctly rejected that key.
- `git diff --check`: passed for this repository receipt and ledger entry.
- No application tests, builds, implementation, or production operation were
  run.

## Scope

This workflow update does not implement Ask Miko or settle its remaining
product decisions. The prior presentation edits and untracked PDF remain
untouched.
