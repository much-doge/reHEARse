# LFL-128 — Ask Miko implementation tickets

Status: proposed implementation slices; no code changes authorized by this
ticket record alone. Owner review of the parent plan, vocabulary, identifier
dictionary, and ticket boundaries is the start gate.

Parent spec: [LFL-128 Ask Miko plan](./LFL128_ASK_MIKO_PLAN.md)

Canonical language and names: [root glossary](../GLOSSARY.md), [project naming
dictionary](./NAMING_DICTIONARY.md), [complete identifier inventory](./NAMING_INVENTORY.tsv),
and [Ask Miko naming extension](./ASK_MIKO_NAMING_DICTIONARY.md). Use these
records for terms and every identifier; do not duplicate their definitions in
the tickets.

This is the repository-local ticket record; no external issue tracker is
configured or changed.

## AM-01 — Add the course-profile Ask Miko tutor contract

**What this enables:** Both the public teaser and Test Center can call a
provider-neutral learner-facing tutor with the right course scope and context.

**Blocked by:** Owner review of the LFL-128 plan, glossary, naming dictionary,
and ticket boundaries.

**Out of scope:** Homepage UI, Test Center UI, conversation persistence, and
teacher reply controls.

**Acceptance evidence:**

- Add the `CourseProfileId`, `AskMikoContextKind`, provider request, and
  provider reply contracts using the names and version strings in the naming
  dictionary. Enable only `toefl_itp_level_1` initially.
- Add the narrow application tutor port and configured provider adapter; keep
  Ask Miko's learner policy separate from teacher-only Clippy.
- Provider requests use `store: false`, omit all account/session/attempt
  identifiers, and carry only the active context and ordered visible history.
- Validate bounded, non-empty `replyText` server-side before callers can
  display or persist it. A provider failure is retryable and does not mutate an
  assessment attempt.
- Verify visitor-language matching for the teaser, Indonesian instruction
  with verbatim English source text in Test Center review, and the no-direct-
  answer rule for Ask Miko output. Keep further-reading links empty until an
  approved resource is configured.

## AM-02 — Tutor a learner in completed Test Center question review

**What this enables:** A learner can open a saved Ask Miko conversation for an
incorrect or omitted question in their own completed assigned attempt.

**Blocked by:** AM-01 and owner review of the LFL-128 artifacts.

**Out of scope:** Public teaser, teacher replies, score changes, retakes,
package edits, and learner answer-key reveal.

**Acceptance evidence:**

- Add an append-only Test Center conversation and message persistence contract
  using `attemptId`, `section`, and `questionNumber`; preserve indefinite
  retention with the linked attempt.
- Server authorization resolves the current learner, assigned attempt,
  package version, question, response, source context, options, and key. The
  client cannot supply candidate/resource IDs or answer-key material.
- Ask Miko is available only after completion and only for incorrect or
  omitted questions. The learner review keeps the correct key hidden before,
  during, and after the conversation.
- Provider context contains the reviewed question, exact relevant transcript or
  passage, options, selected response (or omission), key, and ordered visible
  conversation history. It contains no account, candidate, assignment, attempt,
  resource, or conversation IDs and no audio bytes.
- Persist the learner message before provider work. Provider failure preserves
  it and offers retry; invalid or answer-revealing AI output is neither shown
  nor saved.
- Verify learner ownership denial, no score/result/attempt mutation, and
  independent Listening, Structure, and Reading examples.

## AM-03 — Let assigned teachers join the learner conversation

**What this enables:** The assigned teacher can read and append a labeled
learner-visible reply to the same question conversation; the learner can reply
and sees an in-app unread marker for a new teacher reply.

**Blocked by:** AM-02 and owner review of the LFL-128 artifacts.

**Out of scope:** Email/WhatsApp notifications, teacher edits/deletes, cohort
analytics, and provider-side transcript storage.

**Acceptance evidence:**

- Apply the existing assigned-cohort and attempt access checks at every
  teacher read/write boundary; deny unassigned teachers.
- Append teacher and learner messages without modifying earlier turns. A
  teacher may reveal an answer in their own reply.
- Show the teacher reply in the learner's conversation and the in-app unread
  marker when the learner returns to the attempt.
- Include labeled teacher guidance in subsequent Ask Miko context. Ask Miko
  must still never name the correct letter or exact keyed option, including
  when the teacher message has done so.
- Verify shared replies, read access, unread state, and append-only behavior
  across refresh and a later visit.

## AM-04 — Add the public teaser and admin transcript archive

**What this enables:** Homepage visitors can try Ask Miko for three exchanges
per browser session, and an authorized operator/admin can review the archived
transcripts until their one-year expiry.

**Blocked by:** AM-01 and owner review of the LFL-128 artifacts.

**Out of scope:** Accounts, enrollment, audio/image/file uploads, IELTS
profiles, external issue tracking, transcript export, and learner analytics.

**Acceptance evidence:**

- Add a text-only homepage teaser limited to TOEFL ITP Level 1. It accepts
  pasted questions/passages, matches the visitor's language, and gives clear
  clue-finding guidance without naming a multiple-choice option.
- Enforce the three-exchange browser-session limit server-side across refreshes;
  show the agreed `/register` and WhatsApp invitation at the cap, with clear
  copy that registration is not class enrollment and access codes are issued
  manually.
- Show the provider/storage notice and personal-information reminder before
  the first prompt. Keep each anonymous transcript separate from learner
  accounts and disable provider-side storage.
- Store the full visible transcript for one year starting when the first
  transcript record is created.
  Add an admin-only archive list and transcript detail view with the expiry
  date and no export controls. Deny learner and teacher access to this archive.
- A provider failure does not consume one of the three exchanges; allow retry
  within the same exchange. Bound request size and provider work, and verify
  the server limit, refresh behavior, expiry, retry path, admin access
  boundary, and provider `store: false` behavior.

## Proposed dependency order

```text
AM-01 ──> AM-02 ──> AM-03
   └──────────────> AM-04
```

AM-02 and AM-04 can proceed independently after AM-01. AM-03 depends on the
saved learner conversation from AM-02. Each ticket must use the naming
dictionary and add or amend its own Work ID and verification receipt when
implementation begins.

## Settled owner decisions

- The one-year public retention clock begins when the first transcript record
  is created, as represented by `retentionExpiresAt`.
- The owner-facing expiry field is a timestamp/date derived from
  `retentionExpiresAt`; it is informational and does not add export or deletion
  controls.
- A provider failure does not consume a teaser exchange. The visitor can retry
  within that same exchange.
