# Teaching workspace revision

LFL-175 · Owner interview open · 2026-12-02

## Owner requirements

Revise the existing Test Center teacher workspace. Preserve assessment management and existing capabilities. Teachers need to examine individual performance and adapt support, and examine correct and incorrect responses across an assignment group or class to prepare discussion. Teaching design needs language-learning and pedagogical evidence. Retain the reHEARse visual identity.

## Owner interview · 2026-12-03

- Offer individual practice and cohort training assignments for the same package. Keep cohort/class/period information structured and separate from the assignment name. Let the teacher select names from historical records. Keep the optional individual recipient separate from the name so spelling variations do not split a group.
- Provide an access-code dashboard. Show what the teacher assigned, intended recipients when known, who actually claimed each code, expiration, and usage counts. Support monitoring after the invitation is shared. Clarify whether “used” means claimed, started, or completed.
- Reduce repeated typing after code creation. Prepare a copy-ready WhatsApp message containing package, code and instructions, with a WhatsApp Web link compatible with the owner's ULB Senyum workflow. The owner describes sending without a page reload. Integration behavior and delivery evidence need verification.
- Provide participant self-service biodata settings and authorized staff editing, including WhatsApp number. Support preparing an invitation for someone without an account using name and NIM. Role permissions, required fields and how the intended recipient is matched at claim time are open.
- Class discussion covers the training cohort comprehensively, including strengths and errors. Individual analysis remains available. The owner has not chosen a preferred subset to the exclusion of the others.

These are owner-stated product requirements. Database keys, shared versus individual code issuance within a cohort, WhatsApp send tracking and the final role model are unresolved.

## Current evidence

The glossary defines an assignment as an individual access grant. The teacher roster groups participants by assignment title within a resource. LFL-172 documents why a per-person title fragmented one pretest. The owner describes a cohort as participants in a training program who meet for class sessions. The exact relationship between program, period, cohort and class remains open.

The main checkout is at 3a064a0. The LFL-174 receipt at e099028 on wt/t_8ce9429b records a subsequent hosted release with compact initial results and detail on demand. Include that behavior in the parity baseline. Authenticated browser performance remains unverified in that receipt.

## Decision and design record

Earlier mockups are exploratory. Navigation, entry screen, new persistent entities, skill attribution and workflows remain open. No new ADR has been accepted. Preserve D027, D072, role boundaries and immutable attempts throughout discovery.

First resolve the teacher's real workflow and the relationship between classes and assignments. Then specify assessment operations, evidence for individual and group decisions, classroom presentation, permissions, failure paths, visual design and acceptance journeys. Link consequential owner decisions from the existing decision cabinet. Review the resulting product spec, design and delivery plan with the owner before implementation.

## Verification

Documentation only. Compared glossary terms, the LFL-172 ledger entry and the LFL-174 worktree receipt. No application or deployment changes.

## Narrow first slice · 2026-12-06

The owner postponed the broader workspace design. Keep an assignment form at the top of the teacher workspace, available after issuance and independent of expanding a package. Select the package in the form and preserve the existing scope, playback, question-text and access-code options. Show the generated code immediately. Capture cohort, assignment name, individual or class, and optional suffix/information as separate fields. Offer historical suggestions and preserve original labels when a split is ambiguous.

Provide a staff-scoped register of every generated invite, including zero-claim invites. Show package, assignment, issue and expiry times, code availability, distinct claiming accounts and their names. Show claim activity separately from whether the code can still accept claims. A classroom code can have prior claims and remain open. A private code can be claimed once. Preserve revoked status. Returning to the workspace must restore the register.

Historical evidence: the local hosted pre-061 backup from December 1 contains 132 invite rows, including 19 without an assignment title and 106 distinct case-folded title values including the missing-value marker. Examples from LFL-172 combine a dated pretest label with either a person or a class. This snapshot predates the title correction. Use current staff-scoped history for the actual suggestions. Keep names and codes out of shared planning records.

D031 and the existing issuance path store only a hash. Existing records support historical claim/expiry review. Re-displaying the original secret for future invites requires an explicit retention decision. Proposed default: permit authorized re-display while the code is usable and retain the audit row after it closes. Owner decision pending.

The owner accepted active-only code re-display and authorized implementation and deployment to PCT128 on December 6. See LFL-176 and the D031 addendum. The cohort and assignment name form the learner-facing assignment title. Individual/class and additional information remain separate invite metadata so changing either does not fragment cohort filters.


## Assignment and code history acceptance · 2026-12-07

Owner review of the deployed screen identified weak hierarchy in the assignment
form, cramped text in code history, inconsistent native Copy and Refresh
controls, and a clipped history list. The owner named Word Studio as the
reference for a polished, uniform UI.

- Make package, recipient context, and assignment name easy to scan. Identify
  required and optional fields, explain historical suggestions, place advanced
  test options together, and show the issued code beside the form.
- Make code history readable and navigable with representative production-sized
  data. Give users a clear way to reach older rows and expand claimant names.
  Show code availability, claim count and expiry clearly. Explain why a legacy
  code cannot be copied. Use the same typography, control styling, spacing,
  states and focus treatment across the form, history and package catalog.
- Trace the full journey through the teacher page, code issuance, history
  retrieval, learner redemption, and assignment access and delivery. Exercise
  private and classroom codes, claimed and expired states, legacy rows,
  role and ownership checks, reload, copy feedback, and retry after a failed
  request. Verify that the resulting assignment appears with the intended
  scope and Listening settings.
- Review the signed-in browser journey on desktop and a narrow viewport.
  Include keyboard access and representative long names and histories.
  Keep the UX acceptance open until those checks have evidence.

## Per-question Ask Miko forum · LFL-184

The teacher can discover assigned learner conversations from below the Test Center package catalog, sort by newest or oldest activity, open a thread and post a learner-visible reply. The thread identifies the learner, attempt, pinned package version, section and question number. Exact attempt and thread IDs are available on demand.

The list endpoint must apply the same assigning-staff boundary as the conversation read and reply routes. Include only completed, unarchived attempts with a valid assignment and an actual learner message. Keep the homepage teaser outside this view. Load the list on demand with bounded pages and no transcript bodies. Opening a thread fetches its saved conversation, and replying uses the existing authorization and idempotency checks. Verify signed-out and learner denial, loading and retry states, sorting, opening a question and replying on desktop and mobile.
