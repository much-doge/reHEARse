# LFL-157 — Public Ask Miko session and exchange limit

Status: deployed to PCT128 on 2026-11-24; see the
[implementation and deployment receipt](./LFL157_ASK_MIKO_SESSION_RECEIPT.md).

## Agreed direction

- Raise the public homepage Ask Miko limit from three to ten successful
  prompt/reply exchanges.
- Start the 72-hour lifetime when the first prompt is saved. Refreshing the
  page does not extend the session.
- At expiry, the public visitor gets a new empty chat. The expired chat stays
  in the existing admin-only transcript archive for one year from its first
  saved prompt.
- A provider failure does not consume an exchange, and retry remains available
  during the active session.
- Apply the new policy only to public homepage Ask Miko. Do not change learner
  or teacher Test Center conversations.

## Confirmed failed-reply behavior

If the visitor prompt was saved but Miko did not produce a reply before the
session expires, that failed turn expires with the old session. It remains in
the archived transcript; it cannot be retried in the fresh public chat. The
owner confirmed this behavior on 2026-11-24.

## Implementation and release outline

1. Enforce ten exchanges and the fixed 72-hour lifetime at the persistence
   boundary, preserving existing rows, archive access, and retention deadlines.
2. Rotate an expired browser session to a fresh conversation without deleting
   or reusing the previous conversation. Make the expiry visible to an open
   page so it can load the new chat at the deadline.
3. Update public copy and versioned response contracts as needed. Keep provider
   requests `store: false`, omit browser/session identifiers from provider
   payloads, and keep logs free of conversation content.
4. Add focused tests for exchange count, failure/retry, refresh, exact expiry,
   archival retention, and concurrent expired-session requests.
5. Run `pnpm check`, production image build, and the relevant local persistence
   journey. Record exact outcomes and limits in an LFL-157 receipt.
6. Deploy the app-only PCT128 release with the additive migration after a
   validated backup. Check the production health and session boundary, and
   record the app image, migration, and unchanged adjacent services. Do not
   claim classroom verification without a classroom journey.

## Owner review

The owner confirmed this plan, including the failed-reply expiry behavior, on
2026-11-24.
