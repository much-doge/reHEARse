"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type AskMikoVisibleMessage = { messageId: string; clientMessageId?: string; messageRole: "learner" | "teacher" | "ask_miko"; messageText: string; createdAt: string };
type Conversation = { conversationId: string | null; packageVersion: number; messages: AskMikoVisibleMessage[]; retryMessageId?: string; errorCode?: string };

const authorLabels = { learner: "You", teacher: "Your teacher", ask_miko: "Ask Miko" } as const;

export function AskMikoThread({ attemptId, section, questionNumber }: { attemptId: string; section: "listening" | "structure" | "reading"; questionNumber: number }) {
  const router = useRouter();
  const [opened, setOpened] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [clientMessageId, setClientMessageId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const loadingConversation = opened && conversation === null && !notice;

  useEffect(() => {
    if (!opened || conversation) return;
    const query = new URLSearchParams({ attemptId, section, questionNumber: String(questionNumber) });
    void fetch("/api/test-center/ask-miko?" + query, { cache: "no-store" }).then(async (response) => {
      const data = await response.json() as { conversation?: Conversation };
      if (response.ok && data.conversation) {
        setConversation(data.conversation);
        router.refresh();
        const pendingMessage = data.conversation.retryMessageId ? data.conversation.messages.find((message) => message.messageId === data.conversation?.retryMessageId) : null;
        if (pendingMessage) {
          setDraft(pendingMessage.messageText);
          setClientMessageId(pendingMessage.clientMessageId ?? null);
        }
      }
      else if (response.status !== 404) setNotice("Ask Miko could not load this conversation. Try again.");
    }).catch(() => setNotice("Ask Miko could not load this conversation. Try again."));
  }, [opened, attemptId, section, questionNumber, conversation, router]);

  async function send(retry = false) {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    const pendingClientMessageId = conversation?.retryMessageId ? conversation.messages.find((message) => message.messageId === conversation.retryMessageId)?.clientMessageId : undefined;
    const activeClientMessageId = clientMessageId ?? pendingClientMessageId ?? crypto.randomUUID();
    setClientMessageId(activeClientMessageId);
    try {
      const response = await fetch("/api/test-center/ask-miko", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, section, questionNumber, messageText: draft.trim(), clientMessageId: activeClientMessageId, ...(retry && conversation?.retryMessageId ? { retryMessageId: conversation.retryMessageId } : {}) }),
      });
      const data = await response.json() as { conversation?: Conversation; error?: string };
      if (data.conversation) setConversation(data.conversation);
      if (!response.ok) {
        if (data.error === "unsafe_reply") setNotice("Ask Miko could not safely answer that turn. You can retry it.");
        else if (data.error === "provider_unavailable") setNotice("Ask Miko is temporarily unavailable. Your message is saved; retry it when ready.");
        else setNotice("Ask Miko could not send your message. Please try again.");
        return;
      }
      setDraft(""); setClientMessageId(null); setConversation(data.conversation ?? null);
    } catch {
      try {
        const query = new URLSearchParams({ attemptId, section, questionNumber: String(questionNumber) });
        const latest = await fetch("/api/test-center/ask-miko?" + query, { cache: "no-store" });
        const recovered = await latest.json() as { conversation?: Conversation };
        if (latest.ok && recovered.conversation) {
          setConversation(recovered.conversation);
          const pending = recovered.conversation.messages.find((item) => item.clientMessageId === activeClientMessageId);
          const pendingIndex = recovered.conversation.messages.findIndex((item) => item.clientMessageId === activeClientMessageId);
          const hasReply = pendingIndex >= 0 && recovered.conversation.messages.slice(pendingIndex + 1).some((item) => item.messageRole === "ask_miko");
          if (hasReply) { setDraft(""); setClientMessageId(null); setNotice("Your message and Ask Miko’s reply are saved."); }
          else if (pending) { setDraft(pending.messageText); setNotice("Your message is saved. Retry the same turn when ready."); }
          else setNotice("We could not confirm the save. Retry safely; Ask Miko will not duplicate this turn.");
        } else setNotice("Ask Miko is temporarily unavailable. Your text is still here; retry safely.");
      } catch { setNotice("Ask Miko is temporarily unavailable. Your text is still here; retry safely."); }
    }
    finally { setBusy(false); }
  }

  return <section className="ptd-ask-miko" aria-label="Ask Miko question tutor" aria-busy={busy || loadingConversation}>
    {!opened ? <button className="ptd-secondary" type="button" onClick={() => { setNotice(""); setConversation(null); setOpened(true); }}>Ask Miko</button> : <>
      <div className="ptd-ask-miko-heading"><div><h3>Ask Miko</h3><p>This conversation is saved with your attempt and visible to your assigned teacher. Please do not include personal information.</p></div><button className="ptd-secondary" type="button" onClick={() => setOpened(false)}>Close</button></div>
      {loadingConversation && <p className="ptd-ask-miko-loading" role="status">Loading your saved conversation…</p>}
      <div className="ptd-ask-miko-messages" role="log" aria-label="Conversation messages" aria-live="polite" aria-relevant="additions">{conversation?.messages.length ? conversation.messages.map((item) => <article className={`ptd-ask-miko-message ${item.messageRole}`} key={item.messageId}><strong>{authorLabels[item.messageRole]}</strong><p>{item.messageText}</p></article>) : conversation && <p className="ptd-ask-miko-empty">Ask your first question about the reasoning or concept. Your teacher can see this conversation.</p>}</div>
      {busy && <p className="ptd-ask-miko-loading" role="status">Ask Miko is preparing an explanation…</p>}
      <label className="ptd-ask-miko-label">Ask about the reasoning or concept<textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={3} disabled={loadingConversation || busy || Boolean(clientMessageId) || !!conversation?.retryMessageId} /></label>
      {conversation?.retryMessageId ? <button className="ptd-primary" type="button" disabled={loadingConversation || busy} onClick={() => void send(true)}>{busy ? "Retrying…" : "Retry Ask Miko"}</button> : <button className="ptd-primary" type="button" disabled={loadingConversation || busy || !draft.trim()} onClick={() => void send()}>{busy ? "Ask Miko is thinking…" : clientMessageId ? "Retry same message" : "Send"}</button>}
      {notice && <p className="ptd-ask-miko-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
