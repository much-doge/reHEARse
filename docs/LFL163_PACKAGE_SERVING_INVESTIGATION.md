# LFL-163 — Test Center package serving and closure investigation

Date: 2026-11-26 (Asia/Jakarta)

Status: investigating. This is an evidence record, not a deployment receipt.

## Scope and authorization

The requested scope was the Test Center package-selection and package-closure
boundary in the reHEARse repository and the authorized legacy account flow in
the sibling ConTEFL repository. The supplied legacy credentials were used only
through the existing protected-UA login script. They are intentionally absent
from this record, Git, logs, and evidence manifests.

No answer was selected, no answer was submitted, no assignment was changed,
and no server-side resource or attempt was mutated during the login-only
observation. Starting the legacy timed attempt is a separate side effect and
remains pending explicit approval.

## Executive finding

reHEARse does not choose a package from the candidate account alone and does
not use one global “active offering” switch. The serving decision is the
intersection of an explicit package/resource code, a resource row and version,
an actor-owned assignment, its start/end/revocation window, role checks, and
the candidate's attempt state. Attempts pin the package/version and related
content/key/score/timing hashes so later catalogue or publication changes do
not rewrite historical evidence.

The apparent “closed package is still open” behavior is partly intentional:
hiding a resource blocks new starts and retakes, but an assigned candidate with
an existing non-archived attempt remains able to resume it and view its history.
That preserves interrupted attempts. A new candidate starting after the hide,
or a retake being allowed after the hide, would be a defect and needs a live
database/account reproduction.

The legacy login observation is conclusive only about the pre-start boundary:
`/p2b/protefl_g1/index_a.php` shows Listening Part A directions, one
`Begin Test` control, and `audio_nomor/Direction Part A.mp3`, but no package ID.
The current package cannot be named truthfully until the first post-start item
path is observed or an administrator-side assignment export is supplied.

## reHEARse package catalogue

The catalogue in `apps/protefl-center/src/application/diagnostic-package.ts`
is the code-level allow-list. A content directory or database row is not
routable unless it has a descriptor here.

| Package code (URL segment) | Content directory/version | Delivery | Counts |
| --- | --- | --- | --- |
| `toefl-exercise-package-2-reviewed` | `toefl-exercise-package-2-reviewed-v2` | full/listening/structure/reading | 50/40/50 |
| `toefl-exercise-package-2` | `toefl-exercise-package-2-v1` | full/listening/structure/reading | 50/40/50 |
| `toefl-exercise-package-1` | `toefl-exercise-package-1-v1` | full/listening/structure/reading | 50/40/50 |
| `ets-volume1-practice-test-a` | `ets-volume1-practice-test-a-v1` | full/listening/structure/reading | 50/40/50 |
| `ets-volume3-practice-test-a` | `ets-volume3-practice-test-a-v1` | full/listening/structure/reading | 50/40/50 |
| `ets-toefl-pbt-2005-05-listening` | `ets-toefl-pbt-2005-05-listening-v1` | listening only | 50/0/0 |

The candidate route is `/test-center/diagnostic/[packageCode]`. It still
requires a signed-in candidate and a matching active assignment; the URL alone
does not grant access.

## Identifiers and request chain

The relevant identifiers are:

- `packageCode`: stable catalogue/resource code used in the candidate URL and
  resource queries.
- `protefl_resource.id`: resource UUID; `code`, `version`, `kind`, `status`,
  title and publication metadata live here.
- `protefl_resource_assignment.id`: assignment UUID joining resource to the
  candidate actor; it carries start/end/revocation and delivery settings.
- `app_user.id` / actor ID: authenticated candidate, teacher, or admin.
- `protefl_resource_invite.id` and its SHA-256 `code_hash`: invitation source;
  claiming an invite creates an assignment pinned to the invite's settings.
- `protefl_diagnostic_attempt.id`: immutable attempt identity; attempt rows
  pin package/resource version and content/key/score/timing hashes.
- `status`, `starts_at`, `ends_at`, `revoked_at`, `archived_at`: the state and
  window fields that determine whether a resource or attempt is servable.

Candidate serving requests:

1. `GET /test-center/diagnostic/{packageCode}` resolves the catalogue
   descriptor, authenticates the candidate, and calls `diagnosticAssignment`
   with actor ID, assignment ID, and package code.
2. `GET /api/test-center/resources` lists the candidate's unrevoked,
   in-window assignments. Published resources are listed normally; a hidden
   resource is retained only when that candidate already has a non-archived
   attempt.
3. `POST /api/test-center/diagnostic/attempt/{packageCode}` accepts
   `{action:"start"|"retake", assignmentId}` or
   `{action:"retake_section", assignmentId, sourceAttemptId, section}`.
   The start/resume service checks actor, assignment, code, window and attempt
   state before creating or resuming an attempt.
4. Item, audio, answer, review, and result requests are attempt-bound; they do
   not perform a global package lookup by account.

Admin/teacher close request:

`POST /api/test-center/teaching` with same-origin JSON
`{action:"set_status", resourceId, status:"hidden"}` calls
`setResourceStatus`. The service allows only `published` or `hidden` for this
public toggle, writes the resource event, and does not revoke assignments or
invalidate attempts.

Invite claim request:

`POST /api/test-center/resources` with `{code}` normalizes and hashes the
invite code, checks invite publication/revocation/expiry and assignment
window, then inserts an assignment pinned to that resource and invite's
delivery settings. It is not an account-wide package switch.

## Closure semantics and likely failure boundary

The current implementation deliberately has two paths:

- `diagnosticAssignment` and `assignedResources` keep a hidden resource
  discoverable to an assigned candidate when a non-archived attempt exists.
- `startOrResumeDiagnostic` allows that candidate to resume the existing
  attempt, but rejects a new attempt or retake when the resource is not
  `published`.
- Section retake separately requires the parent resource to be published.

Therefore “the old package still opens” is expected if it means resuming an
interrupted attempt. “A new candidate can start it after the admin hid it” or
“a completed candidate can retake it after the hide” is not expected from this
code and should be reproduced against the live database with the exact
resource, assignment, actor, and attempt IDs. PCT128 SSH/database access was
unavailable during this pass, so no live status query is claimed.

## Legacy ConTEFL observation

Using the repository's protected User-Agent and `run-stage2-listening.sh` in
`discover` mode on 2026-11-26, the supplied account authenticated successfully:

- final path: `/p2b/protefl_g1/index_a.php`;
- login form absent; one visible control: `Begin Test`;
- one autoplay directions asset:
  `/p2b/protefl_g1/audio_nomor/Direction%20Part%20A.mp3`;
- no package code, numeric package ID, assignment ID, or account-to-package
  mapping was present in the pre-start page;
- no answer selection or submission occurred; the timed transition was not
  started.

Historical ConTEFL evidence shows that the package marker appears only after
an explicitly authorized Begin Test transition: `soal_0.php` then
`soal_a.php`, where the first question asset historically contained the
numeric package path (for example `1161/audio/1.mp3`). That historical pattern
is a method, not proof that the current account is package 1161 or any other
number. See the linked ConTEFL finding for the private evidence location and
the current/historical distinction.

## Verification gap and next safe step

The reHEARse static boundary is documented and testable. The remaining live
questions are: which legacy numeric package this account is assigned today,
whether the supposed closed reHEARse resource is hidden, and whether its
assignment/attempt window still permits a new start. The smallest authorized
legacy step is one Begin Test transition, read-only from the question-content
perspective but timer-advancing; it must be explicitly approved before use.

No code or deployment change is proposed until that evidence distinguishes an
intentional resume path from an actual new-start/retake closure defect.
