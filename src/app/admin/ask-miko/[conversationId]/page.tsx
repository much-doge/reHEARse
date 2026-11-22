import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { readAskMikoTeaserTranscript } from "@/adapters/feedback/ask-miko-teaser-store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AskMikoTeaserTranscriptPage({ params }: { params: Promise<{ conversationId: string }> }) {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  const { conversationId } = await params;
  if (!z.uuid().safeParse(conversationId).success) notFound();
  const transcript = await readAskMikoTeaserTranscript(conversationId);
  if (!transcript) notFound();
  return <main className="admin-page-shell">
    <Link href="/admin/ask-miko">← Transcript archive</Link>
    <header className="admin-page-header"><p>ADMIN · PRIVATE QUALITY REVIEW</p><h1>Ask Miko conversation</h1><span>Created {new Date(transcript.createdAt).toLocaleString()} · Expires {new Date(transcript.retentionExpiresAt).toLocaleString()} · {transcript.exchangeCount} successful exchanges</span></header>
    <section className="admin-ask-miko-transcript" aria-label="Anonymous Ask Miko transcript">{transcript.messages.map((message) => <article key={message.messageId} className={`admin-ask-miko-message ${message.messageRole}`}><strong>{message.messageRole === "visitor" ? "Visitor" : "Ask Miko"}</strong><p>{message.messageText}</p><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString()}</time></article>)}</section>
  </main>;
}
