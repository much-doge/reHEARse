"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type AskMikoVisibleMessage = { messageId: string; clientMessageId?: string; messageRole: "learner" | "teacher" | "ask_miko"; messageText: string; createdAt: string };
type Conversation = { conversationId: string | null; packageVersion: number; messages: AskMikoVisibleMessage[]; retryMessageId?: string; errorCode?: string };

const authorLabels = { learner: "You", teacher: "Your teacher", ask_miko: "Miko" } as const;

function resizeComposer(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = "auto";
  const maxHeight = 144;
  element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`;
  element.style.overflowY = element.scrollHeight > maxHeight ? "auto" : "hidden";
}

export function AskMikoThread({ attemptId, section, questionNumber }: { attemptId: string; section: "listening" | "structure" | "reading"; questionNumber: number }) {
  const router = useRouter();
  const [opened, setOpened] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);
  const [clientMessageId, setClientMessageId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const stickToLatestRef = useRef(true);
  const loadingConversation = opened && conversation === null && !notice;

  const scrollMessagesToLatest = useCallback((force = false) => {
    const messages = messagesRef.current;
    if (!messages || (!force && !stickToLatestRef.current)) return;
    messages.scrollTop = messages.scrollHeight;
  }, []);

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
      else if (response.status === 404) setConversation({ conversationId: null, packageVersion: 0, messages: [] });
      else setNotice("Ask Miko could not load this conversation. Try again.");
    }).catch(() => setNotice("Ask Miko could not load this conversation. Try again."));
  }, [opened, attemptId, section, questionNumber, conversation, router]);

  useEffect(() => {
    if (!opened || !conversation) return;
    const frame = requestAnimationFrame(() => scrollMessagesToLatest(!conversation.messages.length));
    return () => cancelAnimationFrame(frame);
  }, [opened, conversation, optimisticMessage, scrollMessagesToLatest]);

  useEffect(() => { resizeComposer(composerRef.current); }, [draft]);

  async function send(retry = false) {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    if (!retry) {
      stickToLatestRef.current = true;
      setOptimisticMessage(draft.trim());
    }
    const pendingClientMessageId = conversation?.retryMessageId ? conversation.messages.find((message) => message.messageId === conversation.retryMessageId)?.clientMessageId : undefined;
    const activeClientMessageId = clientMessageId ?? pendingClientMessageId ?? crypto.randomUUID();
    setClientMessageId(activeClientMessageId);
    try {
      const response = await fetch("/api/test-center/ask-miko", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, section, questionNumber, messageText: draft.trim(), clientMessageId: activeClientMessageId, ...(retry && conversation?.retryMessageId ? { retryMessageId: conversation.retryMessageId } : {}) }),
      });
      const data = await response.json() as { conversation?: Conversation; error?: string };
      if (data.conversation) { setConversation(data.conversation); setOptimisticMessage(null); }
      if (!response.ok) {
        if (data.error === "unsafe_reply") setNotice("Ask Miko could not safely answer that turn. You can retry it.");
        else if (data.error === "provider_unavailable") setNotice("Ask Miko is temporarily unavailable. Your message is saved; retry it when ready.");
        else setNotice("Ask Miko could not send your message. Please try again.");
        return;
      }
      setDraft(""); setClientMessageId(null); setOptimisticMessage(null); setConversation(data.conversation ?? null);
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
          if (hasReply) { setDraft(""); setClientMessageId(null); setOptimisticMessage(null); setNotice("Your message and Miko’s reply are saved."); }
          else if (pending) { setOptimisticMessage(null); setDraft(pending.messageText); setNotice("Your message is saved. Retry the same turn below it when ready."); }
          else setNotice("We could not confirm the save. Retry safely; Ask Miko will not duplicate this turn.");
        } else setNotice("Ask Miko is temporarily unavailable. Your text is still here; retry safely.");
      } catch { setNotice("Ask Miko is temporarily unavailable. Your text is still here; retry safely."); }
    }
    finally { setBusy(false); }
  }

  function handleComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  return <section className="ptd-ask-miko" aria-label="Ask Miko question tutor" aria-busy={busy || loadingConversation}>
    {!opened ? <button className="ptd-secondary" type="button" onClick={() => { setNotice(""); setConversation(null); stickToLatestRef.current = true; setOpened(true); }}>Ask Miko</button> : <>
      <div className="ptd-ask-miko-heading"><div><h3>Ask Miko</h3><p>This conversation is saved with your attempt and visible to your assigned teacher. Please do not include personal information.</p></div><button className="ptd-secondary" type="button" onClick={() => setOpened(false)}>Close</button></div>
      {loadingConversation && <p className="ptd-ask-miko-loading" role="status">Loading your saved conversation…</p>}
      <div className="ptd-ask-miko-messages" ref={messagesRef} onScroll={(event) => { const messages = event.currentTarget; stickToLatestRef.current = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 80; }} role="log" tabIndex={0} aria-label="Conversation messages" aria-live="polite" aria-relevant="additions">{conversation?.messages.map((item) => <article className={`ptd-ask-miko-message ${item.messageRole}`} key={item.messageId}><strong>{authorLabels[item.messageRole]}</strong><p>{item.messageText}</p>{item.messageRole === "learner" && conversation.retryMessageId === item.messageId && <button className="ptd-ask-miko-retry" type="button" disabled={busy} onClick={() => void send(true)}>{busy ? "Retrying…" : "Retry Miko’s reply"}</button>}</article>)}{optimisticMessage && <article className="ptd-ask-miko-message learner" aria-label="Your message"><strong>You</strong><p>{optimisticMessage}</p></article>}{!conversation?.messages.length && !optimisticMessage && conversation && <p className="ptd-ask-miko-empty">Ask your first question about the reasoning or concept. Your teacher can see this conversation.</p>}{busy && <article className="ptd-ask-miko-message ask_miko ptd-ask-miko-typing" role="status" aria-label="Miko is typing"><strong>Miko</strong><p><span className="ptd-ask-miko-typing-dots" aria-hidden="true"><i /><i /><i /></span><span className="ptd-ask-miko-sr-only">Miko is typing…</span></p></article>}</div>
      <div className="ptd-ask-miko-composer"><label className="ptd-ask-miko-label"><span>Ask about the reasoning or concept <small>Enter for a new line · Shift+Enter to send</small></span><textarea ref={composerRef} value={draft} onChange={(event) => { setDraft(event.target.value); resizeComposer(event.currentTarget); }} onKeyDown={handleComposerKeyDown} aria-keyshortcuts="Shift+Enter" maxLength={4000} rows={1} disabled={loadingConversation || busy || Boolean(clientMessageId) || !!conversation?.retryMessageId} /></label>
      {conversation?.retryMessageId ? <span className="ptd-ask-miko-retry-guidance">Use the retry action beneath your saved message.</span> : <button className="ptd-primary" type="button" disabled={loadingConversation || busy || !draft.trim()} onClick={() => void send()}>{busy ? "Miko is thinking…" : clientMessageId ? "Retry same message" : "Send"}</button>}
      </div>
      {notice && <p className="ptd-ask-miko-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
