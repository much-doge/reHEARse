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
