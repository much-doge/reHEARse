# LFL-152 — Complete Test Center score-conversion coverage

Status: accepted for source implementation on 2026-11-23

## Goal

Every completed Test Center attempt shows the converted section range that can
be responsibly derived for its raw score. A complete three-section attempt also
shows a converted total range. Missing source-table cells no longer collapse the
whole result to “unavailable” when the standard TOEFL ITP Practice Test A
crosswalk can supply an explicitly labelled estimate.

## Current evidence

- Volume 1 Practice Test A has complete source-backed Listening 0–50,
  Structure 0–40, and Reading 0–50 coverage.
- Volume 3 Practice Test A has source-backed rows but leaves Structure 39–40
  without a value.
- Exercise Package 1 and May 2005 Listening deliberately contain empty source
  conversion tables.
- Package tests currently inspect only score-range endpoints. Empty and
  partially covered tables can therefore pass package registration.
- Completed results store immutable raw counts and any conversion available at
  submission time.

## Behavior

1. A source-backed conversion is always preferred and labelled `Source table`.
2. When a supported raw score has no source-backed conversion and the package
   descriptor opts into the standard fallback, use the Volume 1 Practice Test A
   crosswalk and label it `Estimated · Volume 1 Practice Test A crosswalk`.
3. A full 50/40/50 result may calculate a total range after all three section
   ranges are available. If any section is estimated, the total is estimated.
4. A single-section package shows its converted section range but does not
   invent a three-section total.
5. Historical `protefl_diagnostic_result.result_data` remains unchanged.
   Candidate reads project only missing conversions from the immutable raw
   counts. New result records include the conversion basis alongside the range.
6. The estimate is a practice interpretation, not an official TOEFL score or
   placement judgment.

## Package contract and future uploads

Every registered descriptor declares a `scoreConversionFallback`: either
`null` or the canonical Volume 1 Practice Test A crosswalk. Package acceptance
must exercise every integer raw score from zero through the section maximum.
Registration fails its test when any supported raw score has neither a source
conversion nor an approved fallback.

The fallback does not repair missing questions, keys, section counts, or
nonstandard scoring systems. A future package with incompatible section maxima
must provide its own complete source-backed conversion or add a separately
reviewed scoring policy.

## Non-goals

- Rewriting package manifests, pinned attempt hashes, answer keys, or source
  files.
- Mutating historical attempt/result rows.
- Claiming official ETS certification, placement, deployment, or classroom
  acceptance.

## Acceptance

- Exercise Package 1 raw scores 24/19/23 display estimated section ranges and
  an estimated total instead of “unavailable”.
- May 2005 Listening displays an estimated Listening range and no total.
- Existing Volume 1 source conversions remain source-labelled.
- Volume 3 uses source values where present and an estimate for Structure
  39–40.
- Tests cover every possible raw score for every supported section of every
  registered package.
- Candidate copy names the conversion basis and never presents an estimate as
  source-backed.
- `pnpm check`, focused scoring/package/adapter tests, naming-inventory
  regeneration, and `git diff --check` pass before source-complete handoff.

## Rollback

Revert the LFL-152 source commit. No database or package-content rollback is
required because the work adds no migration and does not change stored result
rows or package hashes.
