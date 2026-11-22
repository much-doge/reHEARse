"use client";

import { useEffect, useState } from "react";

type Message = { messageId: string; messageRole: "learner" | "teacher" | "ask_miko"; messageText: string; createdAt: string };
type Conversation = { conversationId: string; packageVersion: number; messages: Message[] };
type Props = { resourceId: string; candidateActorId: string; attemptId: string; section: "listening" | "structure" | "reading"; questionNumber: number };
const labels = { learner: "Learner", teacher: "You · Teacher", ask_miko: "Ask Miko" } as const;

export function TeacherAskMikoThread(props: Props) {
  const [opened, setOpened] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!opened || conversation) return;
    const query = new URLSearchParams({ resourceId: props.resourceId, candidateActorId: props.candidateActorId, attemptId: props.attemptId, section: props.section, questionNumber: String(props.questionNumber) });
    void fetch("/api/test-center/teaching/ask-miko?" + query, { cache: "no-store" }).then(async (response) => {
      const data = await response.json() as { conversation?: Conversation };
      if (!response.ok || !data.conversation) throw new Error("unavailable");
      setConversation(data.conversation);
    }).catch(() => setNotice("This assigned conversation could not be loaded. Try again."));
  }, [opened, conversation, props.resourceId, props.candidateActorId, props.attemptId, props.section, props.questionNumber]);

  async function send() {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/test-center/teaching/ask-miko", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...props, messageText: draft.trim() }) });
      const data = await response.json() as { conversation?: Conversation };
      if (!response.ok || !data.conversation) throw new Error("unavailable");
      setConversation(data.conversation); setDraft("");
    } catch { setNotice("Your reply could not be saved. Please retry."); }
    finally { setBusy(false); }
  }

  return <section className="ptc-ask-miko-shared" aria-label="Shared Ask Miko learner conversation">
    <div className="ptc-ask-miko-shared-heading"><div><strong>Ask Miko conversation</strong><p>Replies here are visible to the learner and become guidance for later Ask Miko turns.</p></div><button type="button" className="ptc-secondary" onClick={() => setOpened(!opened)}>{opened ? "Close conversation" : "Open conversation"}</button></div>
    {opened && <>
      <div className="ptc-ask-miko-shared-messages" aria-live="polite">{conversation?.messages.map((message) => <article key={message.messageId} className={`ptc-ask-miko-shared-message ${message.messageRole}`}><strong>{labels[message.messageRole]}</strong><p>{message.messageText}</p></article>)}</div>
      <label className="ptc-ask-miko-shared-label">Reply to the learner<textarea rows={3} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={busy} /></label>
      <button type="button" className="ptc-primary" disabled={busy || !draft.trim()} onClick={() => void send()}>{busy ? "Saving…" : "Send learner-visible reply"}</button>
      {notice && <p className="ptc-ask-miko-shared-notice" role="status">{notice}</p>}
    </>}
  </section>;
}
