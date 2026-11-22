# LFL-134 — Project-wide naming inventory

Status: owner confirmed the dictionary and inventory on 2026-11-22. The
baseline is canonical for future work; this confirmation does not authorize
broad renames.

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

## Owner review record

The owner reviewed and confirmed the project-wide dictionary and complete
identifier inventory on 2026-11-22 (“all good”). The inventory records
declaration sites and structured fields, not repeated textual references.
Future code changes must update it, and agents must read it before action.
No application feature implementation is authorized by this receipt.

## Verification

- `node scripts/generate-naming-inventory.mjs` generated 29,107 entries.
- The generated inventory contains no `.secrets/` paths.
- Ten adapted workflow skill folders passed `quick_validate.py`. The PR skill
  contains the host-specific `disable-model-invocation` frontmatter field,
  which that generic validator does not allow; its frontmatter was left intact.
- `git diff --check` passed.
- No application tests, build, or runtime changes were made.
