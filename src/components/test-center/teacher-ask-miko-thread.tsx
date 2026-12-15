"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AskMikoChatTimeline, type AskMikoChatMessage } from "@/components/ask-miko-chat-timeline";

type Message = { messageId: string; clientMessageId?: string; messageRole: "learner" | "teacher" | "ask_miko"; messageText: string; createdAt: string };
type Conversation = { conversationId: string; packageVersion: number; messages: Message[] };
type Props = { refreshRevision?: number; resourceId: string; candidateActorId: string; attemptId: string; section: "listening" | "structure" | "reading"; questionNumber: number; initiallyOpen?: boolean; savedDraft?: {text:string; id:string | null}; onDraft?: (text:string,id:string|null) => void; onReply?: () => void };
const labels = { learner: "Learner", visitor: "Visitor", teacher: "You · Teacher", ask_miko: "Miko" } as const;

function resizeComposer(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = "auto";
  const maxHeight = 144;
  element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`;
  element.style.overflowY = element.scrollHeight > maxHeight ? "auto" : "hidden";
}

export function TeacherAskMikoThread(props: Props) {
  const [opened, setOpened] = useState(props.initiallyOpen ?? false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState(props.savedDraft?.text ?? "");
  const [busy, setBusy] = useState(false);
  const [clientMessageId, setClientMessageId] = useState<string | null>(props.savedDraft?.id ?? null);
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const loadedRevision = useRef<number | undefined>(undefined);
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
    if (!opened || busy || (conversation && loadedRevision.current === props.refreshRevision)) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ resourceId: props.resourceId, candidateActorId: props.candidateActorId, attemptId: props.attemptId, section: props.section, questionNumber: String(props.questionNumber) });
    void fetch("/api/test-center/teaching/ask-miko?" + query, { cache: "no-store", signal: controller.signal }).then(async (response) => {
      const data = await response.json() as { conversation?: Conversation };
      if (!response.ok || !data.conversation) throw new Error("unavailable");
      if (controller.signal.aborted) return;
      loadedRevision.current = props.refreshRevision;
      setConversation(data.conversation);
      setNotice("");
    }).catch(() => {
      if (controller.signal.aborted) return;
      setConversation(null);
      setNotice("This assigned conversation could not be loaded. Close and reopen it to retry.");
    });
    return () => controller.abort();
  }, [opened, busy, props.refreshRevision, conversation, props.resourceId, props.candidateActorId, props.attemptId, props.section, props.questionNumber]);

  useEffect(() => {
    if (!opened || !conversation) return;
    const frame = requestAnimationFrame(() => scrollMessagesToLatest(!conversation.messages.length));
    return () => cancelAnimationFrame(frame);
  }, [opened, conversation, optimisticMessage, scrollMessagesToLatest]);

  useEffect(() => { resizeComposer(composerRef.current); }, [draft]);

  async function send() {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    const activeClientMessageId = clientMessageId ?? crypto.randomUUID();
    setClientMessageId(activeClientMessageId); props.onDraft?.(draft, activeClientMessageId);
    setOptimisticMessage(draft.trim());
    try {
      const response = await fetch("/api/test-center/teaching/ask-miko", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resourceId: props.resourceId, candidateActorId: props.candidateActorId, attemptId: props.attemptId, section: props.section, questionNumber: props.questionNumber, messageText: draft.trim(), clientMessageId: activeClientMessageId }) });
      const data = await response.json() as { conversation?: Conversation };
      if (!response.ok || !data.conversation) throw new Error("unavailable");
      setConversation(data.conversation); setDraft(""); setClientMessageId(null); setOptimisticMessage(null); props.onDraft?.("", null); props.onReply?.();
    } catch { setOptimisticMessage(null); setNotice("Your reply may have been saved. Retry safely; duplicate replies will not be added."); }
    finally { setBusy(false); }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const visibleMessages: AskMikoChatMessage[] = [...(conversation?.messages ?? []).map(({ messageId, messageRole, messageText }) => ({ messageId, messageRole, messageText })), ...(optimisticMessage ? [{ messageId: "optimistic-teacher", messageRole: "teacher" as const, messageText: optimisticMessage }] : [])];
  return <section className="ptc-ask-miko-shared" aria-label="Shared Ask Miko learner conversation" aria-busy={busy || loadingConversation}>
    <div className="ptc-ask-miko-shared-heading"><div><strong>Ask Miko conversation</strong><p>Replies here are visible to the learner and become guidance for later Ask Miko turns.</p></div>{!props.initiallyOpen && <button type="button" className="ptc-secondary" onClick={() => { if (opened) setOpened(false); else { setNotice(""); setConversation(null); stickToLatestRef.current = true; setOpened(true); } }}>{opened ? "Close conversation" : "Open conversation"}</button>}</div>
    {opened && <>
      {loadingConversation && <p className="ptc-ask-miko-shared-status" role="status">Loading the saved conversation…</p>}
      <AskMikoChatTimeline messages={visibleMessages} labels={labels} locale="en" pendingKind={busy ? "teacher" : undefined} emptyMessage="No messages yet. You can start the shared conversation with a reply." containerRef={messagesRef} onScroll={(event) => { const messages = event.currentTarget; stickToLatestRef.current = messages.scrollHeight - messages.scrollTop - messages.clientHeight < 80; }} ariaLabel="Shared conversation messages" className="ptc-ask-miko-shared-messages" />
      <div className="ptc-ask-miko-shared-composer"><label className="ptc-ask-miko-shared-label"><span>Reply to the learner <small>Enter for a new line · Shift+Enter to send</small></span><textarea ref={composerRef} rows={1} maxLength={4000} value={draft} onChange={(event) => { setDraft(event.target.value); props.onDraft?.(event.target.value, null); resizeComposer(event.currentTarget); }} onKeyDown={handleComposerKeyDown} aria-keyshortcuts="Shift+Enter" disabled={loadingConversation || busy || Boolean(clientMessageId)} /></label>
      <button type="button" className="ptc-primary" disabled={loadingConversation || busy || !draft.trim()} onClick={() => void send()}>{busy ? "Adding your note…" : clientMessageId ? "Retry learner-visible reply" : "Send learner-visible reply"}</button></div>
      {notice && <p className="ptc-ask-miko-shared-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
