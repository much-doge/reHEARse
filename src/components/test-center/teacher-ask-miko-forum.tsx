"use client";

import { useEffect, useRef, useState } from "react";
import type { TeacherAskMikoTopic } from "@protefl/adapters/postgres-diagnostic";
import { TeacherAskMikoThread } from "./teacher-ask-miko-thread";

const sectionLabels = { listening: "Listening", structure: "Structure", reading: "Reading" };
const speakerLabels = { learner: "Learner", teacher: "Teacher", ask_miko: "Miko" };

export function TeacherAskMikoForum({ attemptId }: { attemptId?: string } = {}) {
  const [filter, setFilter] = useState(attemptId);
  const [opened, setOpened] = useState(!!attemptId);
  const [order, setOrder] = useState<"latest" | "oldest">("latest");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [drafts] = useState(() => new Map<string, { text: string; id: string | null }>());

  const [result, setResult] = useState<{ key: string; topics: TeacherAskMikoTopic[]; hasNext: boolean; failed: boolean } | null>(null);
  const key = `${filter ?? ""}:${order}:${page}`;
  const visible = result?.key === key ? result : null;

  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ view: "topics", order, page: String(page) });
    if (filter) query.set("attemptId", filter);
    void fetch(`/api/test-center/teaching/ask-miko?${query}`, { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json() as { topics: TeacherAskMikoTopic[]; hasNext: boolean };
        if (!controller.signal.aborted) setResult({ key, ...data, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, topics: [], hasNext: false, failed: true });
      });
    return () => controller.abort();
  }, [key, opened, order, page, revision, filter]);

  return <section id="ptc-forum" className="ptc-ask-miko-forum" aria-labelledby="ptc-forum-title">
    <header className="ptc-desk-heading">
      <div><h2 id="ptc-forum-title" tabIndex={-1}>Ask Miko threads</h2><p>Follow your learners’ questions about individual test items.</p></div>
      <button type="button" className="ptc-invite-button" aria-controls="ptc-forum-content" aria-expanded={opened} onClick={() => setOpened(open => !open)}>{opened ? "Hide threads" : "Show threads"}</button>
    </header>
    <div id="ptc-forum-content" hidden={!opened}>
      <div className="ptc-forum-toolbar">
        {filter && <button type="button" className="ptc-invite-button" onClick={() => { setFilter(undefined); setPage(1); }}>Selected attempt · Show all threads</button>}
        <label>Sort by activity <select value={order} onChange={event => {
          setOrder(event.target.value === "oldest" ? "oldest" : "latest");
          setPage(1);
        }}><option value="latest">Latest first</option><option value="oldest">Oldest first</option></select></label>
        <button type="button" className="ptc-invite-button" onClick={() => setRevision(value => value + 1)}>Refresh</button>
      </div>
      {!visible && <p role="status">Loading threads…</p>}
      {visible?.failed && <p role="alert">Threads could not be loaded. Try Refresh.</p>}
      {visible && !visible.failed && visible.topics.length === 0 && <p>No question threads on this page.</p>}
      {visible?.topics.length ? <ul className="ptc-forum-topics">{visible.topics.map(topic =>
        <ForumCard key={topic.conversationId} topic={topic} drafts={drafts} revision={revision} />)}</ul> : null}
      <nav className="ptc-forum-pages" aria-label="Thread pages">
        <button type="button" className="ptc-invite-button" disabled={page === 1 || !visible} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" className="ptc-invite-button" disabled={!visible?.hasNext} onClick={() => setPage(value => value + 1)}>Next</button>
      </nav>
    </div>
  </section>;
}

export function ForumCard({ topic, drafts, revision }: { revision?: number; topic: TeacherAskMikoTopic; drafts?: Map<string, {text:string; id:string | null}> }) {
  const [open, toggle] = useState(false);
  const [postedAt, setPosted] = useState<string | null>(null);
  const posted = postedAt === topic.lastActivity;
  const origin = useRef<HTMLButtonElement>(null);
  const id = `thread-${topic.conversationId}`;
  return <li>
          <div><p className="ptc-forum-item">{sectionLabels[topic.section]} · Question {topic.questionNumber}</p>
            <h3>{topic.packageTitle}</h3>
            <p>{topic.candidateName} · Attempt {topic.attemptNumber} · Version {topic.packageVersion}</p>
          </div>
    <div className="ptc-forum-activity">{posted ? "You just replied" : <><span>{speakerLabels[topic.lastRole]} last posted</span><time dateTime={topic.lastActivity}>{new Date(topic.lastActivity).toLocaleString("en-US")}</time></>}</div>
    <button type="button" ref={origin} className="ptc-invite-button" aria-expanded={open} aria-controls={id} onClick={() => toggle(!open)}>{open ? "Close thread" : "Open thread"}</button>
    <div id={id} hidden={!open} style={{gridColumn:"1/-1", minWidth:0}}>
      {open && <article className="ptc-forum-conversation">

          <details><summary>Item and thread identifiers</summary>
            <dl><dt>Question ID</dt><dd><code>{topic.packageCode} · v{topic.packageVersion} · {topic.section} · Q{topic.questionNumber}</code></dd>
              <dt>Attempt ID</dt><dd><code>{topic.attemptId}</code></dd>
              <dt>Thread ID</dt><dd><code>{topic.conversationId}</code></dd></dl>
          </details>
        <TeacherAskMikoThread refreshRevision={revision} resourceId={topic.resourceId} candidateActorId={topic.candidateActorId} attemptId={topic.attemptId} section={topic.section} questionNumber={topic.questionNumber} initiallyOpen onReply={() => setPosted(topic.lastActivity)} savedDraft={drafts?.get(topic.conversationId)} onDraft={(text, key) => { if (text) drafts?.set(topic.conversationId, {text, id:key}); else drafts?.delete(topic.conversationId); }} />
        <button type="button" className="ptc-invite-button" onClick={() => { toggle(false); origin.current?.focus({preventScroll:true}); }}>Close thread</button>
      </article>}
    </div>
  </li>;
}
