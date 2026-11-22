# LFL-133 — Ask Miko pre-action vocabulary gate

Status: documentation and local workflow skill update complete; no application
implementation.

## Result

- Updated the repository `AGENTS.md` to require reading `GLOSSARY.md` and
  `docs/ASK_MIKO_NAMING_DICTIONARY.md` before any Ask Miko-specific research,
  planning, discussion, editing, implementation, or review, after mandatory
  project controls have been read.
- Applied the same explicit entry requirement to the local
  `playground-workflow`, `grill-with-docs`, `grilling`, `domain-modeling`,
  `to-spec`, `to-tickets`, `implement`, and `code-review` skills.
- Recorded the owner's two resolved homepage-teaser rules in D055, the LFL-128
  plan, naming dictionary, and AM-04: one-year retention begins when the first
  transcript record is created; provider failure does not consume an exchange
  and can be retried within that exchange.

## Verification

- `quick_validate.py` passed for all eight updated skill folders.
- `git diff --check` passed.
- No application tests, build, or runtime changes were made.
- Existing unrelated presentation edits and the untracked PDF were preserved.
