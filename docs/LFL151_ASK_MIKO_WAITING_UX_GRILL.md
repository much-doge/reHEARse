# LFL-151 — Ask Miko wait time and staged status copy

Status: approved for implementation; deployment is not authorized by this record.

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
- At the latest read-only PCT128 inspection, the healthy app container was
  running `rehearse-app:738765b` with `OPENAI_MODEL=gpt-5-nano` and
  `OPENAI_TIMEOUT_MS=30000`. The two-hour log scan exposed no
  `ask_miko_generation_failed` entries; that release predates the safe
  category logging, so the screenshot's specific provider failure remains
  unconfirmed.
- Cloudflare documents a default 125-second Proxy Read Timeout for published
  proxied applications. The specific account/zone setting for this hostname
  has not been inspected. See [Cloudflare Error 524](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-5xx-errors/error-524/)
  and [Cloudflare Tunnel origin parameters](https://developers.cloudflare.com/tunnel/reference/origin-parameters/).

## Owner direction

- Use a 90-second timeout for Ask Miko.
- Make the progress phrases feel like Miko, not administrative status notices.
  Use creative, warm copy and lively animation while staying honest about
  progress the application cannot observe.
- Make the conversation UI consistent across the homepage teaser, Test Center
  learner view, and Test Center teacher view.

## Settled design

- Set `ASK_MIKO_TIMEOUT_MS` to 90,000 by default, independently of other AI
  provider timeouts. Keep a configurable upper bound and document it. This
  gives slower reasoning responses more room while staying below Cloudflare's
  documented default 125-second edge read timeout; the live account/zone
  setting is not verified here.
- Use one reusable chat timeline, message-bubble treatment, and animated
  progress bubble across homepage, learner, and teacher views. Keep role labels,
  authorization, language, conversation content, and page-specific controls
  owned by their current surfaces.
- While Miko is responding, animate the dots and gently animate the status
  phrase as it changes. Use elapsed-time stages (start, about 10 seconds, 30
  seconds, and 60 seconds), not a pretend live report of provider internals.
  Copy can be playful and characterized, such as “Miko is turning the clues
  over…” / “Miko lagi membolak-balik petunjuknya…”, then “Miko is connecting
  the dots…” / “Miko lagi merangkai petunjuknya…”, and later a warm note that
  he is taking a little more time. Do not claim he opened a book or retrieved
  a source unless that actually happened.
- Use Indonesian progress copy on the homepage and English interface copy in
  Test Center, preserving the existing Indonesian instructional reply and
  English quoted source text there.
- For teacher replies, reuse the same visual pending bubble and animation with
  a truthful teacher-action phrase such as “Your note is joining the
  conversation…”. The teacher endpoint only saves the reply; it does not ask
  Miko to generate a response.
- Respect reduced-motion preferences, keep status accessible, show the
  learner/visitor message immediately, and end waiting feedback on success or
  failure. Keep the current inline retry and saved-message recovery behavior.

## Non-goals and invariants

- No change to D054's no-key rule, provider payload, saved conversation,
  retry behavior, model, reasoning effort, or data retention. The previously
  accepted removal of app-defined output ceilings remains in force.
- Do not change Cloudflare configuration or other provider timeouts.
- The owner later authorized implementation and deployment in the active
  feature thread. LFL-151's deployment evidence is in its receipt; this grill
  itself is not a standing authorization for future releases.

## Handoff

Record the decision in D064 and AM-07, then implement and review the shared
chat experience and 90-second timeout.
