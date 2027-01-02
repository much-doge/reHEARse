"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMikoGeneration } from "@/components/use-miko-generation";
import { AskMikoComposer } from "@/components/ask-miko-composer";
import { AskMikoChatTimeline, type AskMikoChatMessage } from "@/components/ask-miko-chat-timeline";
import { useRouter } from "next/navigation";
import "./station-help.css";

type Stage = "explore" | "guided" | "practice";
type Scope = { runId: string; instanceId: string };
type ConversationMessage = AskMikoChatMessage & { clientMessageId?: string; createdAt?: string };
type Conversation = {
  contractVersion: "learning-station-ask-miko-conversation.v1";
  conversationId: string | null;
  stage: Stage;
  lessonRevision: string;
  messages: ConversationMessage[];
  generatingSince?: string;
  retryMessageId?: string;
  errorCode?: string;
};

const authorLabels = { learner: "You", visitor: "You", teacher: "Your teacher", ask_miko: "Miko" } as const;

// The v1 report stores the example, observation and next cue in that order.
export function SavedReflection({ lines }: { lines: readonly string[] }) {
  return (
    <dl className="studio-reflection">
      <dt>What we did in a saved example</dt>
      <dd>{lines[0]}</dd>
      <dd>{lines[1]}</dd>
      <dt>What we’ll practise next</dt>
      <dd>{lines[2]}</dd>
    </dl>
  );
}

export function StationHelp({ stage, context, report = false }: { stage: Stage; context?: Scope; report?: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ lines: string[]; source: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);
  const [clientMessageId, setClientMessageId] = useState<string | null>(null);
  const locked = useRef(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const stickToLatestRef = useRef(true);
  const since = conversation?.generatingSince;
  const loadingConversation = !report && Boolean(stage !== "practice" || context) && conversation === null && !error;
  const params = new URLSearchParams({ contractVersion: "learning-station-ask-miko-read.v1", stage });
  if (context) { params.set("runId", context.runId); params.set("instanceId", context.instanceId); }
  const conversationUrl = "/api/learning-station/ask-miko?" + params.toString();
  const askAvailable = stage !== "practice" || Boolean(context);

  const updateConversation = useCallback((next: Conversation) => {
    setConversation(next);
    setError("");
    const pending = next.retryMessageId ? next.messages.find((item) => item.messageId === next.retryMessageId) : null;
    if (pending) {
      setMessage(pending.messageText);
      setClientMessageId(pending.clientMessageId ?? null);
    }
  }, []);

  useMikoGeneration<Conversation>(since, conversationUrl, "conversation", (next) => {
    updateConversation(next);
    router.refresh();
  }, denied => {
    if (denied) setConversation({ contractVersion: "learning-station-ask-miko-conversation.v1", conversationId: null, stage, lessonRevision: "", messages: [] });
    setError(denied ? "Your Learning Station access changed. Ask your teacher to check it." : "Connection interrupted. Checking again automatically.");
  });

  useEffect(() => {
    if (report || !askAvailable) return;
    let cancelled = false;
    void fetch(conversationUrl, { cache: "no-store" }).then(async (response) => {
      const data = await response.json().catch(() => ({})) as { conversation?: Conversation };
      if (cancelled) return;
      if (response.ok && data.conversation) {
        updateConversation(data.conversation);
        router.refresh();
      } else setError(response.status === 404 ? "This saved practice question is no longer available." : "Ask Miko could not load this conversation. Try again.");
    }).catch(() => { if (!cancelled) setError("Ask Miko could not load this conversation. Try again."); });
    return () => { cancelled = true; };
  }, [askAvailable, conversationUrl, report, router, updateConversation]);

  useEffect(() => {
    if (!conversation) return;
    const frame = requestAnimationFrame(() => {
      if (messagesRef.current && stickToLatestRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [conversation, optimisticMessage]);

  async function send(retry = false, choice?: string) {
    const text = (choice ?? message).trim();
    if (!text || busy || locked.current || !askAvailable) return;
    locked.current = true;
    setBusy(true); setError(""); setResult(null);
    if (!retry) {
      stickToLatestRef.current = true;
      setOptimisticMessage(text);
    }
    const savedPending = conversation?.retryMessageId ? conversation.messages.find((item) => item.messageId === conversation.retryMessageId) : undefined;
    const activeClientMessageId = clientMessageId ?? savedPending?.clientMessageId ?? crypto.randomUUID();
    setClientMessageId(activeClientMessageId);
    try {
      const response = await fetch("/api/learning-station/ask-miko", {
        method: "POST", headers: { "Content-Type": "application/json", Prefer: "respond-async" },
        body: JSON.stringify({
          contractVersion: "learning-station-ask-miko-request.v1", kind: "ask", stage, messageText: text,
          clientMessageId: activeClientMessageId,
          ...(context ? { runId: context.runId, instanceId: context.instanceId } : {}),
          ...(retry && conversation?.retryMessageId ? { retryMessageId: conversation.retryMessageId } : {}),
        }),
      });
      const data = await response.json().catch(() => ({})) as { conversation?: Conversation; error?: string };
      if (data.conversation) { setConversation(data.conversation); setOptimisticMessage(null); }
      if (!response.ok) {
        setError(data.error === "provider_unavailable"
          ? "Ask Miko is temporarily unavailable. Your message is saved; retry it when ready."
          : "Ask Miko could not send your message. Please try again.");
        return;
      }
      setMessage(""); setClientMessageId(null); setOptimisticMessage(null); setConversation(data.conversation ?? null);
    } catch {
      try {
        const latestResponse = await fetch(conversationUrl, { cache: "no-store" });
        const latest = await latestResponse.json().catch(() => ({})) as { conversation?: Conversation };
        const recovered = latest.conversation;
        if (latestResponse.ok && recovered) {
          setConversation(recovered);
          const pendingIndex = recovered.messages.findIndex((item) => item.clientMessageId === activeClientMessageId);
          const pending = pendingIndex >= 0 ? recovered.messages[pendingIndex] : undefined;
          const hasReply = pendingIndex >= 0 && recovered.messages.slice(pendingIndex + 1).some((item) => item.messageRole === "ask_miko");
          if (hasReply) { setMessage(""); setClientMessageId(null); setOptimisticMessage(null); setError("Your message and Miko’s reply are saved."); }
          else if (recovered.generatingSince) { setOptimisticMessage(null); setError(""); }
          else if (pending) { setOptimisticMessage(null); setMessage(pending.messageText); setClientMessageId(pending.clientMessageId ?? activeClientMessageId); setError("Your message is saved. Retry the same turn when ready."); }
          else setError("We could not confirm the save. Retry safely; Ask Miko will not duplicate this turn.");
        } else setError("Ask Miko is temporarily unavailable. Your text is still here; retry safely.");
      } catch { setError("Ask Miko is temporarily unavailable. Your text is still here; retry safely."); }
    } finally { locked.current = false; setBusy(false); }
  }

  async function reportProgress() {
    if (busy || !context) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/learning-station/ask-miko", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "report", runId: context.runId }),
      });
      const data = await response.json();
      if (!response.ok) throw Error();
      setResult({ lines: data.lines, source: data.source });
    } catch { setError("We couldn’t open this yet. Let’s try again."); }
    finally { setBusy(false); }
  }

  if (report) return <div>
    <button type="button" className="button button-quiet" disabled={busy} onClick={() => void reportProgress()}>Review our progress</button>
    <div aria-live="polite">
      {busy && <p>One moment…</p>}{error && <p>{error}</p>}
      {result && <div className="ls-clue"><SavedReflection lines={result.lines} />{result.source === "local" && <small>Based on our saved practice · No live AI response</small>}</div>}
    </div>
  </div>;

  return <section className="station-miko" aria-label="Ask Miko" aria-busy={busy || loadingConversation}>
    <div className="station-miko-heading"><div><h2>Ask Miko</h2><p>Ask a question about this lesson or sentence. Your conversation is saved with this lesson stage.</p></div></div>
    {!askAvailable ? <p className="station-miko-locked">Start or open a saved practice question to ask Miko about its result.</p> : <>
      {loadingConversation && <p className="station-miko-loading" role="status">Loading your saved conversation…</p>}
      <AskMikoChatTimeline
        messages={[...(conversation?.messages ?? []), ...(optimisticMessage ? [{ messageId: "optimistic-learner", messageRole: "learner" as const, messageText: optimisticMessage }] : [])]}
        locale="en" labels={authorLabels} draft={message}
        onChoice={loadingConversation || clientMessageId ? undefined : choice => { if (!message.trim()) void send(false, choice); }}
        pendingKind={busy || since ? "miko" : undefined} generatingSince={since} busy={busy || Boolean(since)}
        emptyMessage="Ask about this lesson or sentence. Miko will use the material and saved work for this stage."
        retryMessageId={conversation?.retryMessageId} retryLabel="Retry Miko’s reply" retryBusyLabel="Miko is thinking…"
        onRetry={() => void send(true)} containerRef={messagesRef} ariaLabel="Ask Miko conversation" className="station-miko-messages"
        onScroll={(event) => { const messages = event.currentTarget; stickToLatestRef.current = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 80; }}
      />
      <AskMikoComposer
        className="station-miko-composer" labelClassName="station-miko-label" buttonClassName="button button-primary"
        draft={message} onDraftChange={(value) => { setMessage(value); setError(""); }} onSend={() => void send()}
        disabled={loadingConversation} lockedDraft={Boolean(clientMessageId)} busy={busy || Boolean(since)} retryPending={Boolean(conversation?.retryMessageId)}
        label="Your question" helpText="Enter for a new line · Shift+Enter to send" placeholder="Ask about this sentence…"
        sendLabel={clientMessageId ? "Retry same message" : "Send"} busyLabel="Miko is thinking…"
        retryGuidance="Miko couldn’t reply. Your message is saved; use the retry button above."
      />
      <p className="station-miko-privacy">Keep personal details out of your question.</p>
      {error && <p className="station-miko-notice" role="status">{error}</p>}
    </>}
  </section>;
}
