# ProTEFL Test Center instructions

These instructions supplement the repository-wide `AGENTS.md` for this
subproject.

Read this file, `README.md`, `docs/PRODUCT_CHARTER.md`, the active Work ID and
D-027 before editing. For new forms, also read
`docs/NEW_PACKAGE_CHECKLIST.md`, `docs/FULL_TEST_BOOTSTRAP.md` and
`docs/PACKAGE_ACCEPTANCE.md`; record the
source, verification, publication and continuation state in a package receipt.
Keep the root reHEARse application runnable and do not couple this application to reHEARse persistence.
Before any Test Center task-specific work, read the repository `GLOSSARY.md`,
`docs/NAMING_DICTIONARY.md`, and full `docs/NAMING_INVENTORY.tsv` after these
mandatory subproject controls. Review and discuss the current inventory with
the owner before other feature work proceeds. If any of the glossary,
dictionary, or inventory is absent or incomplete, inspect the codebase, grill
the owner, and enumerate all identifiers before continuing.

## Assessment boundary

- Label test, practice and learning activities honestly; do not mix their
  result semantics.
- Formal test scores may exist only inside the Test Center assessment domain.
- Version every test form, section, timing rule, answer key and scoring rule.
- Preserve every submitted attempt and result interpretation; corrections are
  additive and auditable.
- Never infer placement from incomplete or interrupted evidence without an
  explicit, documented rule and human-visible qualification.
- Keep answer keys, protected source content and candidate responses out of
  browser payloads until authorized for the current step.
- Candidate identity, responses and results are private. Logs contain safe
  identifiers and operational status, never item text, answers or credentials.
- Use synthetic fixtures until source authorization and publication gates are
  recorded.
- Treat Zoom as an external link first. Do not request broad calendar or Zoom
  account permissions without a demonstrated need.

## Delivery language

Keep source-complete, container-verified, deployed, proctor-verified and
course-verified states distinct. A locally completed synthetic test is not a
validated placement instrument.

## Listening playback and package acceptance

Every Listening package, correction and playback change must satisfy
`docs/PACKAGE_UPLOAD_CONTRACT.md` C-06 and the exhaustive matrix in
`docs/PACKAGE_ACCEPTANCE.md`. Derive all prompts and boundaries from the exact
package, including whether Part C begins at Q38 or Q39. Never display or play
a prompt outside the selected set. In autoplay play shared Part B/C context once per group;
click mode remains stopped until an explicit replay action. Show dedicated
section/part directions, samples, transitions and closing states with no active
question or countdown. Spoken cues must be exact and human-verified, never
estimated. Persist one authoritative timeline and restore it exactly after
recovery. Exhaustive within-group subset automation is necessary but never sufficient:
human all-boundary listening and authenticated UX review are required, and the
author/implementer/automation cannot accept their own work. A missing human or
independent reviewer leaves acceptance pending.
For LFL-199 only, see the [dated D074 owner exception](../../docs/DECISIONS.md)
for the six legacy recordings. The owner retains final personal review.
