# LFL-124 — TOEFL Exercise Package 1

Status: in progress; private extraction checkpoint only. Not registered,
published, deployed or accepted. Owner requested full 1161 delivery on
2026-11-20; use the candidate-facing title TOEFL Exercise Package 1.

## Durable inputs

- ConTEFL `private-evidence/2026-11-20-1161-full-takeout/`: all 40 Structure
  and 50 Reading captured pages, 25 Grammar B PNGs and five passage PNGs.
  ConTEFL cabinet r007/commit `645e4bb` records source hashes and retrieval.
- ConTEFL `artifacts/ConTEFL-listening-1161/`: native combined audio, assembly
  order manifest and local-STT JSON/SRT/VTT; cabinet r006 records hashes.
- Part B groups 31–34 / 35–37; C groups 38–41 / 42–45 / 46–50.
- New private reHEARse staging: `apps/protefl-center/private/contefl-1161-v1/`.
  No credentials or participant identifiers copied into extracted item JSON.

## Reusable extraction command (repository root)

```sh
python3 apps/protefl-center/scripts/extract-contefl-capture.py \
  --capture /absolute/path/to/ConTEFL/private-evidence/full-takeout \
  --output apps/protefl-center/private/contefl-1161-v1/text-extraction-r001.json
```

Requires Python 3 and BeautifulSoup (available in this workstation's system
Python). Input manifest uses r007 section/question/html/sha256/assets records.
The helper checks capture digests, bounded source paths, question table,
numbered prompts, original A–D order and complete 15/50 text counts. It excludes
identity/session fields by extracting only question rows. Output is private
staging, explicitly unreviewed; refuses overwrite and public output paths.
Structure B is flagged for exact image/text/underline transcription, never
silently substituted with blank or generated items. It cannot publish data.

## Actual work and verification

- Extracted all 15 Structure A prompts/options and 50 Reading prompts/options
  into mode-restricted `text-extraction-r001.json`. Exactly 25 unresolved image
  transcription entries remain. All Structure A sources contain a blank.
- Initial helper assumed font tags; Structure A uses plain table rows, so the
  initial extraction failed closed. Changed prompt extraction to question rows;
  actual 90-page takeout run then passed (15/50, 25 explicit image gaps).
- Inspected all 25 Grammar B source images as five contact sheets. Exact
  underlines and deliberate errors differ from what automatic grammar repair
  would produce. Text/token reconstruction remains pending, not accepted.
- Located a public Listening reference matching early audio anchors at
  https://www.scribd.com/document/497910396/Master-CU-Tep-I-Completed . The
  direct HTML request returned a shell without the transcript (anchor absent).
  Retained that negative result privately; do not treat it as usable source.
- Current Structure/Reading reference is the Practice Test G sequence, recorded
  by ConTEFL r003/r007. Secondary key tables need question/option comparison.
- No Listening choice capture/key acceptance, full transcript reconciliation,
  all-boundary listening review, passage line reconstruction, new-form scoring,
  database/browser acceptance or production operation has been performed here.

## Next implementation gates

1. Capture the 50 actual Listening choices through the authorized, bounded
   ConTEFL sequence, preserving session state and never submitting answers.
2. Retrieve matching transcript/key references; compare all options and audible
   cues. Preserve low-confidence STT disagreements, do not invent keys.
3. Reconstruct all 25 Grammar B sentences with exact token underline spans;
   transcribe all five passage images line for line and check line references.
4. Generate final runtime metadata/transcript/timing/manifest from reviewed
   private inputs, register a distinct version/code and additive resource seed.
5. Run package verification, pnpm check, real synthetic database/browser
   progression, full/section-only completion, repeat retakes and per-section
   reset matrix; all-item boundary audio acceptance is still required.
6. Deploy/publish only after these gates; verify exact runtime assets, protected
   audio/ranges and teacher/candidate delivery. Preserve current production
   assignments, attempts and shared PCT128 services.

Rollback of this extraction checkpoint is removal/revert of its helper/docs;
no database migration, source replacement or app change exists to roll back.
Unrelated dirty presentation/PDF outputs remain outside this work.
