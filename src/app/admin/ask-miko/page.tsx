import Link from "next/link";
import { notFound } from "next/navigation";

import { readAskMikoTeaserArchive } from "@/adapters/feedback/ask-miko-teaser-store";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AskMikoTeaserArchivePage() {
  const user = await currentUser();
  if (user?.role !== "admin") notFound();
  const transcripts = await readAskMikoTeaserArchive();
  return <main className="admin-page-shell">
    <header className="admin-page-header"><p>ADMIN · PRIVATE QUALITY REVIEW</p><h1>Ask Miko teaser transcripts</h1><span>Anonymous homepage conversations, available until their listed expiry date. Transcript content is restricted to admins and cannot be exported.</span></header>
    {!transcripts.length ? <p>No unexpired teaser transcripts are available.</p> : <div className="admin-ask-miko-list">{transcripts.map((transcript) => <article key={transcript.conversationId}>
      <div><strong>Conversation {transcript.conversationId.slice(0, 8)}</strong><span>{transcript.exchangeCount} successful exchanges · {transcript.messageCount} messages</span></div>
      <small>Created {new Date(transcript.createdAt).toLocaleString()} · Expires {new Date(transcript.retentionExpiresAt).toLocaleString()}</small>
      <Link href={`/admin/ask-miko/${transcript.conversationId}`}>Review transcript</Link>
    </article>)}</div>}
  </main>;
}
