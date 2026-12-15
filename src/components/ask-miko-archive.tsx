"use client";
import { useState } from "react";
import { MikoRich } from "./ask-miko-rich";
import type { AskMikoTeaserMessage } from "@/adapters/feedback/ask-miko-teaser-store";

export function ArchiveMessages({ messages }: { messages: AskMikoTeaserMessage[] }) {
  const [raw, setRaw] = useState(false);
  return <section className="admin-ask-miko-conversation" aria-label="Anonymous Ask Miko conversation">
    <button type="button" onClick={() => setRaw(!raw)}>{raw ? "View formatted text" : "View original text"}</button>
    {messages.map(message => <article key={message.messageId} className={`admin-ask-miko-message ${message.messageRole}`}>
      <strong>{message.messageRole === "visitor" ? "Visitor" : "Ask Miko"}</strong>
      {raw || message.messageRole === "visitor" ? <p>{message.messageText}</p> : <MikoRich text={message.messageText} />}
      <time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time>
    </article>)}
  </section>;
}

export function ArchiveCard({ load }: { load: () => Promise<AskMikoTeaserMessage[]> }) {
  const [messages, set] = useState<AskMikoTeaserMessage[]>();
  const [busy, loading] = useState(false);
  const [failed, fail] = useState(false);
  return <section style={{gridColumn:"1/-1", minWidth:0}}>
    <button type="button" aria-expanded={!!messages} disabled={busy} onClick={async () => {
      if (messages) return set(undefined);
      loading(true); fail(false);
      try { set(await load()); } catch { fail(true); } finally { loading(false); }
    }}>{busy ? "Loading…" : messages ? "Close conversation" : "Open conversation"}</button>
    {failed && <p role="alert">Conversation unavailable. Try again.</p>}
    {messages && <ArchiveMessages messages={messages} />}
  </section>;
}
