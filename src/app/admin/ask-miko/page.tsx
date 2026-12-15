import Link from "next/link";
import { notFound } from "next/navigation";

import { ArchiveCard } from "@/components/ask-miko-archive";
import { readAskMikoTeaserTranscript, readAskMikoTeaserArchive } from "@/adapters/feedback/ask-miko-teaser-store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

async function readArchive(id: string) {
  "use server";
  if ((await currentUser())?.role !== "admin") notFound();
  const record = await readAskMikoTeaserTranscript(id);
  if (!record) notFound();
  return record.messages;
}

export default async function AskMikoTeaserArchivePage() {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  const conversations = await readAskMikoTeaserArchive();
  return <main className="admin-page-shell">
    <nav className="admin-ask-miko-nav" aria-label="Ask Miko archive navigation"><Link href="/">Homepage Ask Miko</Link></nav>
    <header className="admin-page-header"><p>ADMIN · PRIVATE QUALITY REVIEW</p><h1>Ask Miko teaser conversations</h1><span>Anonymous text chats from the homepage, available until their listed expiry date. Content is restricted to admins and cannot be exported.</span></header>
    {!conversations.length ? <p>No unexpired Ask Miko conversations are available.</p> : <div className="admin-ask-miko-list">{conversations.map((conversation) => <article key={conversation.conversationId}>
      <div><strong>Conversation {conversation.conversationId.slice(0, 8)}</strong><span>{conversation.exchangeCount} successful exchanges · {conversation.messageCount} messages</span></div>
      <small>Created {new Date(conversation.createdAt).toLocaleString()} · Expires {new Date(conversation.retentionExpiresAt).toLocaleString()}</small>
      <Link href={`/admin/ask-miko/${conversation.conversationId}`}>Permalink</Link>
      <ArchiveCard load={readArchive.bind(null, conversation.conversationId)} />
    </article>)}</div>}
  </main>;
}
