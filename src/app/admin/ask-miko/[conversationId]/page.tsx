import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { readAskMikoTeaserTranscript } from "@/adapters/feedback/ask-miko-teaser-store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AskMikoTeaserConversationPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  const { conversationId } = await params;
  if (!z.uuid().safeParse(conversationId).success) notFound();
  const conversation = await readAskMikoTeaserTranscript(conversationId);
  if (!conversation) notFound();
  return <main className="admin-page-shell">
    <nav className="admin-ask-miko-nav" aria-label="Ask Miko archive navigation"><Link href="/admin/ask-miko">← Conversation archive</Link><Link href="/">Homepage Ask Miko</Link></nav>
    <header className="admin-page-header"><p>ADMIN · PRIVATE QUALITY REVIEW</p><h1>Ask Miko conversation</h1><span>Created {new Date(conversation.createdAt).toLocaleString()} · Expires {new Date(conversation.retentionExpiresAt).toLocaleString()} · {conversation.exchangeCount} successful exchanges</span></header>
    <section className="admin-ask-miko-conversation" aria-label="Anonymous Ask Miko conversation">{conversation.messages.map((message) => <article key={message.messageId} className={`admin-ask-miko-message ${message.messageRole}`}><strong>{message.messageRole === "visitor" ? "Visitor" : "Ask Miko"}</strong><p>{message.messageText}</p><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></article>)}</section>
  </main>;
}
