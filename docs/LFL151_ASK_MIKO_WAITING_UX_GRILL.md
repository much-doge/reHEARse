# LFL-151 — Ask Miko wait time and staged status copy

Status: grilling; no implementation authorization yet.

## Observed

- LFL-150 leaves `OPENAI_TIMEOUT_MS` at a 30-second default, with a
  configuration maximum of 300 seconds. The deployed LFL-149 release also
  used a 30-second provider timeout.
- The Test Center now shows an animated typing bubble labeled “Miko is
  typing…” for the entire request. The homepage shows animated dots and
  “Miko sedang mengetik…”. Neither surface changes its status copy while the
  provider request is pending.
- D029/D054 keep Test Center controls in English and Ask Miko's instructional
  explanation in Bahasa Indonesia. The homepage's instructional interface is
  Indonesian and matches the visitor's language in the teaser.
- The provider receives the question and available source context in one
  non-streaming request. The app does not expose model-internal progress or a
  live source-retrieval step.
- Cloudflare documents a default 125-second Proxy Read Timeout for published
  proxied applications. The specific account/zone setting for this hostname
  has not been inspected. See [Cloudflare Error 524](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/)
  and [Cloudflare Tunnel origin parameters](https://developers.cloudflare.com/tunnel/reference/origin-parameters/).

## Owner direction

- The owner considers a 30-second provider timeout too short.
- The owner wants an animated wait state and short status phrases that can
  indicate Miko is thinking, preparing an answer, or reviewing the submitted
  question/source.

## Proposal for review

- Set the Ask Miko provider timeout to 90 seconds. This gives a slower
  reasoning response more room while leaving headroom below Cloudflare's
  documented default 125-second edge read timeout. Confirm the account's
  effective timeout before treating that margin as production-guaranteed.
- Keep the animated dots visible throughout generation, but advance the
  accessible status text at elapsed-time milestones rather than claiming
  access to hidden provider progress:
  - immediately: “Miko is thinking…” / “Miko sedang memahami pertanyaanmu…”;
  - around 8 seconds: “Miko is reviewing the question details…” /
    “Miko sedang meninjau detail pertanyaan…”;
  - around 20 seconds: “Miko is putting the explanation together…” /
    “Miko sedang menyusun penjelasan…”;
  - around 60 seconds: “Miko is taking a little longer…” /
    “Miko membutuhkan sedikit waktu lagi…”.
- Do not say Miko is consulting or reading a book unless the product actually
  supplies a book or retrieval tool for that request. “Reviewing the question
  and source you shared” is accurate for item-bound Test Center requests.
- Apply the phrase progression to both homepage and Test Center so waiting
  feels consistent; localize each surface under its existing language rules.

## Open decisions

1. Provider timeout target: 90 seconds (recommended), 60 seconds, or another
   value. A value near or above the default Cloudflare edge timeout risks the
   browser seeing a 524 before the app returns its own retry state.
2. Scope: both homepage and Test Center (recommended), or Test Center only.
3. Status behavior: use the proposed elapsed-time sequence and wording
   (recommended), or adjust the milestones/copy. The sequence is timed UX
   guidance, not a claim that the provider exposes those internal stages.

## Non-goals and invariants

- No change to D054's no-key rule, provider payload, saved conversation,
  retry behavior, output limits, model, reasoning effort, or data retention.
- No deployment, provider retry, Cloudflare configuration change, or runtime
  account-setting change is authorized by this grill.

## Handoff

After the owner settles the open decisions, update the Ask Miko decision log
and AM-07 ticket. Implementation remains a separate authorized step.
