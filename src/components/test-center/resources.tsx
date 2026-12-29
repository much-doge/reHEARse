"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { TestCenterResource } from "@protefl/adapters/postgres-resources";
import type { AssignmentDetails, listAssignmentSuggestions, listManagedInvites } from "@protefl/adapters/postgres-resources";
import { TeacherAskMikoForum } from "./teacher-ask-miko-forum";
import { TeacherAskMikoThread } from "./teacher-ask-miko-thread";
import { candidateProgressLabel } from "./candidate-score";

export function ResourceClaim({ onClaimed }: { onClaimed: () => void | Promise<void> }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/test-center/resources", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      if (!response.ok) throw new Error(response.status === 429 ? "rate_limited" : "invite_unavailable");
      setCode("");
      await onClaimed();
      setMessage("Access confirmed. Your assigned resource is listed below.");
    } catch (error) {
      setMessage(error instanceof Error && error.message === "rate_limited"
        ? "Too many attempts. Wait a little before trying again."
        : "This access code may be expired, revoked, or already used by another account. If you claimed it before, sign in to that same account and reopen your assigned resource.");
    } finally { setBusy(false); }
  }
  return <form className="ptc-resource-claim" onSubmit={submit}>
    <label htmlFor="resource-code">Have an access code from your teacher?</label>
    <div><input id="resource-code" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" required maxLength={80} />
      <button type="submit" disabled={busy}>{busy ? "Checking…" : "Add access"}</button></div>
    {message && <p role="status">{message}</p>}
  </form>;
}

export function AssignedResources({ resources, canManage }: { resources: TestCenterResource[]; canManage: boolean }) {
  const [items, setItems] = useState(resources);
  return <main className="ptc-resources-shell">
    <header className="ptc-resources-header"><Link href="/dashboard">← Dashboard</Link><strong>TOEFL-like Test Center</strong>
      {canManage && <><Link href="/test-center/teaching">Teacher workspace</Link><Link href="/test-center/attempts">Attempt history</Link><Link href="/test-center/scores">Score administration</Link></>}</header>
    <section className="ptc-resources-intro"><p className="eyebrow">{canManage ? "COURSE RESOURCE OVERVIEW" : "YOUR COURSE MATERIALS"}</p><h1>{canManage ? "Resources assigned to candidates" : "My assigned resources"}</h1>
      <p>{canManage ? "Review resources assigned to candidates and update visibility or access from the controls." : "Resources become available here when your teacher assigns access to your account."}</p></section>
    {!canManage && <ResourceClaim onClaimed={async () => {
      const response = await fetch("/api/test-center/resources", { cache: "no-store" });
      if (response.ok) { const data = await response.json() as { resources: TestCenterResource[] }; setItems(data.resources); }
    }} />}
    <section className="ptc-resource-list" aria-live="polite">
      {items.length ? items.map((resource) => <article className="ptc-assigned-resource-card" key={`${resource.id}:${resource.assignmentId}`}>
        <div><span className="eyebrow">{resource.kind === "listening_form" ? "LISTENING PILOT" : "DIAGNOSTIC PACKAGE"} · VERSION {resource.version}</span>
          <h2>{resource.assignmentTitle}</h2>{resource.assignmentTitle !== resource.title && <p>{resource.title}</p>}<p>{canManage ? "This resource is assigned to your account." : resource.hasAttempt ? "Your previous attempt is available to continue or review." : `Assigned scope: ${resource.deliveryScope === "full" ? "Full diagnostic" : resource.deliveryScope === "structure" ? "Structure and Written Expression" : resource.deliveryScope[0].toUpperCase() + resource.deliveryScope.slice(1)}`}</p></div>
        {resource.kind === "listening_form" && <Link className="ptc-resource-open" href="/test-center/listening/2000-10">Open resource →</Link>}
        {resource.kind === "diagnostic_package" && <Link className="ptc-resource-open" href={`/test-center/diagnostic/${encodeURIComponent(resource.code)}?assignment=${encodeURIComponent(resource.assignmentId)}`}>Open diagnostic →</Link>}
      </article>) : <div className="ptc-resource-empty"><h2>No resources assigned yet</h2><p>When your teacher shares an access code, enter it above. Assigned resources will appear here.</p></div>}
    </section>
  </main>;
}

type DeliveryScope = "full" | "listening" | "structure" | "reading";
type AssignmentSettings = {
  listeningMode: "autoplay" | "question_click";
  showListeningQuestionText: boolean;
  deliveryScope: DeliveryScope;
  inviteKind: "private" | "classroom";
};
const defaultAssignmentSettings: AssignmentSettings = {
  listeningMode: "autoplay",
  showListeningQuestionText: true,
  deliveryScope: "full",
  inviteKind: "private",
};
type ReviewItem = { section: string; question: number; selected: string | null; correctAnswer?: string; correct?: boolean; answeredAt?: string };
type AttemptResult = {
  total?: { correct: number; incorrect: number; omitted: number; questions: number };
  sections?: Record<string, { correct: number; incorrect: number; omitted: number; total: number }>;
  summary?: { correct: number; incorrect: number; omitted: number; total: number };
  review?: ReviewItem[];
};
type AttemptHistory = {
  id: string; number: number; status: string; scope: string; deliveryScope: DeliveryScope; effectiveResult?: AttemptResult | null;
  createdAt: string; completedAt: string | null; archivedAt: string | null; result: AttemptResult | null;
  answeredQuestions?: Array<{ section: string; question: number; selected: string; answeredAt: string }>;
  retakes: Array<{ id: string; section: string; number: number; status: string; teacherIssuedRestart?: boolean; createdAt: string; completedAt: string | null; archivedAt: string | null; result: AttemptResult | null }>;
};
export type ManagedCandidate = { assignmentId: string; actorId: string; name: string; email: string; assignmentTitle: string; deliveryScope: DeliveryScope; attempts: AttemptHistory[]; latestCompletedAttempt?: AttemptHistory | null; canResetPassword: boolean; attemptCount: number; retakeCount: number; answeredCount: number; historyLoaded: boolean };
type ManagedResource = { id: string; code: string; version: number; kind: string; title: string; status: string; createdAt: string; tags: string[]; assignedCount: number; candidates?: ManagedCandidate[] };
type TeacherQuestionAnalytics = {
  completedAttempts: number;
  hasQuestionReview: boolean;
  sections: Record<"listening" | "structure" | "reading", {
    questions: number;
    correct: number;
    incorrect: number;
    omitted: number;
    rows: Array<{ question: number; seen: number; correct: number; incorrect: number; omitted: number; choices: Record<"A" | "B" | "C" | "D", number>; source?: { candidateActorId: string; attemptId: string } }>;
  }>;
};

function resultLabel(result: AttemptResult | null) {
  const correct = result?.total?.correct ?? result?.summary?.correct;
  const total = result?.total?.questions ?? result?.summary?.total;
  return correct === undefined || total === undefined ? null : `${correct} / ${total} correct`;
}

export function MissedQuestions({ result, resourceId, candidateActorId, attemptId }: { result: AttemptResult | null; resourceId: string; candidateActorId: string; attemptId: string }) {
  const missed = result?.review?.filter((item) => !item.correct) ?? [];
  if (!result) return <p className="ptc-review-empty">No completed result is recorded for this attempt.</p>;
  if (!missed.length) return <p className="ptc-review-empty">No missed questions in this attempt.</p>;
  return <div className="ptc-missed-sections" aria-label="Missed question review">
    {(["listening", "structure", "reading"] as const).map((section) => {
      const sectionItems = missed.filter((item) => item.section === section);
      if (!sectionItems.length) return null;
      const title = section === "structure" ? "Structure and Written Expression" : section === "listening" ? "Listening Comprehension" : "Reading Comprehension";
      return <section className="ptc-missed-section" key={section}>
        <h4>{title}<span>{sectionItems.length} missed</span></h4>
        <div className="ptc-missed-list">{sectionItems.map((item) => <TeacherQuestionReveal key={`${item.section}-${item.question}`} item={item} resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} />)}</div>
      </section>;
    })}
  </div>;
}

type TeacherQuestionPayload = {
  section: string;
  part?: string;
  question: ReviewItem;
  item: { prompt?: string; exactTokenSpacing?: boolean; options: Record<string, string>; part?: string; tokens?: Array<{ text: string; choice?: string }> };
  passage?: { questions: [number, number]; lines: Array<{ text: string; line: number | null; paragraphStart: boolean }> };
  audio?: { groupId: string; groupType: "question" | "conversation" | "talk"; contextStartMs: number; contextEndMs: number; questionStartMs: number; questionEndMs: number };
  transcript?: {
    groupType: "question" | "conversation" | "talk";
    questions: [number, number];
    segments: Array<{ speaker: string; text: string }>;
    questionCue: string;
    source: { kind: string; label: string; note: string; location?: string; url?: string };
  };
};

type ClippyHint = { text: string };

type TeacherHighlightSegment = {
  text: string;
  line?: number | null;
  paragraphStart?: boolean;
  className?: string;
  block?: boolean;
};

type TeacherHighlightRange = { start: number; end: number };

function TeacherHighlightSurface({ segments, heading, className = "" }: { segments: TeacherHighlightSegment[]; heading?: React.ReactNode; className?: string }) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [ranges, setRanges] = useState<TeacherHighlightRange[]>([]);
  const [selection, setSelection] = useState<TeacherHighlightRange | null>(null);

  function textNodes() {
    const surface = surfaceRef.current;
    if (!surface) return [];
    const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    let node = walker.nextNode();
    while (node) {
      if ((node.parentElement?.closest("[data-teacher-highlight-text]") ?? null) !== null) nodes.push(node as Text);
      node = walker.nextNode();
    }
    return nodes;
  }

  function pointOffset(node: Node, offset: number) {
    const nodes = textNodes();
    let total = 0;
    for (const textNode of nodes) {
      if (textNode === node) return total + Math.min(offset, textNode.data.length);
      total += textNode.data.length;
    }
    return null;
  }

  function captureSelection() {
    const surface = surfaceRef.current;
    const browserSelection = window.getSelection();
    if (!surface || !browserSelection || browserSelection.rangeCount === 0 || browserSelection.isCollapsed) return;
    const range = browserSelection.getRangeAt(0);
    if (!surface.contains(range.commonAncestorContainer)) return;
    const start = pointOffset(range.startContainer, range.startOffset);
    const end = pointOffset(range.endContainer, range.endOffset);
    if (start === null || end === null || end <= start) return;
    setSelection({ start, end });
  }

  function addSelection() {
    if (!selection) return;
    setRanges((current) => mergeHighlightRanges([...current, selection]));
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }

  const textLengthBefore = (index: number) => segments.slice(0, index).reduce((length, segment) => length + segment.text.length, 0);
  return <article className={`ptc-teacher-highlight-surface ${className}`.trim()}>
    {heading && <header>{heading}</header>}
    <div className="ptc-teacher-highlight-toolbar" role="toolbar" aria-label="Teacher text highlighting">
      <span>{selection ? "Text selected" : ranges.length ? `${ranges.length} highlight${ranges.length === 1 ? "" : "s"}` : "Select text to highlight"}</span>
      <button type="button" disabled={!selection} onMouseDown={(event) => event.preventDefault()} onClick={addSelection}>Highlight selection</button>
      <button type="button" className="secondary" disabled={!ranges.length} onClick={() => setRanges([])}>Clear</button>
    </div>
    <div className="ptc-teacher-highlight-body" ref={surfaceRef} onMouseUp={captureSelection} onTouchEnd={captureSelection}>
      {segments.map((segment, index) => {
        const content = renderHighlightedText(segment.text, textLengthBefore(index), ranges);
        if (segment.block === false) return <span data-teacher-highlight-text key={index} className={segment.className}>{content}</span>;
        return <p className={`${segment.paragraphStart ? "paragraph-start " : ""}${segment.className ?? ""}`.trim()} key={index}>{segment.line !== undefined && segment.line !== null && <span className="ptc-teacher-line-number">{segment.line}</span>}<span data-teacher-highlight-text>{content}</span></p>;
      })}
    </div>
  </article>;
}

function renderHighlightedText(text: string, offset: number, ranges: TeacherHighlightRange[]) {
  const segments: React.ReactNode[] = [];
  let cursor = 0;
  const relevant = ranges.filter((range) => range.end > offset && range.start < offset + text.length).sort((left, right) => left.start - right.start);
  for (const range of relevant) {
    const start = Math.max(0, range.start - offset);
    const end = Math.min(text.length, range.end - offset);
    if (start > cursor) segments.push(text.slice(cursor, start));
    if (end > start) segments.push(<mark key={`${offset}-${start}-${end}`}>{text.slice(start, end)}</mark>);
    cursor = Math.max(cursor, end);
  }
  if (cursor < text.length) segments.push(text.slice(cursor));
  return segments;
}

function mergeHighlightRanges(ranges: TeacherHighlightRange[]) {
  return ranges.sort((left, right) => left.start - right.start).reduce<TeacherHighlightRange[]>((merged, range) => {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
    else merged.push({ ...range });
    return merged;
  }, []);
}

function TeacherAudioButton({ label, startMs, endMs, resourceId, candidateActorId, attemptId }: { label: string; startMs: number; endMs: number; resourceId: string; candidateActorId: string; attemptId: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const source = `/api/test-center/teaching/question?resourceId=${encodeURIComponent(resourceId)}&candidateActorId=${encodeURIComponent(candidateActorId)}&attemptId=${encodeURIComponent(attemptId)}`;
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => {
      if (audio.currentTime >= endMs / 1000) {
        audio.pause();
        audio.currentTime = startMs / 1000;
        setPlaying(false);
      }
    };
    const onEnded = () => setPlaying(false);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnded);
    return () => { audio.removeEventListener("timeupdate", onTime); audio.removeEventListener("ended", onEnded); };
  }, [endMs, startMs]);
  async function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) { audio.pause(); setPlaying(false); return; }
    const start = () => {
      audio.currentTime = startMs / 1000;
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    };
    if (audio.readyState >= 1) start();
    else audio.addEventListener("loadedmetadata", start, { once: true });
  }
  return <div className="ptc-teacher-audio-control">
    <button type="button" onClick={() => void toggle()}>{playing ? "Pause" : "Play"} {label}</button>
    <span>{(startMs / 1000).toFixed(1)}–{(endMs / 1000).toFixed(1)}s</span>
    <audio ref={audioRef} preload="metadata" src={source} />
  </div>;
}

function TeacherTranscript({ transcript }: { transcript: NonNullable<TeacherQuestionPayload["transcript"]> }) {
  const [open, setOpen] = useState(false);
  const range = transcript.questions[0] === transcript.questions[1]
    ? `Question ${transcript.questions[0]}`
    : `Questions ${transcript.questions[0]}–${transcript.questions[1]}`;
  const label = transcript.groupType === "conversation" ? "conversation" : transcript.groupType === "talk" ? "talk" : "exchange";
  return <section className={`ptc-teacher-transcript${open ? " is-open" : ""}`}>
    <button type="button" className="ptc-teacher-transcript-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? "Hide transcript" : "Show transcript"}<span>{label} · {range}</span></button>
    {open && <div className="ptc-teacher-transcript-body">
      <header><div><span>LISTENING TRANSCRIPT</span><strong>{label[0].toUpperCase() + label.slice(1)} · {range}</strong></div><small>{transcript.source.label}{transcript.source.location ? ` · ${transcript.source.location}` : ""}</small></header>
      <div className="ptc-teacher-transcript-lines">{transcript.segments.map((segment, index) => <p key={index}><b>{segment.speaker}</b><span>{segment.text}</span></p>)}</div>
      <div className="ptc-teacher-transcript-question"><b>Narrator · selected question</b><p>{transcript.questionCue}</p></div>
      <p className="ptc-teacher-transcript-note">{transcript.source.note}{transcript.source.url && <> <a href={transcript.source.url} target="_blank" rel="noreferrer">Source reference</a></>}</p>
    </div>}
  </section>;
}

function AskClippy({ resourceId, candidateActorId, attemptId, section, question }: { resourceId: string; candidateActorId: string; attemptId: string; section: string; question: number }) {
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<ClippyHint | null>(null);
  const [message, setMessage] = useState("");
  async function ask() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/test-center/teaching/clippy", {
        method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId, candidateActorId, attemptId, section, question }),
      });
      const data = await response.json() as { state?: "wrong" | "omitted" | "correct"; hint?: ClippyHint };
      if (!response.ok) throw new Error("unavailable");
      if (data.state === "correct") { setHint(null); setMessage("This response is already correct; no corrective hint is needed."); return; }
      if (!data.hint) throw new Error("unavailable");
      setHint(data.hint);
    } catch { setHint(null); setMessage("Clippy could not prepare safe guidance. Try again."); }
    finally { setBusy(false); }
  }
  return <section className="ptc-clippy" aria-label="Ask Clippy teaching guidance">
    <div className="ptc-clippy-intro"><div><span>TEACHER PILOT</span><strong>Ask Clippy</strong><p>Get a show-don’t-tell teaching hint without revealing the answer.</p></div><button type="button" onClick={() => void ask()} disabled={busy}>{busy ? "Thinking…" : hint ? "Ask again" : "Ask Clippy"}</button></div>
    {hint && <div className="ptc-clippy-hint" role="status" lang="id"><p>{hint.text}</p></div>}
    {message && <p className="ptc-clippy-message" role="status">{message}</p>}
  </section>;
}

function TeacherQuestionReveal({ item, resourceId, candidateActorId, attemptId }: { item: ReviewItem; resourceId: string; candidateActorId: string; attemptId: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payload, setPayload] = useState<TeacherQuestionPayload | null>(null);
  const [failed, setFailed] = useState(false);
  async function reveal() {
    if (!open && !payload && !busy) {
      setBusy(true); setFailed(false);
      try {
        const response = await fetch("/api/test-center/teaching/question", {
          method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId, candidateActorId, attemptId, section: item.section, question: item.question }),
        });
        const data = await response.json() as { item?: TeacherQuestionPayload };
        if (!response.ok || !data.item) throw new Error("question_unavailable");
        setPayload(data.item); setOpen(true);
      } catch { setFailed(true); }
      finally { setBusy(false); }
    } else setOpen(!open);
  }
  const groupedTokens = payload?.item.tokens?.reduce<Array<{ text: string; choice?: string }>>((groups, token) => {
    const previous = groups.at(-1);
    if (previous && previous.choice === token.choice) previous.text += (payload?.item.exactTokenSpacing ? "" : " ") + token.text;
    else groups.push({ ...token });
    return groups;
  }, []);
  return <article className={`ptc-missed-item${open ? " is-open" : ""}`}>
    <button className="ptc-missed-trigger" aria-expanded={open} onClick={() => void reveal()} disabled={busy}>
      <strong>{item.section} · Q{item.question}</strong><span>Response: <b>{item.selected ?? "Omitted"}</b></span><span>Key: <b>{item.correctAnswer ?? "—"}</b></span><small>{busy ? "Loading…" : failed ? "Could not load · click to retry" : open ? "Hide question −" : "Reveal question +"}</small>
    </button>
    {open && payload && <div className="ptc-teacher-question">
      {payload.audio && <div className="ptc-teacher-audio-controls" aria-label="Listening audio review">
        {payload.audio.groupType === "question" ? <TeacherAudioButton label="question" startMs={payload.audio.questionStartMs} endMs={payload.audio.questionEndMs} resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} /> : <>
          <TeacherAudioButton label={payload.audio.groupType === "conversation" ? "dialogue" : "talk"} startMs={payload.audio.contextStartMs} endMs={payload.audio.contextEndMs} resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} />
          <TeacherAudioButton label="question" startMs={payload.audio.questionStartMs} endMs={payload.audio.questionEndMs} resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} />
        </>}
      </div>}
      {payload.transcript && <TeacherTranscript transcript={payload.transcript} />}
      {payload.passage && <TeacherHighlightSurface className="ptc-teacher-passage" heading={<>PASSAGE · Questions {payload.passage.questions[0]}–{payload.passage.questions[1]}</>} segments={payload.passage.lines} />}
      <div className="ptc-teacher-question-card">
        <header><span>{item.section === "structure" ? `PART ${payload.part === "completion" ? "A · SENTENCE COMPLETION" : "B · ERROR IDENTIFICATION"}` : item.section === "listening" ? `PART ${payload.item.part ?? ""} · LISTENING` : "READING COMPREHENSION"}</span><b>Question {item.question}</b></header>
        {groupedTokens ? <TeacherHighlightSurface className="ptc-teacher-inline-highlight" segments={groupedTokens.map((token, index) => ({ text: token.text + (index < groupedTokens.length - 1 && !payload.item.exactTokenSpacing ? " " : ""), className: token.choice ? "ptc-teacher-underlined-token" : "", block: false }))} /> : <TeacherHighlightSurface className="ptc-teacher-inline-highlight" segments={[{ text: payload.item.prompt?.replace("_____", "________") ?? "", block: false }]} />}
        <div className="ptc-teacher-options">{(["A", "B", "C", "D"] as const).map((choice) => <div className={choice === payload.question.correctAnswer ? "is-key" : choice === payload.question.selected ? "is-response" : ""} key={choice}><b>{choice}</b><span>{payload.item.options[choice]}</span></div>)}</div>
      </div>
      <AskClippy resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} section={item.section} question={item.question} />
      {!item.correct && <TeacherAskMikoThread resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attemptId} section={item.section as "listening" | "structure" | "reading"} questionNumber={item.question} />}
    </div>}
  </article>;
}

function CohortQuestionRow({ section, row, resourceId, revealAnswers, onRevealAnswersChange }: { section: "listening" | "structure" | "reading"; row: { question: number; seen: number; correct: number; incorrect: number; omitted: number; choices: Record<"A" | "B" | "C" | "D", number>; source?: { candidateActorId: string; attemptId: string } }; resourceId: string; revealAnswers: boolean; onRevealAnswersChange: (value: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payload, setPayload] = useState<TeacherQuestionPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const canReveal = Boolean(row.seen && row.source);
  const answered = row.choices.A + row.choices.B + row.choices.C + row.choices.D;
  async function reveal() {
    if (!canReveal || !row.source) return;
    if (open) { setOpen(false); return; }
    if (!payload && !busy) {
      setBusy(true); setFailed(false);
      try {
        const response = await fetch("/api/test-center/teaching/question", {
          method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId, candidateActorId: row.source.candidateActorId, attemptId: row.source.attemptId, section, question: row.question }),
        });
        const data = await response.json() as { item?: TeacherQuestionPayload };
        if (!response.ok || !data.item) throw new Error("question_unavailable");
        setPayload(data.item); setOpen(true);
      } catch { setFailed(true); }
      finally { setBusy(false); }
    } else setOpen(true);
  }
  const groupedTokens = payload?.item.tokens?.reduce<Array<{ text: string; choice?: string }>>((groups, token) => {
    const previous = groups.at(-1);
    if (previous && previous.choice === token.choice) previous.text += (payload?.item.exactTokenSpacing ? "" : " ") + token.text;
    else groups.push({ ...token });
    return groups;
  }, []);
  const title = section === "structure" ? "Structure and Written Expression" : section === "listening" ? "Listening Comprehension" : "Reading Comprehension";
  return <>
    <tr className={`${row.seen ? "has-data" : "no-data"}${open ? " is-open" : ""}`}>
      <th scope="row">{canReveal ? <button type="button" className="ptc-question-row-trigger" onClick={() => void reveal()} disabled={busy}>{row.question}</button> : row.question}</th>
      <td>{row.seen || "—"}</td><td>{revealAnswers && row.seen ? row.correct : "—"}</td><td>{revealAnswers && row.seen ? row.incorrect : "—"}</td><td>{row.seen ? row.omitted : "—"}</td>
      <td>{row.seen && row.choices.A ? row.choices.A : "—"}</td><td>{row.seen && row.choices.B ? row.choices.B : "—"}</td><td>{row.seen && row.choices.C ? row.choices.C : "—"}</td><td>{row.seen && row.choices.D ? row.choices.D : "—"}</td>
    </tr>
    {open && payload && <tr className="ptc-question-detail-row"><td colSpan={9}><div className="ptc-question-detail-card" role="dialog" aria-label={`${title} question ${row.question}`}>
      <header className="ptc-question-detail-header"><div><span className="eyebrow">{title.toUpperCase()} · QUESTION {row.question}</span><h4>Rendered question review</h4></div><div className="ptc-question-detail-actions"><label className="ptc-question-key-toggle"><input type="checkbox" checked={revealAnswers} onChange={(event) => onRevealAnswersChange(event.target.checked)} /> Reveal key &amp; correctness</label><button type="button" className="ptc-question-detail-close" onClick={() => setOpen(false)}>Close</button></div></header>
        <div className="ptc-question-detail-grid">
        <div className="ptc-question-detail-content">
          {payload.audio && <div className="ptc-teacher-audio-controls" aria-label="Listening audio review">{payload.audio.groupType === "question" ? <TeacherAudioButton label="question" startMs={payload.audio.questionStartMs} endMs={payload.audio.questionEndMs} resourceId={resourceId} candidateActorId={row.source!.candidateActorId} attemptId={row.source!.attemptId} /> : <><TeacherAudioButton label={payload.audio.groupType === "conversation" ? "dialogue" : "talk"} startMs={payload.audio.contextStartMs} endMs={payload.audio.contextEndMs} resourceId={resourceId} candidateActorId={row.source!.candidateActorId} attemptId={row.source!.attemptId} /><TeacherAudioButton label="question" startMs={payload.audio.questionStartMs} endMs={payload.audio.questionEndMs} resourceId={resourceId} candidateActorId={row.source!.candidateActorId} attemptId={row.source!.attemptId} /></>}</div>}
          {payload.transcript && <TeacherTranscript transcript={payload.transcript} />}
          {payload.passage && <TeacherHighlightSurface className="ptc-teacher-passage" heading={<>PASSAGE · Questions {payload.passage.questions[0]}–{payload.passage.questions[1]}</>} segments={payload.passage.lines} />}
          <div className="ptc-teacher-question-card"><header><span>{section === "structure" ? `PART ${payload.part === "completion" ? "A · SENTENCE COMPLETION" : "B · ERROR IDENTIFICATION"}` : section === "listening" ? `PART ${payload.item.part ?? ""} · LISTENING` : "READING COMPREHENSION"}</span><b>Question {row.question}</b></header>{groupedTokens ? <TeacherHighlightSurface className="ptc-teacher-inline-highlight" segments={groupedTokens.map((token, index) => ({ text: token.text + (index < groupedTokens.length - 1 && !payload.item.exactTokenSpacing ? " " : ""), className: token.choice ? "ptc-teacher-underlined-token" : "", block: false }))} /> : <TeacherHighlightSurface className="ptc-teacher-inline-highlight" segments={[{ text: payload.item.prompt?.replace("_____", "________") ?? "", block: false }]} />}<div className="ptc-teacher-options">{(["A", "B", "C", "D"] as const).map((choice) => <div className={revealAnswers && choice === payload.question.correctAnswer ? "is-key" : ""} key={choice}><b>{choice}</b><span>{payload.item.options[choice]}</span></div>)}</div></div>
          <AskClippy resourceId={resourceId} candidateActorId={row.source!.candidateActorId} attemptId={row.source!.attemptId} section={section} question={row.question} />
        </div>
        <aside className="ptc-question-distribution"><p className="eyebrow">COHORT ANSWERS</p><h5>How learners answered</h5><p className="ptc-question-distribution-note">Percentages use answered responses for this question. Omitted responses are shown separately.</p>{(["A", "B", "C", "D"] as const).map((choice) => { const count = row.choices[choice]; const percentage = answered ? Math.round((count / answered) * 100) : 0; return <div className="ptc-choice-distribution" key={choice}><div><strong>{choice}</strong><span>{percentage}% · {count} response{count === 1 ? "" : "s"}</span></div><div className="ptc-choice-bar"><span style={{ width: `${percentage}%` }} /></div></div>; })}<div className="ptc-omitted-distribution"><strong>{row.omitted}</strong><span>omitted · {row.seen ? Math.round((row.omitted / row.seen) * 100) : 0}% of attempts</span></div>{revealAnswers ? <div className="ptc-question-outcome"><strong>{row.correct} correct · {row.incorrect} wrong</strong><span>{row.seen} recorded attempt{row.seen === 1 ? "" : "s"}</span></div> : <p className="ptc-question-key-hidden">Correctness hidden for explanation mode.</p>}</aside>
      </div>
    </div></td></tr>}
    {failed && <tr className="ptc-question-detail-row"><td colSpan={9}><p className="ptc-question-detail-error">The rendered question could not be loaded. Click Q{row.question} to retry.</p></td></tr>}
  </>;
}

export function AnsweredQuestions({ attempt, resourceId, candidateActorId }: { attempt: AttemptHistory; resourceId: string; candidateActorId: string }) {
  const fromEvents = attempt.answeredQuestions ?? [];
  const fromResult = (attempt.result?.review ?? []).filter((item) => item.selected).map((item) => ({ section: item.section, question: item.question, selected: item.selected as string, answeredAt: "" }));
  const answers = fromEvents.length ? fromEvents : fromResult;
  if (!answers.length) return <p className="ptc-review-empty">No submitted answers yet.</p>;
  return <div className="ptc-answered-sections" aria-label="Submitted answer review">
    {(["listening", "structure", "reading"] as const).map((section) => {
      const sectionItems = answers.filter((item) => item.section === section);
      if (!sectionItems.length) return null;
      return <section className="ptc-answered-section" key={section}>
        <h4>{section === "structure" ? "Structure and Written Expression" : section[0].toUpperCase() + section.slice(1)}<span>{sectionItems.length} answered</span></h4>
        <div className="ptc-missed-list">{sectionItems.map((item) => <TeacherQuestionReveal key={`${section}-${item.question}`} item={{ section, question: item.question, selected: item.selected }} resourceId={resourceId} candidateActorId={candidateActorId} attemptId={attempt.id} />)}</div>
      </section>;
    })}
  </div>;
}

export function AttemptResultSummary({ result }: { result: AttemptResult | null }) {
  if (!result) return null;
  const sections = Object.entries(result.sections ?? {});
  return <>
    {result.total && <p className="ptc-attempt-total">{resultLabel(result)} <span>· {result.total.incorrect} incorrect · {result.total.omitted} omitted</span></p>}
    {result.summary && !result.total && <p className="ptc-attempt-total">{resultLabel(result)} <span>· {result.summary.incorrect} incorrect · {result.summary.omitted} omitted</span></p>}
    {sections.length > 0 && <div className="ptc-section-stats">{sections.map(([name, value]) => <span key={name}><b>{name}</b>{value.correct}/{value.total}<small>{value.incorrect} wrong · {value.omitted} omitted</small></span>)}</div>}
  </>;
}

function effectiveAttemptResult(attempt: AttemptHistory) {
  return attempt.effectiveResult ?? attempt.result;
}

function QuestionAnalytics({ resourceId, assignmentIds }: { resourceId: string; assignmentIds: string[] }) {
  const [analytics, setAnalytics] = useState<TeacherQuestionAnalytics | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});
  const assignmentKey = assignmentIds.join(",");
  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/test-center/teaching", {
      method: "POST", cache: "no-store", signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "question_analytics", resourceId, assignmentIds: assignmentKey.split(",").filter(Boolean) }),
    }).then(async (response) => {
      const data = await response.json() as { analytics?: TeacherQuestionAnalytics };
      if (!response.ok || !data.analytics) throw new Error("analytics_unavailable");
      setAnalytics(data.analytics); setState("ready");
    }).catch((error) => {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setAnalytics(null); setState("error");
    });
    return () => controller.abort();
  }, [assignmentKey, resourceId]);

  if (state === "loading") return <section className="ptc-question-analytics" aria-label="Question-level response analytics"><div className="ptc-question-analytics-heading"><div><p className="eyebrow">QUESTION DETAIL</p><h6>Per-question response distribution</h6></div><span>Loading filtered cohort…</span></div><p className="ptc-response-empty">Calculating question-level results without loading every learner history.</p></section>;
  if (state === "error") return <section className="ptc-question-analytics" aria-label="Question-level response analytics"><div className="ptc-question-analytics-heading"><div><p className="eyebrow">QUESTION DETAIL</p><h6>Per-question response distribution</h6></div></div><p className="ptc-response-empty">Question-level analytics could not be loaded for this filtered cohort. Try refreshing the assignment.</p></section>;
  if (!analytics) return null;
  return <section className="ptc-question-analytics" aria-label="Question-level response analytics">
    <div className="ptc-question-analytics-heading"><div><p className="eyebrow">QUESTION DETAIL</p><h6>Per-question response distribution</h6></div><span>{analytics.completedAttempts ? `${analytics.completedAttempts} completed result${analytics.completedAttempts === 1 ? "" : "s"} in this view` : "No completed results in this view"}</span></div>
    {!analytics.hasQuestionReview ? <p className="ptc-response-empty">No question-level review is available in the completed result records for this filtered cohort.</p> : <div className="ptc-question-analytics-sections">{(["listening", "structure", "reading"] as const).map((section) => {
      const value = analytics.sections[section];
      const rows = value.rows;
      const title = section === "structure" ? "Structure and Written Expression" : section === "listening" ? "Listening Comprehension" : "Reading Comprehension";
      return <details className="ptc-question-analytics-section" key={section}>
        <summary><span><strong>{title}</strong><small>{value.questions} questions · {value.correct} correct · {value.incorrect} incorrect · {value.omitted} omitted</small></span><b>Show questions</b></summary>
        <div className="ptc-question-table-wrap"><table className="ptc-question-table"><caption>{title}: select a numbered row to open the rendered item and cohort answer percentages</caption><thead><tr><th scope="col">Q</th><th scope="col">Seen</th><th scope="col">Correct</th><th scope="col">Wrong</th><th scope="col">Omitted</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th><th scope="col">D</th></tr></thead><tbody>{rows.map((row) => { const key = `${section}:${row.question}`; return <CohortQuestionRow key={`${section}-${row.question}`} section={section} row={row} resourceId={resourceId} revealAnswers={Boolean(revealedQuestions[key])} onRevealAnswersChange={(value) => setRevealedQuestions((current) => ({ ...current, [key]: value }))} />; })}</tbody></table></div>
      </details>;
    })}</div>}
  </section>;
}

function CohortSnapshot({ resourceId, candidates }: { resourceId: string; candidates: ManagedCandidate[] }) {
  const latest = candidates.map((candidate) => candidate.attempts.filter((attempt) => !attempt.archivedAt).at(-1)).filter(Boolean) as AttemptHistory[];
  const completed = latest.filter((attempt) => attempt.status === "completed").length;
  const inProgress = latest.filter((attempt) => attempt.status === "in_progress").length;
  const answered = candidates.reduce((total, candidate) => total + candidate.answeredCount, 0);
  const retakes = candidates.reduce((total, candidate) => total + candidate.retakeCount, 0);
  const completedResults = candidates.map((candidate) => candidate.latestCompletedAttempt ?? candidate.attempts.filter((attempt) => !attempt.archivedAt && attempt.status === "completed").at(-1)).filter((attempt): attempt is AttemptHistory => Boolean(attempt)).map(effectiveAttemptResult).filter((result): result is AttemptResult => Boolean(result));
  const responseTotals = completedResults.reduce((totals, result) => {
    const summary = result.total ?? result.summary;
    if (summary) {
      totals.correct += summary.correct;
      totals.incorrect += summary.incorrect;
      totals.omitted += summary.omitted;
      totals.questions += "questions" in summary ? summary.questions : summary.total;
    }
    Object.entries(result.sections ?? {}).forEach(([section, value]) => {
      const current = totals.sections[section] ?? { correct: 0, incorrect: 0, omitted: 0, questions: 0 };
      current.correct += value.correct;
      current.incorrect += value.incorrect;
      current.omitted += value.omitted;
      current.questions += value.total;
      totals.sections[section] = current;
    });
    return totals;
  }, { correct: 0, incorrect: 0, omitted: 0, questions: 0, sections: {} as Record<string, { correct: number; incorrect: number; omitted: number; questions: number }> });
  const answeredResponses = responseTotals.correct + responseTotals.incorrect;
  const correctRate = answeredResponses ? Math.round((responseTotals.correct / answeredResponses) * 100) : 0;
  const completion = candidates.length ? Math.round((completed / candidates.length) * 100) : 0;
  return <section className="ptc-cohort-snapshot" aria-label="Cohort progress summary">
    <div className="ptc-cohort-snapshot-heading"><div><p className="eyebrow">COHORT SNAPSHOT</p><h4>Progress at a glance</h4><p className="ptc-cohort-caption">This view follows the learners currently shown below. Results use each learner’s latest non-archived attempt.</p></div><span>{candidates.length} {candidates.length === 1 ? "learner" : "learners"}</span></div>
    <div className="ptc-cohort-metrics">
      <div><strong>{completed}</strong><span>Completed</span><small>{completion}% of this view</small></div>
      <div><strong>{inProgress}</strong><span>In progress</span><small>{candidates.length - completed - inProgress} not started</small></div>
      <div><strong>{answered.toLocaleString("en-US")}</strong><span>Answers saved</span><small>{retakes} section retakes</small></div>
      <div><strong>{completedResults.length || "—"}</strong><span>Results recorded</span><small>Completed attempts only</small></div>
    </div>
    <div className="ptc-cohort-progress" aria-label={`${completion}% completed`}><span style={{ width: `${completion}%` }} /></div>
    <section className="ptc-response-summary" aria-label="Response summary">
      <div className="ptc-response-summary-heading"><div><p className="eyebrow">RESPONSE SUMMARY</p><h5>Answer breakdown</h5></div><span>{completedResults.length ? `${answeredResponses.toLocaleString("en-US")} answered responses` : "Waiting for a completed result"}</span></div>
      <div className="ptc-response-metrics">
        <div className="is-correct"><strong>{responseTotals.correct.toLocaleString("en-US")}</strong><span>Correct</span><small>{answeredResponses ? `${correctRate}% of answered responses` : "No completed answers yet"}</small></div>
        <div className="is-incorrect"><strong>{responseTotals.incorrect.toLocaleString("en-US")}</strong><span>Incorrect</span><small>Answered, but not keyed correctly</small></div>
        <div className="is-omitted"><strong>{responseTotals.omitted.toLocaleString("en-US")}</strong><span>Omitted</span><small>Left unanswered at submission</small></div>
        <div><strong>{responseTotals.questions.toLocaleString("en-US") || "—"}</strong><span>Questions recorded</span><small>{completedResults.length ? `${completedResults.length} completed result${completedResults.length === 1 ? "" : "s"}` : "Completed attempts only"}</small></div>
      </div>
      {completedResults.length > 0 && <div className="ptc-response-sections"><h6>By section</h6><div className="ptc-response-section-grid">{(["listening", "structure", "reading"] as const).map((section) => {
        const value = responseTotals.sections[section];
        const title = section === "structure" ? "Structure" : section[0].toUpperCase() + section.slice(1);
        const sectionAnswered = value ? value.correct + value.incorrect : 0;
        const sectionRate = sectionAnswered ? Math.round((value.correct / sectionAnswered) * 100) : 0;
        return <div className="ptc-response-section" key={section}><div><strong>{title}</strong><span>{value ? `${value.correct}/${value.questions} correct` : "No result"}</span></div><div className="ptc-response-bar" aria-label={`${title}: ${sectionRate}% correct`}><span style={{ width: `${sectionRate}%` }} /></div><small>{value ? `${value.incorrect} incorrect · ${value.omitted} omitted · ${sectionRate}% of answered` : "Completed section results will appear here"}</small></div>;
      })}</div></div>}
      {completedResults.length > 0 && <QuestionAnalytics key={`${resourceId}:${candidates.map((candidate) => candidate.assignmentId).join(",")}`} resourceId={resourceId} assignmentIds={candidates.map((candidate) => candidate.assignmentId)} />}
      {!completedResults.length && <p className="ptc-response-empty">Complete a learner’s attempt to populate correct, incorrect, omitted, and section-level response totals.</p>}
    </section>
  </section>;
}

function PackageRosterLoader({ resourceId, onLoaded }: {
  resourceId: string;
  onLoaded: (resourceId: string, candidates: ManagedCandidate[]) => void;
}) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    async function load() {
      try {
        const params = new URLSearchParams({ view: "roster", resourceId });
        const response = await fetch(`/api/test-center/teaching?${params}`, { cache: "no-store", signal: request.signal });
        if (!response.ok) throw new Error();
        const { candidates } = await response.json();
        if (!Array.isArray(candidates)) throw new Error();
        if (!request.signal.aborted) onLoaded(resourceId, candidates);
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => request.abort();
  }, [resourceId, onLoaded, attempt]);
  return failed ? <p role="alert">Could not load participants. <button type="button" className="ptc-invite-button"
    onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Retry</button></p>
    : <p role="status">Loading participants…</p>;
}

export function ResourceManager({ resources: initial, focusResource, conversationAttempt }: { resources: ManagedResource[]; focusResource?: string; conversationAttempt?: string }) {
  const [resources, setResources] = useState(initial);
  const receiveRoster = useCallback((resourceId: string, candidates: ManagedCandidate[]) => {
    setResources(current => current.map(item => item.id === resourceId
      ? { ...item, candidates, assignedCount: candidates.length } : item));
  }, []);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [issuedCode, setIssuedCode] = useState<{ title: string; code: string; scope: DeliveryScope; listeningMode: "autoplay" | "question_click"; inviteKind: "private" | "classroom" } | null>(null);
  const [assignmentDetails, setAssignmentDetails] = useState<AssignmentDetails>({ cohort: "", name: "", recipient: "", info: "" });
  const [assignmentResourceId, setAssignmentResourceId] = useState("");
  const [assignmentOpen, setAssignmentOpen] = useState(true);
  const [inviteHistoryOpen, setInviteHistoryOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<Awaited<ReturnType<typeof listAssignmentSuggestions>>>();
  const [suggestionsFailed, setSuggestionsFailed] = useState(false);
  const reloadSuggestions = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/test-center/teaching?view=assignment-suggestions", { cache: "no-store", signal });
      if (!response.ok) throw new Error();
      setSuggestions((await response.json()).suggestions);
      setSuggestionsFailed(false);
    } catch {
      if (!signal?.aborted) setSuggestionsFailed(true);
    }
  }, []);
  useEffect(() => {
    if (!assignmentOpen) return;
    const request = new AbortController();
    const timer = window.setTimeout(() => void reloadSuggestions(request.signal), 0);
    return () => { window.clearTimeout(timer); request.abort(); };
  }, [assignmentOpen, reloadSuggestions]);
  const [inviteQuery, setInviteQuery] = useState("");
  const [inviteStatus, setInviteStatus] = useState("");
  const [inviteLimit, setInviteLimit] = useState(8);
  const [codeNotice, setCodeNotice] = useState("");
  async function copyInviteCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCodeNotice("Code copied.");
    } catch {
      setCodeNotice("Could not copy automatically. Select the code to copy it.");
    }
  }
  const [invites, setInvites] = useState<Awaited<ReturnType<typeof listManagedInvites>>>([]);
  const [inviteHistoryState, setInviteHistoryState] = useState("loading");
  const reloadInvites = useCallback(async () => {
    try {
      const response = await fetch("/api/test-center/teaching?view=invites", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setInvites((await response.json()).invites);
      setInviteHistoryState("ready");
    } catch {
      setInvites([]);
      setInviteHistoryState("error");
    }
  }, []);
  useEffect(() => {
    if (!inviteHistoryOpen) return;
    const timer = window.setTimeout(() => void reloadInvites(), 0);
    return () => window.clearTimeout(timer);
  }, [inviteHistoryOpen, reloadInvites]);
  const shownInvites = invites.filter(invite =>
    (!inviteStatus || invite.status === inviteStatus) &&
    [invite.title, invite.resourceTitle, invite.details?.recipient, invite.details?.info, invite.code, ...invite.claimants.map(claimant => claimant.name)]
      .some(value => value?.toLocaleLowerCase().includes(inviteQuery.trim().toLocaleLowerCase()))
  );
  const assignmentTitle = [assignmentDetails.cohort.trim(), assignmentDetails.name.trim()].filter(Boolean).join(" · ");
  const publishedResources = resources.filter(resource => resource.status === "published");
  const assignmentResource = publishedResources.find(resource => resource.id === assignmentResourceId) ?? publishedResources[0];
  const [resetCredential, setResetCredential] = useState<{ name: string; email: string; temporaryPassword: string; revokedSessions: number } | null>(null);
  const [assignmentSettings, setAssignmentSettings] = useState<Record<string, AssignmentSettings>>({});
  const [viewMode, setViewMode] = useState<"compact" | "expanded">("compact");
  const [resourceSort, setResourceSort] = useState<"newest" | "title" | "status" | "assignments" | "tags">("newest");
  const [candidateSort, setCandidateSort] = useState<"name" | "email" | "recent" | "status" | "score" | "answered" | "retakes">("name");
  const [candidateJump, setCandidateJump] = useState<{ assignmentId: string; origin: HTMLButtonElement } | null>(null);
  const candidateTargets = useMemo(() => new Map(resources.flatMap(resource =>
    (resource.candidates ?? []).map(candidate => [candidate.assignmentId, resource.id] as const)
  )), [resources]);
  const jumpReady = candidateJump && candidateTargets.has(candidateJump.assignmentId);
  useEffect(() => {
    if (!candidateJump || !jumpReady) return;
    const row = document.getElementById(`assignment-${candidateJump.assignmentId}`) as HTMLDetailsElement | null;
    if (!row) return;
    row.open = true;
    row.querySelector("summary")?.focus({ preventScroll: true });
    row.scrollIntoView({ block: "start" });
  }, [candidateJump, jumpReady]);
  const [resourceVisibility, setResourceVisibility] = useState<Record<string, boolean>>(focusResource ? { [focusResource]: true } : {});
  const [tagDrafts, setTagDrafts] = useState<Record<string, string>>(() => Object.fromEntries(initial.map((resource) => [resource.id, resource.tags.join(", ")])));
  const [candidateQueries, setCandidateQueries] = useState<Record<string, string>>({});
  const [candidateGroups, setCandidateGroups] = useState<Record<string, string>>({});
  const [hideParticipantNames, setHideParticipantNames] = useState(false);
  const [candidateHistories, setCandidateHistories] = useState<Record<string, ManagedCandidate>>({});
  const [historyBusy, setHistoryBusy] = useState<Record<string, boolean>>({});
  const [openHistoryKeys, setOpenHistoryKeys] = useState<Record<string, boolean>>({});
  const [liveReview, setLiveReview] = useState(true);
  const [historyRefreshedAt, setHistoryRefreshedAt] = useState<Record<string, string>>({});
  function settingsFor(resourceId: string) { return assignmentSettings[resourceId] ?? defaultAssignmentSettings; }
  function updateSettings(resourceId: string, patch: Partial<AssignmentSettings>) {
    setAssignmentSettings((current) => ({ ...current, [resourceId]: { ...settingsFor(resourceId), ...patch } }));
  }
  function changeViewMode(mode: "compact" | "expanded") {
    setViewMode(mode);
    setResourceVisibility({});
  }
  function toggleResource(resourceId: string, isOpen: boolean) {
    setResourceVisibility((current) => ({ ...current, [resourceId]: !isOpen }));
  }
  const loadCandidateHistory = useCallback(async (resource: ManagedResource, candidate: ManagedCandidate, force = false) => {
    const key = `${resource.id}:${candidate.assignmentId}`;
    if ((!force && candidateHistories[key]) || historyBusy[key]) return;
    setHistoryBusy((current) => ({ ...current, [key]: true }));
    try {
      const params = new URLSearchParams({ resourceId: resource.id, assignmentId: candidate.assignmentId, candidateActorId: candidate.actorId });
      const response = await fetch(`/api/test-center/teaching?${params.toString()}`, { cache: "no-store" });
      const data = await response.json() as { candidate?: ManagedCandidate; error?: string };
      if (!response.ok || !data.candidate) throw new Error("The candidate history could not be loaded.");
      setCandidateHistories((current) => ({ ...current, [key]: data.candidate! }));
      setHistoryRefreshedAt((current) => ({ ...current, [key]: new Date().toISOString() }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The candidate history could not be loaded.");
    } finally {
      setHistoryBusy((current) => ({ ...current, [key]: false }));
    }
  }, [candidateHistories, historyBusy]);
  useEffect(() => {
    if (!liveReview || !Object.values(openHistoryKeys).some(Boolean)) return;
    const timer = window.setInterval(() => {
      Object.entries(openHistoryKeys).filter(([, open]) => open).forEach(([key]) => {
        const separator = key.indexOf(":");
        const resourceId = key.slice(0, separator);
        const assignmentId = key.slice(separator + 1);
        const resource = resources.find((item) => item.id === resourceId);
        const candidate = resource?.candidates?.find((item) => item.assignmentId === assignmentId);
        if (resource && candidate) void loadCandidateHistory(resource, candidate, true);
      });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [liveReview, loadCandidateHistory, openHistoryKeys, resources]);
  const orderedResources = useMemo(() => resources.slice().sort((left, right) => {
    if (focusResource && left.id !== right.id && [left.id, right.id].includes(focusResource)) return left.id === focusResource ? -1 : 1;
    if (resourceSort === "title") return left.title.localeCompare(right.title, "en");
    if (resourceSort === "status") return left.status.localeCompare(right.status, "en") || right.createdAt.localeCompare(left.createdAt);
    if (resourceSort === "assignments") return right.assignedCount - left.assignedCount || right.createdAt.localeCompare(left.createdAt);
    if (resourceSort === "tags") return left.tags.join(", ").localeCompare(right.tags.join(", "), "en") || left.title.localeCompare(right.title, "en");
    return right.createdAt.localeCompare(left.createdAt);
  }), [resourceSort, resources, focusResource]);
  function orderedCandidates(candidates: NonNullable<ManagedResource["candidates"]>) {
    return candidates.slice().sort((left, right) => {
      const leftLatest = left.attempts.at(-1);
      const rightLatest = right.attempts.at(-1);
      if (candidateSort === "name") return left.name.localeCompare(right.name, "en") || left.email.localeCompare(right.email, "en");
      if (candidateSort === "email") return left.email.localeCompare(right.email, "en") || left.name.localeCompare(right.name, "en");
      if (candidateSort === "status") return (leftLatest?.status ?? "not_started").localeCompare(rightLatest?.status ?? "not_started", "en") || left.name.localeCompare(right.name, "en");
      if (candidateSort === "score") {
        const leftScoreAttempt = left.latestCompletedAttempt ?? left.attempts.filter((attempt) => attempt.status === "completed").at(-1) ?? leftLatest;
        const rightScoreAttempt = right.latestCompletedAttempt ?? right.attempts.filter((attempt) => attempt.status === "completed").at(-1) ?? rightLatest;
        const leftScore = leftScoreAttempt?.effectiveResult?.total?.correct ?? leftScoreAttempt?.result?.total?.correct ?? -1;
        const rightScore = rightScoreAttempt?.effectiveResult?.total?.correct ?? rightScoreAttempt?.result?.total?.correct ?? -1;
        return rightScore - leftScore || left.name.localeCompare(right.name, "en");
      }
      if (candidateSort === "answered") {
        const leftAnswered = left.answeredCount;
        const rightAnswered = right.answeredCount;
        return rightAnswered - leftAnswered || left.name.localeCompare(right.name, "en");
      }
      if (candidateSort === "retakes") {
        const leftRetakes = left.retakeCount;
        const rightRetakes = right.retakeCount;
        return rightRetakes - leftRetakes || left.name.localeCompare(right.name, "en");
      }
      const leftDate = leftLatest?.completedAt ?? leftLatest?.createdAt ?? "";
      const rightDate = rightLatest?.completedAt ?? rightLatest?.createdAt ?? "";
      return rightDate.localeCompare(leftDate) || left.name.localeCompare(right.name, "en");
    });
  }
  function jumpToAssignment(assignmentId: string, resourceId: string, origin: HTMLButtonElement) {
    setResourceVisibility(current => ({ ...current, [resourceId]: true }));
    setCandidateQueries(current => ({ ...current, [resourceId]: "" }));
    setCandidateGroups(current => ({ ...current, [resourceId]: "all" }));
    setCandidateJump({ assignmentId, origin });
  }
  function filteredCandidates(resource: ManagedResource) {
    const candidates = resource.candidates ?? [];
    const query = (candidateQueries[resource.id] ?? "").trim().toLocaleLowerCase("en");
    const group = candidateGroups[resource.id] ?? "all";
    return orderedCandidates(candidates).filter((candidate) => {
      const matchesGroup = group === "all" || candidate.assignmentTitle === group;
      const haystack = `${candidate.name} ${candidate.email} ${candidate.assignmentTitle}`.toLocaleLowerCase("en");
      return matchesGroup && (!query || haystack.includes(query));
    });
  }
  async function mutate(resource: ManagedResource, action: "issue_invite" | "set_status") {
    setBusy(resource.id); setMessage(""); setIssuedCode(null); setResetCredential(null);
    const status = resource.status === "published" ? "hidden" : "published";

    const settings = settingsFor(resource.id);
    try {
      const response = await fetch("/api/test-center/teaching", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, resourceId: resource.id, status, assignmentTitle, assignmentDetails: action === "issue_invite" ? assignmentDetails : undefined, ...settings }) });
      const data = await response.json() as { invite?: { code: string; assignmentTitle: string; deliveryScope: DeliveryScope; listeningMode: "autoplay" | "question_click"; inviteKind: "private" | "classroom" }; resource?: { status: string }; error?: string };
      if (!response.ok) throw new Error("The change could not be saved.");
      if (data.invite) setIssuedCode({ title: data.invite.assignmentTitle, code: data.invite.code, scope: data.invite.deliveryScope, listeningMode: data.invite.listeningMode, inviteKind: data.invite.inviteKind });
      if (inviteHistoryOpen) void reloadInvites();
      if (data.invite) void reloadSuggestions();
      if (data.resource) setResources((current) => current.map((item) => item.id === resource.id ? { ...item, status: data.resource!.status } : item));
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setBusy(null); }
  }
  async function archiveCandidate(resource: ManagedResource, candidate: NonNullable<ManagedResource["candidates"]>[number]) {
    if (!window.confirm(`Archive ${candidate.name}'s current ${candidate.deliveryScope === "full" ? "full diagnostic" : `${candidate.deliveryScope}-only assignment`} attempt history and let them start again from the beginning? Their answers and results will remain available here.`)) return;
    setBusy(`archive:${candidate.actorId}`); setMessage("");
    try {
      const response = await fetch("/api/test-center/teaching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "archive_candidate_attempts", resourceId: resource.id, assignmentId: candidate.assignmentId, candidateActorId: candidate.actorId }),
      });
      const data = await response.json() as { archive?: { archivedAttempts: number; archivedAt: string } };
      if (!response.ok || !data.archive) throw new Error("The attempt could not be archived.");
      setResources((current) => current.map((item) => item.id !== resource.id ? item : {
        ...item,
        candidates: item.candidates?.map((entry) => entry.assignmentId !== candidate.assignmentId ? entry : {
          ...entry,
          attempts: entry.attempts.map((attempt) => attempt.archivedAt ? attempt : {
            ...attempt, archivedAt: data.archive!.archivedAt,
            retakes: attempt.retakes.map((retake) => ({ ...retake, archivedAt: retake.archivedAt ?? data.archive!.archivedAt })),
          }),
        }),
      }));
      setMessage(`${candidate.name}'s current attempt was archived. They can now reopen the diagnostic and start again.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "The attempt could not be archived."); }
    finally { setBusy(null); }
  }
  async function resetCandidateSection(resource: ManagedResource, candidate: NonNullable<ManagedResource["candidates"]>[number], attempt: AttemptHistory, section: "listening" | "structure" | "reading") {
    const label = section === "structure" ? "Structure and Written Expression" : section[0].toUpperCase() + section.slice(1);
    if (!window.confirm(`Reset ${label} for ${candidate.name}? They will redo the complete section. When completed, this section will be used in their recalculated current score; the original result remains in history.`)) return;
    setBusy(`section:${attempt.id}:${section}`); setMessage("");
    try {
      const response = await fetch("/api/test-center/teaching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_candidate_section", resourceId: resource.id, assignmentId: candidate.assignmentId, candidateActorId: candidate.actorId, parentAttemptId: attempt.id, section }),
      });
      const data = await response.json() as { restart?: { attemptId: string; attemptNumber: number; sectionRetakeNumber: number; section: string; createdAt: string; existing?: boolean }; error?: string };
      if (!response.ok || !data.restart) throw new Error(data.error === "active_attempt_exists" ? "This learner already has an attempt in progress." : "The section could not be reset.");
      setResources((current) => current.map((item) => item.id !== resource.id ? item : {
        ...item,
        candidates: item.candidates?.map((entry) => entry.assignmentId !== candidate.assignmentId ? entry : {
          ...entry,
          attempts: entry.attempts.map((record) => record.id !== attempt.id ? record : {
            ...record,
            retakes: [...record.retakes, {
              id: data.restart!.attemptId,
              section, number: data.restart!.sectionRetakeNumber, status: "in_progress", teacherIssuedRestart: true,
              createdAt: data.restart!.createdAt, completedAt: null, archivedAt: null, result: null,
            }],
          }),
        }),
      }));
      setMessage(data.restart.existing
        ? `${label} is already in progress for ${candidate.name}. Their next visit will open the saved section reset.`
        : `${label} was reset for ${candidate.name}. Their next visit will open the complete section.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "The section could not be reset."); }
    finally { setBusy(null); }
  }
  async function resetCandidatePassword(resource: ManagedResource, candidate: NonNullable<ManagedResource["candidates"]>[number]) {
    if (!window.confirm(`Reset ${candidate.name}'s sign-in password? Their existing signed-in sessions will end, but assignments, attempts, answers, and results will remain unchanged.`)) return;
    setBusy(`password:${candidate.actorId}`); setMessage(""); setResetCredential(null); setIssuedCode(null);
    try {
      const response = await fetch("/api/test-center/teaching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_candidate_password", resourceId: resource.id, assignmentId: candidate.assignmentId, candidateActorId: candidate.actorId }),
      });
      const data = await response.json() as { reset?: { learner: { name: string; email: string }; temporaryPassword: string; revokedSessions: number } };
      if (!response.ok || !data.reset) throw new Error("The password could not be reset.");
      setResetCredential({
        name: data.reset.learner.name,
        email: data.reset.learner.email,
        temporaryPassword: data.reset.temporaryPassword,
        revokedSessions: data.reset.revokedSessions,
      });
    } catch (error) { setMessage(error instanceof Error ? error.message : "The password could not be reset."); }
    finally { setBusy(null); }
  }
  async function saveTags(resource: ManagedResource) {
    setBusy(`tags:${resource.id}`); setMessage("");
    try {
      const tags = (tagDrafts[resource.id] ?? "").split(",").map((tag) => tag.trim()).filter(Boolean);
      const response = await fetch("/api/test-center/teaching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_tags", resourceId: resource.id, tags }),
      });
      const data = await response.json() as { resource?: { tags: string[] }; error?: string };
      if (!response.ok || !data.resource) throw new Error(data.error === "invalid_tags" ? "Use no more than 8 tags and keep each tag within 80 characters." : "The tags could not be saved.");
      setResources((current) => current.map((item) => item.id === resource.id ? { ...item, tags: data.resource!.tags } : item));
      setTagDrafts((current) => ({ ...current, [resource.id]: data.resource!.tags.join(", ") }));
      setMessage(`Tags saved for ${resource.title}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "The tags could not be saved."); }
    finally { setBusy(null); }
  }
  return <main className="ptc-resources-shell">
    <header className="ptc-resources-header"><Link href="/test-center">← Candidate view</Link><strong>TOEFL-like Test Center</strong><Link href="/test-center/attempts">Attempt history</Link><Link href="/test-center/scores">Score administration</Link><Link href="/dashboard">Dashboard</Link></header>
    <section className="ptc-resources-intro"><p className="eyebrow">TEACHER / ADMIN WORKSPACE</p><h1>Assignments and results</h1><p>Review candidate progress, publish resources, and issue private or classroom access codes.</p></section>
    {message && <p role="alert" className="ptc-resource-notice">{message}</p>}
    {resetCredential && <section className="ptc-reset-credential" role="status"><div><span className="eyebrow">TEMPORARY PASSWORD CREATED</span><strong>{resetCredential.name}</strong><small>{resetCredential.email}</small></div><code>{resetCredential.temporaryPassword}</code><p>Copy and send this password securely. It is shown only here and is not stored in the audit record. {resetCredential.revokedSessions} existing {resetCredential.revokedSessions === 1 ? "session was" : "sessions were"} signed out.</p><div><button onClick={() => { navigator.clipboard?.writeText(resetCredential.temporaryPassword); setMessage("Temporary password copied."); }}>Copy password</button><button className="secondary" onClick={() => setResetCredential(null)}>Dismiss</button></div></section>}
    <section className="ptc-assignment-desk" aria-label="Assignment desk">
      <header className="ptc-desk-heading">
        <div><h2>Assignment desk</h2><p>Issue test access and follow it through to participant results.</p></div>
        <a href="#ptc-package-catalog">Browse test packages ↓</a>
      </header>
    {assignmentResource ? ((resource) => (
      <section className="ptc-assignment-builder ptc-invite-panel" aria-labelledby="ptc-assign-title">
        <header className="ptc-invite-toolbar"><div><h3 id="ptc-assign-title">Assign a test</h3></div>
          <button className="ptc-invite-button" type="button" aria-expanded={assignmentOpen} aria-controls="ptc-assignment-form" onClick={() => setAssignmentOpen(open => !open)}>{assignmentOpen ? "Hide assignment form" : "Show assignment form"}</button>
        </header>
        <div id="ptc-assignment-form" hidden={!assignmentOpen}><form className="ptc-resource-actions" onSubmit={event => { event.preventDefault(); void mutate(resource, "issue_invite"); }}>
        <label className="ptc-listening-mode">Test package
          <select value={resource.id} onChange={event => setAssignmentResourceId(event.target.value)}>
            {publishedResources.map(packageResource => <option key={packageResource.id} value={packageResource.id}>{packageResource.title} · v{packageResource.version}</option>)}
          </select>
        </label>
        {([["name", "Assignment name"], ["cohort", "Cohort"], ["recipient", "Individual or class"], ["info", "Additional information"]] as const).map(([field, label]) => <div key={field} className="ptc-suggestion-field">
          <label><span>{label}{field !== "name" && <small> · Optional</small>}</span>
            <input autoComplete="off" value={assignmentDetails[field]} maxLength={120} required={field === "name"}
              onChange={event => setAssignmentDetails(current => ({ ...current, [field]: event.target.value }))} />
          </label>
          <select aria-label={`Previously used ${label.toLowerCase()}`} value="" disabled={!suggestions?.[field].length}
            onChange={event => {
              const value = event.target.value;
              if (value) setAssignmentDetails(current => ({ ...current, [field]: value }));
            }}>
            <option value="">{suggestions?.[field].length ? "Saved values" : suggestions ? "No saved values" : "Saved values"}</option>
            {suggestions?.[field].map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </div>)}
        {suggestionsFailed && <p role="alert">Previous values could not be loaded. <button type="button" className="ptc-invite-button" onClick={() => void reloadSuggestions()}>Retry</button></p>}
        {(() => { const settings = settingsFor(resource.id); return <>
        <label className="ptc-listening-mode">Access code type
          <select value={settings.inviteKind} onChange={(event) => updateSettings(resource.id, { inviteKind: event.target.value as "private" | "classroom" })}>
            <option value="private">Private · one learner</option><option value="classroom">Classroom · many learners</option>
          </select><small>{settings.inviteKind === "classroom" ? "Share one code with the class; every signed-in learner receives a separate assignment." : "The code binds to the first signed-in learner who claims it."}</small>
        </label>
        <details className="ptc-invite-options"><summary>Test settings</summary><div className="ptc-resource-actions">
        {resource.kind === "diagnostic_package" && <label className="ptc-listening-mode">Assigned test scope
          <select value={settings.deliveryScope} onChange={(event) => updateSettings(resource.id, { deliveryScope: event.target.value as DeliveryScope })}>
            <option value="full">Full diagnostic · all three sections</option><option value="listening">Listening only</option><option value="structure">Structure and Written Expression only</option><option value="reading">Reading only</option>
          </select>
        </label>}
        {resource.kind === "diagnostic_package" && (settings.deliveryScope === "full" || settings.deliveryScope === "listening") && <label className="ptc-listening-mode">Listening playback
          <select value={settings.listeningMode} onChange={(event) => updateSettings(resource.id, { listeningMode: event.target.value as "autoplay" | "question_click" })}>
            <option value="autoplay">Autoplay</option><option value="question_click">Play each question</option>
          </select>
        </label>}
        {resource.kind === "diagnostic_package" && (settings.deliveryScope === "full" || settings.deliveryScope === "listening") && <label className="ptc-listening-mode"><span><input type="checkbox" checked={settings.showListeningQuestionText} onChange={(event) => updateSettings(resource.id, { showListeningQuestionText: event.target.checked })} /> Show listening question text</span><small>This choice is pinned when each access code is issued.</small></label>}
        </div></details>
        <div className="ptc-primary-actions"><button disabled={busy !== null || resource.status !== "published" || !assignmentDetails.name.trim() || assignmentTitle.length > 120} type="submit">{busy === resource.id ? "Creating…" : settings.inviteKind === "classroom" ? "Create classroom code" : "Create private code"}</button>
        </div>
        </>; })()}
      {assignmentTitle.length > 120 && <p role="alert">Cohort and assignment name together must fit within 120 characters.</p>}
      </form></div>
    {assignmentOpen && issuedCode && <section className="ptc-issued-code" role="status"><div><span className="eyebrow">{issuedCode.inviteKind === "classroom" ? "CLASSROOM CODE CREATED" : "PRIVATE CODE CREATED"}</span><strong>{issuedCode.title}</strong></div><code>{issuedCode.code}</code><p>{issuedCode.inviteKind === "classroom" ? "May be claimed by multiple signed-in learners." : "May be claimed by one signed-in learner."} Scope: {issuedCode.scope === "full" ? "Full diagnostic" : issuedCode.scope === "structure" ? "Structure and Written Expression" : issuedCode.scope[0].toUpperCase() + issuedCode.scope.slice(1)}{issuedCode.scope === "full" || issuedCode.scope === "listening" ? ` · Listening: ${issuedCode.listeningMode === "autoplay" ? "Autoplay" : "Manual, play each question"}` : ""}. Expires in 7 days. Active codes are available in Generated codes.</p><button type="button" onClick={() => void copyInviteCode(issuedCode.code)}>Copy code</button></section>}

      </section>
    ))(assignmentResource) : <p>No published packages are available.</p>}
    <section className="ptc-invite-panel" aria-labelledby="ptc-codes-title">
      <header className="ptc-invite-toolbar"><div><h3 tabIndex={-1} id="ptc-codes-title">Generated codes</h3>{inviteHistoryState === "ready" && <p>{invites.length} invitations</p>}</div>
        <button className="ptc-invite-button" type="button" aria-expanded={inviteHistoryOpen} aria-controls="ptc-invite-register" onClick={() => setInviteHistoryOpen(open => !open)}>{inviteHistoryOpen ? "Hide generated codes" : "Show generated codes"}</button>
      </header>
      <div id="ptc-invite-register" hidden={!inviteHistoryOpen}>
      {inviteHistoryOpen && <><div className="ptc-invite-toolbar">
        <label>Search invitations<input type="search" value={inviteQuery} onChange={event => { setInviteQuery(event.target.value); setInviteLimit(8); }} placeholder="Assignment, package, participant or code" /></label>
        <label>Status<select value={inviteStatus} onChange={event => { setInviteStatus(event.target.value); setInviteLimit(8); }}>
          <option value="">All statuses</option>{["Active", "Claimed", "Expired", "Revoked", "Unavailable"].map(status => <option key={status}>{status}</option>)}
        </select></label>
        <button className="ptc-invite-button" type="button" onClick={() => void reloadInvites()}>Refresh</button>
      </div>
      {inviteHistoryState === "loading" && <p role="status">Loading code history…</p>}
      {inviteHistoryState === "error" && <p role="alert">Code history could not be loaded. Try Refresh.</p>}
      {inviteHistoryState === "ready" && shownInvites.length === 0 && <p>{invites.length ? "No invitations match your filters." : "No codes have been generated."}</p>}
      {shownInvites.length > 0 && <ul className="ptc-invite-list">{shownInvites.slice(0, inviteLimit).map(invite => <li key={invite.id}>
        <div className="ptc-invite-identity"><small>{invite.kind === "classroom" ? "Classroom code" : "Private code"}</small><h3>{invite.title ?? invite.resourceTitle}</h3><p>{invite.resourceTitle}</p>
          {(invite.details?.recipient || invite.details?.info) && <p>{[invite.details.recipient, invite.details.info].filter(Boolean).join(" · ")}</p>}
        </div>
        <div className="ptc-invite-lifecycle"><strong className="ptc-invite-status" data-status={invite.status}>{invite.status}</strong>
          <p>Created <time dateTime={invite.createdAt}>{new Date(invite.createdAt).toLocaleString("en")}</time></p>
          {invite.status === "Expired" || invite.status === "Active" ? (
            <p>{invite.status === "Expired" ? "Expired" : "Expires"} <time dateTime={invite.expiresAt}>{new Date(invite.expiresAt).toLocaleString("en")}</time></p>
          ) : invite.statusAt ? (
            <p>{invite.status} <time dateTime={String(invite.statusAt)}>{new Date(invite.statusAt).toLocaleString("en")}</time></p>
          ) : <p>Status date unavailable</p>}
          {invite.claimants.length ? <details open={invite.claimants.length === 1}>
            <summary>{invite.claimants.length} claimed</summary>
            <ul className="ptc-claimant-list">{invite.claimants.map(claimant => {
              const assignmentId = claimant.assignmentId;
              const target = assignmentId ? candidateTargets.get(assignmentId) ?? resources.find(
                item => item.id === invite.resourceId && !item.candidates,
              )?.id : undefined;
              return <li key={claimant.actorId}>
                {assignmentId && target ? <button type="button" className="ptc-claimant-link"
                  onClick={event => jumpToAssignment(assignmentId, target, event.currentTarget)}>
                  {claimant.name}<span aria-hidden="true"> ↓</span>
                </button> : claimant.name}
                {claimant.claimedAt && !(invite.kind === "private" && invite.status === "Claimed") &&
                  <small className="ptc-claimant-date">Claimed <time dateTime={claimant.claimedAt}>{new Date(claimant.claimedAt).toLocaleString("en")}</time></small>}
              </li>;
            })}</ul>
          </details> : <p>No claims</p>}
        </div>
        <div className="ptc-invite-copy">{invite.code ? <><code>{invite.code}</code><button className="ptc-invite-button" type="button" onClick={() => void copyInviteCode(invite.code!)}>Copy code</button></> : <p>{invite.status === "Active" ? "Original code unavailable" : "Code closed"}</p>}</div>
      </li>)}</ul>}
      {shownInvites.length > inviteLimit && <button className="ptc-invite-button" type="button" onClick={() => setInviteLimit(limit => limit + 8)}>Show more · {shownInvites.length - inviteLimit} remaining</button>}
      </>}
      </div>
    </section>
    <p className="ptc-invite-feedback" role="status">{codeNotice}</p>
    </section>
    <h2 className="ptc-catalog-title" id="ptc-package-catalog">Test packages</h2>
    <div className="ptc-resource-view-controls" aria-label="Resource display"><span>{resources.length} activities</span><label>Sort activities <select value={resourceSort} onChange={(event) => setResourceSort(event.target.value as typeof resourceSort)}><option value="newest">Newest first</option><option value="title">Title A–Z</option><option value="status">Status</option><option value="assignments">Most assigned</option><option value="tags">Tag A–Z</option></select></label><div><button className={viewMode === "compact" ? "active" : ""} onClick={() => changeViewMode("compact")} aria-pressed={viewMode === "compact"}>Compact</button><button className={viewMode === "expanded" ? "active" : ""} onClick={() => changeViewMode("expanded")} aria-pressed={viewMode === "expanded"}>Expanded</button></div></div>
    <section className={`ptc-resource-list is-${viewMode}`}>{orderedResources.map((resource) => {
      const showDetails = resourceVisibility[resource.id] ?? viewMode === "expanded";
      return <article className={`ptc-resource-card${showDetails ? " is-open" : " is-compact"}`} key={resource.id}>
      <header className="ptc-resource-summary"><div><span className="eyebrow">{resource.kind.replaceAll("_", " ").toUpperCase()} · VERSION {resource.version}</span><h2>{resource.title}</h2>{resource.tags.length > 0 && <div className="ptc-resource-tags">{resource.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}</div><div className="ptc-resource-status"><span className={`status-${resource.status}`}>{resource.status}</span><small>{resource.assignedCount} active assignments</small><button className="ptc-resource-toggle" onClick={() => toggleResource(resource.id, showDetails)}>{showDetails ? "Collapse" : "Expand"}</button></div></header>
      {showDetails && <>
      <section className="ptc-tag-editor"><label htmlFor={`tags-${resource.id}`}><strong>Activity tags</strong><small>Separate tags with commas · maximum 8 tags, 80 characters each.</small></label><input id={`tags-${resource.id}`} value={tagDrafts[resource.id] ?? ""} maxLength={647} placeholder="e.g. Full TOEFL Practice Test" onChange={(event) => setTagDrafts((current) => ({ ...current, [resource.id]: event.target.value }))} /><button disabled={busy !== null} onClick={() => void saveTags(resource)}>{busy === `tags:${resource.id}` ? "Saving…" : "Save tags"}</button></section>
      <div className="ptc-resource-actions">{(resource.status === "published" || resource.status === "hidden" || resource.status === "draft") && <button className="secondary" disabled={busy !== null} onClick={() => mutate(resource, "set_status")}>{resource.status === "published" ? "Hide resource" : "Publish resource"}</button>}</div>
      {!resource.candidates && <PackageRosterLoader resourceId={resource.id} onLoaded={receiveRoster} />}
      {resource.candidates?.length === 0 && <p>No active assignments.</p>}
      {resource.candidates?.length ? <section className="ptc-candidate-results">
        {(() => { const visibleCandidates = filteredCandidates(resource); return <>
        <div className="ptc-candidate-heading"><div><p className="eyebrow">ASSIGNED CANDIDATES</p><h3>Progress and answer review</h3><p className="ptc-candidate-flow">Filter the group first, scan the response summary, then open a learner for live answers, history, and reset controls.</p></div><span>{visibleCandidates.length} of {resource.candidates.length} candidates</span></div>
        <div className="ptc-candidate-tools">
          <label className="ptc-candidate-search">Find a participant or assignment label<input value={candidateQueries[resource.id] ?? ""} onChange={(event) => setCandidateQueries((current) => ({ ...current, [resource.id]: event.target.value }))} placeholder="Name, email, or assignment label" /></label>
          <label>Assignment group<select value={candidateGroups[resource.id] ?? "all"} onChange={(event) => setCandidateGroups((current) => ({ ...current, [resource.id]: event.target.value }))}><option value="all">All assignment labels</option>{Array.from(new Set(resource.candidates.map((candidate) => candidate.assignmentTitle))).sort((a, b) => a.localeCompare(b, "en")).map((title) => <option value={title} key={title}>{title}</option>)}</select></label>
          <label>Sort candidates<select value={candidateSort} onChange={(event) => setCandidateSort(event.target.value as typeof candidateSort)}><option value="name">Name A–Z</option><option value="email">Email A–Z</option><option value="recent">Most recent activity</option><option value="status">Status</option><option value="score">Highest score</option><option value="answered">Most answered</option><option value="retakes">Most retakes</option></select></label>
          <label className="ptc-hide-names"><input type="checkbox" checked={hideParticipantNames} onChange={(event) => setHideParticipantNames(event.target.checked)} /> Hide participant names <small>also hides email addresses on this screen</small></label>
        </div>
        {visibleCandidates.length > 0 && <CohortSnapshot resourceId={resource.id} candidates={visibleCandidates} />}
        {visibleCandidates.map((candidate, candidateIndex) => {
          const historyKey = `${resource.id}:${candidate.assignmentId}`;
          const history = candidateHistories[historyKey];
          const summary = history ?? candidate;
          const latest = summary.attempts.filter((attempt) => !attempt.archivedAt).at(-1);
          const latestCompleted = summary.latestCompletedAttempt
            ?? candidate.latestCompletedAttempt
            ?? summary.attempts.filter((attempt) => !attempt.archivedAt && attempt.status === "completed").at(-1)
            ?? null;
          const displayName = hideParticipantNames ? `Participant ${String(candidateIndex + 1).padStart(2, "0")}` : candidate.name;
          const displayEmail = hideParticipantNames ? "Identity hidden in this view" : candidate.email;
          return <details className="ptc-candidate" id={`assignment-${candidate.assignmentId}`} key={candidate.assignmentId} onToggle={(event) => {
            const open = (event.currentTarget as HTMLDetailsElement).open;
            setOpenHistoryKeys((current) => ({ ...current, [historyKey]: open }));
            if (open) void loadCandidateHistory(resource, candidate, true);
          }}>
            <summary>
              <span className="ptc-candidate-person"><strong>{displayName}</strong><small>{displayEmail}</small><small>Assignment: {candidate.assignmentTitle}</small></span>
              <span className="ptc-candidate-state">{candidateProgressLabel(latest, latestCompleted)}</span>
              <span className="ptc-candidate-scope">{candidate.deliveryScope === "full" ? "Full diagnostic" : `${candidate.deliveryScope} only`}</span>
              <span className="ptc-candidate-retries">{summary.attemptCount} historical {summary.attemptCount === 1 ? "attempt" : "attempts"} · {summary.retakeCount} section retakes</span>
              <span className="ptc-expand-label">{historyBusy[historyKey] ? "Loading history…" : history ? "View history" : "Load history"}</span>
            </summary>
            <div className="ptc-candidate-history">
              <div className="ptc-history-actions">
                <div>
                  {candidateJump?.assignmentId === candidate.assignmentId && <button type="button" onClick={() => {
                    const origin = candidateJump.origin.isConnected ? candidateJump.origin : document.getElementById("ptc-codes-title");
                    origin?.focus();
                    origin?.scrollIntoView({ block: "nearest" });
                  }}>← Generated codes</button>}
                  <button type="button" disabled={historyBusy[historyKey]} onClick={() => void loadCandidateHistory(resource, candidate, true)}>{historyBusy[historyKey] ? "Refreshing…" : "Refresh now"}</button>
                  <label><input type="checkbox" checked={liveReview} onChange={event => setLiveReview(event.target.checked)} /> Live refresh every 15 seconds</label>
                </div>
                {historyRefreshedAt[historyKey] && <span>Last checked {new Date(historyRefreshedAt[historyKey]).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}.</span>}
              </div>
              {!history ? <p className="ptc-review-empty">{historyBusy[historyKey] ? "Loading attempt history…" : "Attempt history is unavailable. Try Refresh now."}</p> : <>
              {history.attempts.filter((attempt) => !attempt.archivedAt).length === 0 && history.attempts.length > 0 && <p className="ptc-restart-ready">Current attempt archived · candidate is ready to start again.</p>}
              {history.attempts.length === 0 ? <p className="ptc-review-empty">This candidate has not started an attempt.</p> : history.attempts.map((attempt) => <section className={`ptc-attempt-card${attempt.archivedAt ? " is-archived" : ""}`} key={`attempt-${attempt.number}`}>
                <header><div><p className="eyebrow">{attempt.deliveryScope === "full" ? "FULL DIAGNOSTIC" : `${attempt.deliveryScope.toUpperCase()} ASSIGNMENT`} · ATTEMPT {attempt.number}</p><strong>{attempt.archivedAt ? "Archived" : attempt.status === "completed" ? "Completed" : `In progress · ${attempt.scope}`}</strong></div><div className="ptc-attempt-dates"><time dateTime={attempt.completedAt ?? attempt.createdAt}>{new Date(attempt.completedAt ?? attempt.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</time>{attempt.archivedAt && <small>Archived {new Date(attempt.archivedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</small>}</div></header>
                {attempt.effectiveResult && <p className="ptc-restart-ready">Current score recalculated from completed section resets. The original result remains below.</p>}
                <AttemptResultSummary result={attempt.effectiveResult ?? attempt.result} />
                <details className="ptc-answer-review" open={attempt.status === "in_progress"}>
                  <summary>Submitted answers · live review</summary>
                  <AnsweredQuestions attempt={attempt} resourceId={resource.id} candidateActorId={history.actorId} />
                </details>
                {attempt.effectiveResult && <details className="ptc-answer-review"><summary>Original completed result</summary><AttemptResultSummary result={attempt.result} /></details>}
                {(attempt.effectiveResult ?? attempt.result) && <details className="ptc-answer-review"><summary>Missed questions and answer key · current score</summary><MissedQuestions result={attempt.effectiveResult ?? attempt.result} resourceId={resource.id} candidateActorId={history.actorId} attemptId={attempt.id} /></details>}
                {!attempt.archivedAt && (attempt.scope === "full" || attempt.scope === attempt.deliveryScope) && (() => {
                  const allSections = ["listening", "structure", "reading"] as const;
                  const eligibleSections = attempt.deliveryScope === "full" ? allSections : [attempt.deliveryScope] as const;
                  const resetInProgress = (section: "listening" | "structure" | "reading") => attempt.retakes.some((retake) => retake.teacherIssuedRestart && retake.section === section && !retake.archivedAt && retake.status === "in_progress");
                  const canReset = attempt.status === "completed";
                  return <div className={`ptc-section-reset${canReset ? "" : " is-unavailable"}`}><div><strong>{canReset ? "Reset one section" : "Section resets"}</strong><p>{canReset ? "The learner will redo every question in the selected section. A completed reset updates only that section in the current recalculated score; the original result remains in history." : "Section resets become available after this diagnostic attempt is completed. The current answers remain available in live review."}</p></div><div>{eligibleSections.map((section) => {
                    const sectionLabel = section === "structure" ? "Structure" : section[0].toUpperCase() + section.slice(1);
                    const active = resetInProgress(section);
                    return <button className="secondary" disabled={busy !== null || !canReset || active} key={section} onClick={() => void resetCandidateSection(resource, history, attempt, section)}>{busy === `section:${attempt.id}:${section}` ? "Resetting…" : active ? `${sectionLabel} reset in progress` : canReset ? `Reset ${sectionLabel}` : `${sectionLabel} reset unavailable`}</button>;
                  })}</div></div>;
                })()}
                {attempt.retakes.length > 0 && <div className="ptc-retake-history"><h4>Section retakes</h4>{attempt.retakes.map((retake) => <article className={retake.archivedAt ? "is-archived" : ""} key={`${retake.section}-${retake.number}`}>
                  <header><strong>{retake.section} {retake.teacherIssuedRestart ? "reset" : "retake"} {retake.number}</strong><span>{retake.archivedAt ? "Archived" : retake.status === "completed" ? resultLabel(retake.result) ?? "Completed" : "In progress"}</span><time dateTime={retake.archivedAt ?? retake.completedAt ?? retake.createdAt}>{retake.archivedAt ? `Archived ${new Date(retake.archivedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : new Date(retake.completedAt ?? retake.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</time></header>
                  <AttemptResultSummary result={retake.result} />
                  {retake.result && <details className="ptc-answer-review"><summary>Missed questions and answer key</summary><MissedQuestions result={retake.result} resourceId={resource.id} candidateActorId={history.actorId} attemptId={retake.id} /></details>}
                </article>)}</div>}
              </section>)}
              {(history.canResetPassword || history.attempts.some(attempt => !attempt.archivedAt)) &&
                <details className="ptc-participant-tools">
                  <summary>Participant management</summary>
              {history.canResetPassword && <div className="ptc-password-reset"><div><strong>Sign-in recovery</strong><p>Create a temporary password and sign this learner out of existing sessions. Their course records remain unchanged.</p></div><button disabled={busy !== null} onClick={() => void resetCandidatePassword(resource, history)}>{busy === `password:${candidate.actorId}` ? "Resetting…" : "Reset sign-in password"}</button></div>}
              {history.attempts.filter((attempt) => !attempt.archivedAt).length > 0 && <div className="ptc-candidate-reset"><div><strong>Restart {history.deliveryScope === "full" ? "the full diagnostic" : `${history.deliveryScope} only`}</strong><p>Archive this assignment’s current attempt lineage. All answers and results remain visible in this history.</p></div><button className="danger" disabled={busy !== null} onClick={() => void archiveCandidate(resource, history)}>{busy === `archive:${candidate.actorId}` ? "Archiving…" : "Archive current attempt and restart"}</button></div>}
                </details>}

              </>}
            </div>
          </details>;
        })}
        {!visibleCandidates.length && <p className="ptc-review-empty">No candidates match this participant or assignment filter.</p>}
        </>; })()}
      </section> : null}
      </>}
    </article>})}</section>
    <TeacherAskMikoForum key={conversationAttempt} attemptId={conversationAttempt} />
  </main>;
}
