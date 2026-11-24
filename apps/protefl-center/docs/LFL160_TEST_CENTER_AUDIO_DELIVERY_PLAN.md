# LFL-160 — Test Center diagnostic audio storage and delivery

Status: decision in progress. This is a design review, not implementation or
deployment authorization.

## Goal

Determine how Test Center diagnostic audio can live outside the application
image while retaining the intended assignment and attempt access controls.
Decide whether that authorization must be rechecked for every media range
request or may authorize a short-lived private object-storage URL that sends
audio directly to the learner.

## Observed facts

- The learning activity system has a Backblaze B2 media store. D012 prefers a
  private bucket and short-lived signed URLs after server authorization. D014
  separately permits approved public media in `najala-dumpster/rehearse/media`;
  that public path must not be confused with protected Test Center delivery.
- Test Center is a separate assessment boundary (D027). D034 requires active
  sign-in, server-side role/ownership checks and private no-store responses.
  D035 requires assigned, attempt-checked delivery of diagnostic questions and
  media, but it does not choose local files versus object storage.
- The older LFL-028 supervised listening pilot already stores audio in B2 and
  uses the authenticated `/api/test-center/media/{itemId}` route. The route
  reads the object from B2 and streams its byte range through the app. This
  keeps audio files out of PCT128's package directory; it does not offload the
  response bytes from PCT128. Its receipt calls the media route public; neither
  its bucket visibility nor suitability for protected full-form audio was
  verified here, so this is proof of a B2 integration pattern, not proof that
  those objects are private.
- TOEFL Exercise Package 1 v1 contains a 30.9 MB `source/listening.mp3` and a
  manifest path/hash. Its package descriptor identifies a local package path.
  `diagnosticAudio()` reads that file with `readFile`; the authenticated
  `/api/test-center/diagnostic/run/{attemptId}/audio` route applies private
  no-store and byte-range responses after checking the session, active
  assignment, owning attempt and Listening-start state. It resolves audio by
  the attempt's package code; it does not issue object-storage URLs. Each
  request currently reads the complete audio file before slicing a range.
- LFL-124's deployment receipt confirms the package files were present in the
  application runner and explicitly says that release did not add CDN/offload.
- `S3CompatibleMediaStore` already supports streaming a ranged B2 object and
  creating private signed download URLs. Its configured default signed-link
  lifetime is 600 seconds (maximum 3600 seconds). The current diagnostic route
  does not call either operation.

## Why this happened

There is no recorded decision rejecting external storage. The package data
model and implementation made bundling the default: a descriptor points to a
file under the package directory, and the diagnostic adapter reads that local
file. LFL-124 then verified that the files were in the runner and recorded the
absence of CDN/offload.

The package guide reinforced that default. `NEW_PACKAGE_CHECKLIST.md` names
“diagnostic bundled audio” as the playback/range acceptance path and says to
verify direct delivery if a new object-storage adapter is introduced. An
object-storage adapter and an earlier Test Center B2 route already existed,
but neither was connected to the full diagnostic package descriptor. The
guide and the implementation therefore drifted from the broader D012 option.

The access-control rule was implemented as a same-origin media endpoint, but
the storage location was never made an explicit package decision. “Protected
route” became “file bundled in the app” by default, even though those are
separate choices.

## Delivery choices

### A. Authorize, then redirect to a short-lived private B2 URL

Keep the existing same-origin diagnostic audio endpoint as the access gate. It
checks the signed-in learner, active assignment, owning attempt, and Listening
state, resolves the attempt's pinned package/version and verified audio object,
then returns a short-lived signed URL. The object must be in a private B2
bucket; a URL in a publicly readable bucket is not made private by signing it.
The learner's browser fetches audio from B2, so the bytes do not pass through
PCT128. This best serves the network-offload goal and follows D012.

Trade-off: after the signed URL is issued, it is a bearer link until it
expires. Later range requests use that link without re-running the learner's
session or attempt checks. The full listening asset lasts about 32 minutes, so
a 10-minute URL could fail if the browser requests later ranges after expiry.
Actual browser fetch behavior must be verified. Expiry, range seeking,
pause/resume, revocation delay, and link refresh must be designed and verified;
the configured maximum is currently one hour.

### B. Authorize and proxy ranged bytes from private B2

Keep the same endpoint and fetch each requested byte range from a private B2
object through `S3CompatibleMediaStore.readObject()`. The endpoint can retain
the current session/attempt checks, `200`/`206`/`416` behavior and no-store
headers for every request. The browser never receives a B2 object URL. This
uses the proven route shape from the earlier Test Center listening pilot and
avoids loading the complete MP3 into app memory.

Trade-off: the audio lives outside the image, but all bytes still travel from
B2 through PCT128 to the learner. This does not relieve PCT128's public egress
or make playback independent of its network path.

### Not recommended: direct public Dumpster URL

A public object URL bypasses the app's authorization route for anyone who has
the URL. A route that checks access before displaying that same public URL does
not make the object private. Protected diagnostic audio needs a private B2
bucket (whether a dedicated bucket or another verified private bucket) or
another delivery layer that enforces authorization. The live bucket
visibility/configuration was not inspected during this review.

## Current recommendation

If the goal is only to remove audio from the app image and preserve per-request
authorization, choose B: private B2 plus the authenticated streaming proxy.
If the goal includes reducing PCT128 bandwidth use, choose A: private B2 plus
authorization before a short-lived signed redirect, with explicit expiry and
resume behavior. The implementation should not proceed until this distinction
is settled.

## Candidate acceptance evidence

- Audio object is private and pinned to package code/version and SHA-256; an
  unsigned object request is denied.
- The same session, assignment, attempt, package-version, Listening-section,
  and playback-start checks apply before access is granted.
- Wrong learner, expired/revoked assignment, wrong attempt, and pre-start
  access remain denied.
- Full playback, seeks, range responses, pause/resume, expiry and recovery work
  in the chosen delivery model.
- Image asset tracing and package verification agree with the selected
  storage model; rollback can restore the prior image-delivered audio.
- Live B2 privacy and PCT128 delivery behavior are verified separately. No
  production bucket setting or object has been inspected or changed yet.

## Retro proposals — not yet policy changes

1. **Highest priority:** update the package checklist to require an explicit
   per-package storage and delivery choice: bundled or remote; private or
   public; proxied or signed direct delivery; plus image-size, range, expiry,
   and access-control evidence. The current checklist's bundled-audio default
   obscures choices that D012 already supports.
2. **Next:** clarify the continuation guide's current bundled-diagnostic note
   with the LFL-028 B2 proxy precedent, and distinguish storage offload from
   network-egress offload. This should prevent “hosted in B2” from being read
   as “audio bypasses PCT128.”
3. **Then:** add package-level acceptance checks for unsigned object denial,
   authorized range playback, expiry/refresh, and the actual browser media URL.
   Existing public activity-media checks do not prove Test Center protection.

No shared `AGENTS.md`, project policy, or automation was changed. These are
retro proposals only; they need owner review before becoming durable policy.

## Open owner decision

For the first externalized diagnostic audio, choose A (authenticated route
issues a short-lived private B2 URL and audio bypasses PCT128) or B
(authenticated route proxies private B2 ranges and rechecks access on each
request). Package rollout scope can be settled after this delivery model.

## Not done

No package content, descriptor, object storage, bucket policy, route, production
configuration, or deployment was changed. No live B2 or PCT128 checks were run.
