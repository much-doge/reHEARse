# LFL-134 — Project-wide naming inventory

Status: dictionary and inventory drafted; owner review required before other
feature work.

## Result

- Added `docs/NAMING_DICTIONARY.md` as the project-wide naming entrypoint. It
  records repository conventions and observed names across Listening,
  Workshop, Ladder, Game, Media, Identity, Vocabulary, and the separately
  bounded ProTEFL Test Center.
- Added `scripts/generate-naming-inventory.mjs` and generated
  `docs/NAMING_INVENTORY.tsv`. It records 29,107 identifier entries from
  TypeScript/JavaScript declarations (including locals and parameters), Python
  declarations, static object and JSX fields, HTML class/id attributes, JSON
  keys, SQL table/column/index names, shell variables, CSS/SCSS selectors and
  custom properties, YAML keys, and environment variables.
- Kept `docs/ASK_MIKO_NAMING_DICTIONARY.md` as a domain-specific extension.
- Updated local and shared agent instructions and eleven workflow skills to
  read the glossary, naming dictionary, and full identifier inventory before
  task-specific action. New
  projects must grill the owner and create both records; established projects
  must review and confirm their complete inventory with the owner before
  unrelated feature work.
- The inventory excludes generated output, dependencies, private directories,
  and `.secrets`. It lists declaration sites and static structured fields, not
  each repeated identifier reference.

## Owner review gate

This is a source-derived draft. The owner selected a complete identifier
inventory and requested review/confirmation before moving to unrelated feature
work. Review the dictionary and TSV for scope, omissions, misleading names,
and collisions. No application feature implementation is authorized by this
receipt.

## Verification

- `node scripts/generate-naming-inventory.mjs` generated 29,107 entries.
- The generated inventory contains no `.secrets/` paths.
- All eleven updated workflow skill folders passed `quick_validate.py`.
- `git diff --check` passed.
- No application tests, build, or runtime changes were made.
