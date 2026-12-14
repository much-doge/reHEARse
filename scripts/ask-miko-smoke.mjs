// Synthetic public production check. No project key or learner session in builds.
const origin = "https://rehearse.najala.org";
try {
  const response = await fetch(`${origin}/api/ask-miko/teaser`, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(100_000),
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ contractVersion: "ask-miko-teaser-request.v1", messageText: "Tes otomatis: apa fungsi bagian Listening TOEFL ITP? Jawab singkat dalam satu kalimat bahasa Indonesia." }),
  });
  if (response.status !== 200) throw new Error(`http_${response.status}`);
  const data = await response.json();
  const messages = data?.teaser?.messages;
  const last = Array.isArray(messages) ? messages.at(-1) : null;
  if (data.error || messages?.at?.(-2)?.messageRole !== "visitor" || last?.messageRole !== "ask_miko" ||
      typeof last.messageText !== "string" || !last.messageText.trim()) throw new Error("reply_missing");
  console.log("ask_miko_hosted_teaser_ok");
} catch (error) {
  const reason = error instanceof Error && /^(http_\d{3}|reply_missing)$/.test(error.message) ? error.message : "transport_or_invalid_response";
  console.error(`ask_miko_hosted_teaser_failed ${reason}`);
  process.exitCode = 1;
}
