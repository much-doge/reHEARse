# LFL-130 — Ask Miko vocabulary and naming baseline

Status: documentation complete; no application implementation.

## Result

- Expanded the root glossary with Ask Miko, course, conversation, and Test
  Center assessment terms. It remains definitional and contains no code fields.
- Added `docs/ASK_MIKO_NAMING_DICTIONARY.md` for stable TypeScript, API,
  provider, and persistence identifiers. It maps ambiguous teacher-only
  Clippy fields without renaming Clippy or unrelated Test Center code.
- Linked the naming dictionary from the Ask Miko plan and root agent
  instructions.
- Updated the local `playground-workflow`, `grill-with-docs`, `grilling`,
  `domain-modeling`, `to-spec`, `to-tickets`, `implement`, and `code-review`
  skills to consult and maintain canonical terms and cross-boundary names.
  The four explicit-only skills retain that policy in `agents/openai.yaml`;
  redundant unsupported frontmatter keys were removed after validation found
  them.

## Source review

The existing teacher-only Clippy path uses `question` for a number, `response`
for a selected letter, `selectedResponse` for option text, `prompt` for
question wording, and `hint` for teacher-facing output. The naming dictionary
records those as legacy mappings and defines clearer Ask Miko names. No source
code was renamed.

The vocabulary/naming method follows AI Hero's distinctions: domain meanings
stay in the glossary, the spec carries accepted contract mappings, and
tickets use those mappings rather than inventing synonyms. The upstream pages
reviewed were [domain-modeling](https://www.aihero.dev/skills-domain-modeling),
[to-spec](https://www.aihero.dev/skills-to-spec), and
[to-tickets](https://www.aihero.dev/skills-to-tickets).

## Verification

- `quick_validate.py` passed for all eight updated skill folders.
- `git diff --check` passed.
- No application tests, build, or runtime changes were made.
- Existing dirty presentation outputs and the untracked PDF were preserved.
