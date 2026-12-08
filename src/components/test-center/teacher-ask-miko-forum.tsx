"use client";

import { useEffect, useRef, useState } from "react";
import type { TeacherAskMikoTopic } from "@protefl/adapters/postgres-diagnostic";
import { TeacherAskMikoThread } from "./teacher-ask-miko-thread";

const sectionLabels = { listening: "Listening", structure: "Structure", reading: "Reading" };
const speakerLabels = { learner: "Learner", teacher: "Teacher", ask_miko: "Miko" };

export function TeacherAskMikoForum() {
  const [opened, setOpened] = useState(false);
  const [order, setOrder] = useState<"latest" | "oldest">("latest");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<TeacherAskMikoTopic | null>(null);
  const threadHeading = useRef<HTMLHeadingElement>(null);
  const threadOrigin = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (selected && opened) threadHeading.current?.focus();
  }, [selected, opened]);

  function closeThread() {
    setSelected(null);
    const origin = threadOrigin.current;
    if (origin?.isConnected) origin.focus();
    else document.getElementById("ptc-forum-title")?.focus();
  }

  const [result, setResult] = useState<{ key: string; topics: TeacherAskMikoTopic[]; hasNext: boolean; failed: boolean } | null>(null);
  const key = `${order}:${page}:${revision}`;
  const visible = result?.key === key ? result : null;

  useEffect(() => {
    if (!opened) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ view: "topics", order, page: String(page) });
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
  }, [key, opened, order, page]);

  return <section className="ptc-ask-miko-forum" aria-labelledby="ptc-forum-title">
    <header className="ptc-desk-heading">
      <div><h2 id="ptc-forum-title" tabIndex={-1}>Ask Miko threads</h2><p>Follow your learners’ questions about individual test items.</p></div>
      <button type="button" className="ptc-invite-button" aria-controls="ptc-forum-content" aria-expanded={opened} onClick={() => setOpened(open => !open)}>{opened ? "Hide threads" : "Show threads"}</button>
    </header>
    <div id="ptc-forum-content" hidden={!opened}>
      <div className="ptc-forum-toolbar">
        <label>Sort by activity <select value={order} onChange={event => {
          setOrder(event.target.value === "oldest" ? "oldest" : "latest");
          setPage(1);
        }}><option value="latest">Latest first</option><option value="oldest">Oldest first</option></select></label>
        <button type="button" className="ptc-invite-button" onClick={() => setRevision(value => value + 1)}>Refresh</button>
      </div>
      {!visible && <p role="status">Loading threads…</p>}
      {visible?.failed && <p role="alert">Threads could not be loaded. Try Refresh.</p>}
      {visible && !visible.failed && visible.topics.length === 0 && <p>No question threads on this page.</p>}
      <div id="ptc-forum-thread">
        {selected && <article className="ptc-forum-conversation" key={selected.conversationId} aria-label="Selected thread">
          <header><div><p className="ptc-forum-item">{sectionLabels[selected.section]} · Question {selected.questionNumber}</p>
            <h3 tabIndex={-1} ref={threadHeading}>{selected.candidateName}</h3>
            <p>{selected.packageTitle} · Version {selected.packageVersion} · Attempt {selected.attemptNumber}</p></div>
            <button type="button" className="ptc-invite-button" onClick={closeThread}>Close thread</button>
          </header>
          <details><summary>Item and thread identifiers</summary>
            <dl><dt>Question ID</dt><dd><code>{selected.packageCode} · v{selected.packageVersion} · {selected.section} · Q{selected.questionNumber}</code></dd>
              <dt>Attempt ID</dt><dd><code>{selected.attemptId}</code></dd>
              <dt>Thread ID</dt><dd><code>{selected.conversationId}</code></dd></dl>
          </details>
          <TeacherAskMikoThread resourceId={selected.resourceId} candidateActorId={selected.candidateActorId} attemptId={selected.attemptId} section={selected.section} questionNumber={selected.questionNumber} initiallyOpen onReply={() => setRevision(value => value + 1)} />
        </article>}
      </div>
      {visible?.topics.length ? <ul className="ptc-forum-topics">{visible.topics.map(topic =>
        <li key={topic.conversationId}>
          <div><p className="ptc-forum-item">{sectionLabels[topic.section]} · Question {topic.questionNumber}</p>
            <h3>{topic.packageTitle}</h3>
            <p>{topic.candidateName} · Attempt {topic.attemptNumber} · Version {topic.packageVersion}</p>
          </div>
          <div className="ptc-forum-activity"><span>{speakerLabels[topic.lastRole]} last posted</span><time dateTime={topic.lastActivity}>{new Date(topic.lastActivity).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</time></div>
          <button type="button" className="ptc-invite-button" aria-expanded={selected?.conversationId === topic.conversationId} aria-controls="ptc-forum-thread" onClick={event => { if (selected?.conversationId === topic.conversationId) { closeThread(); return; } threadOrigin.current = event.currentTarget; setSelected(topic); }}>{selected?.conversationId === topic.conversationId ? "Close thread" : "Open thread"}</button>
        </li>)}</ul> : null}
      <nav className="ptc-forum-pages" aria-label="Thread pages">
        <button type="button" className="ptc-invite-button" disabled={page === 1 || !visible} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page}</span>
        <button type="button" className="ptc-invite-button" disabled={!visible?.hasNext} onClick={() => setPage(value => value + 1)}>Next</button>
      </nav>
    </div>
  </section>;
}
