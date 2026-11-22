"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AskMikoVisibleMessage = { messageId: string; messageRole: "learner" | "teacher" | "ask_miko"; messageText: string; createdAt: string };
type Conversation = { conversationId: string | null; packageVersion: number; messages: AskMikoVisibleMessage[]; retryMessageId?: string; errorCode?: string };

const authorLabels = { learner: "You", teacher: "Your teacher", ask_miko: "Ask Miko" } as const;

export function AskMikoThread({ attemptId, section, questionNumber }: { attemptId: string; section: "listening" | "structure" | "reading"; questionNumber: number }) {
  const router = useRouter();
  const [opened, setOpened] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!opened || conversation) return;
    const query = new URLSearchParams({ attemptId, section, questionNumber: String(questionNumber) });
    void fetch("/api/test-center/ask-miko?" + query, { cache: "no-store" }).then(async (response) => {
      const data = await response.json() as { conversation?: Conversation };
      if (response.ok && data.conversation) {
        setConversation(data.conversation);
        router.refresh();
        if (data.conversation.retryMessageId) setDraft(data.conversation.messages.at(-1)?.messageText ?? "");
      }
      else if (response.status !== 404) setNotice("Ask Miko could not load this conversation. Try again.");
    }).catch(() => setNotice("Ask Miko could not load this conversation. Try again."));
  }, [opened, attemptId, section, questionNumber, conversation, router]);

  async function send(retry = false) {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/test-center/ask-miko", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, section, questionNumber, messageText: draft.trim(), ...(retry && conversation?.retryMessageId ? { retryMessageId: conversation.retryMessageId } : {}) }),
      });
      const data = await response.json() as { conversation?: Conversation; error?: string };
      if (data.conversation) setConversation(data.conversation);
      if (!response.ok) {
        if (data.error === "unsafe_reply") setNotice("Ask Miko could not safely answer that turn. You can retry it.");
        else if (data.error === "provider_unavailable") setNotice("Ask Miko is temporarily unavailable. Your message is saved; retry it when ready.");
        else setNotice("Ask Miko could not send your message. Please try again.");
        return;
      }
      setDraft(""); setConversation(data.conversation ?? null);
    } catch { setNotice("Ask Miko is temporarily unavailable. Please retry."); }
    finally { setBusy(false); }
  }

  return <section className="ptd-ask-miko" aria-label="Ask Miko question tutor">
    {!opened ? <button className="ptd-secondary" type="button" onClick={() => setOpened(true)}>Ask Miko</button> : <>
      <div className="ptd-ask-miko-heading"><div><h3>Ask Miko</h3><p>This conversation is saved with your attempt and visible to your assigned teacher. Please do not include personal information.</p></div><button className="ptd-secondary" type="button" onClick={() => setOpened(false)}>Close</button></div>
      <div className="ptd-ask-miko-messages" aria-live="polite">{conversation?.messages.map((item) => <article className={`ptd-ask-miko-message ${item.messageRole}`} key={item.messageId}><strong>{authorLabels[item.messageRole]}</strong><p>{item.messageText}</p></article>)}</div>
      <label className="ptd-ask-miko-label">Ask about the reasoning or concept<textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={3} disabled={busy || !!conversation?.retryMessageId} /></label>
      {conversation?.retryMessageId ? <button className="ptd-primary" type="button" disabled={busy} onClick={() => void send(true)}>{busy ? "Retrying…" : "Retry Ask Miko"}</button> : <button className="ptd-primary" type="button" disabled={busy || !draft.trim()} onClick={() => void send()}>{busy ? "Ask Miko is thinking…" : "Send"}</button>}
      {notice && <p className="ptd-ask-miko-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
