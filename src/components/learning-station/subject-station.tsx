"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { blocks, unit, type LessonBlock } from "@/domain/learning-station/subjects";
import type { LearningActionReply, LearningEventAction, LearningQuestionView, LearningRunView } from "@/domain/learning-station/contracts";
import { SleepingCat } from "./cat";
import { FocusedLesson, SubjectExample } from "./focused-lesson";
import { StationCanvas } from "./station-canvas";

type PendingWrite = { kind: "event" | "advance"; requestId: string; runId: string; instanceId?: string; action?: LearningEventAction; selectedTokenIds?: string[] };

async function send(payload: Record<string, unknown>) {
  const response = await fetch("/api/learning-station", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "learning_station_unavailable");
  return data as LearningActionReply | LearningRunView;
}

function ExampleBlock() {
  const [revealed, setRevealed] = useState(false);
  return <div className="ls-example-block">
    <p>“The little orange cat sleeps.”</p>
    {revealed ? <p><span className="ls-subject-mark">The little orange cat</span> names who the sentence is about. “Sleeps” tells what happens.</p>
      : <p>Read the sentence. Which words stay together to name who or what it is about?</p>}
    <button className="button button-quiet" type="button" onClick={() => setRevealed(!revealed)}>{revealed ? "Hide this explanation" : "Open this explanation"}</button>
  </div>;
}

function PracticeBlock({ run, viewId, onView, error, pending, onBegin, onEvent, onAdvance, onRetry, onClearError }: {
  run: LearningRunView | null;
  viewId: string | null;
  onView: (id: string) => void;
  error: string | null;
  pending: PendingWrite | null;
  onBegin: () => void;
  onEvent: (question: LearningQuestionView, action: LearningEventAction, selected: string[]) => void;
  onAdvance: () => void;
  onRetry: () => void;
  onClearError: () => void;
}) {
  const [localSelections, setLocalSelections] = useState<Record<string, string[]>>({});
  const active = run?.instances.find((question) => question.id === run.activeInstanceId) ?? null;
  const viewed = run?.instances.find((question) => question.id === viewId) ?? null;
  const question = viewed ?? active ?? run?.instances.at(-1) ?? null;
  const readOnly = Boolean(question && question.id !== (active?.id ?? run?.instances.at(-1)?.id));
  const selected = question ? localSelections[question.id] ?? question.currentSelection : [];

  function toggle(id: string) {
    if (!question) return;
    setLocalSelections((current) => {
      const selectedNow = current[question.id] ?? question.currentSelection;
      return { ...current, [question.id]: selectedNow.includes(id) ? selectedNow.filter((item) => item !== id) : [...selectedNow, id] };
    });
    onClearError();
  }

  if (!run) return <div className="ls-practice-empty">
    <p>Try three guided sentences to unlock a fresh one.</p>
    <p>Your choices stay private to your account. A new practice creates a new saved run.</p>
    <button type="button" className="button button-primary" onClick={onBegin} disabled={Boolean(pending)}>Start a practice</button>
  </div>;

  if (!question) return <div className="ls-practice-empty">
    <p>This saved run has no available question. Your earlier runs remain unchanged.</p>
    <button type="button" className="button button-primary" onClick={onBegin} disabled={Boolean(pending)}>Start a new practice</button>
  </div>;

  const latestAnswer = [...question.events].reverse().find((event) => event.type === "answer" || event.type === "revision");
  const status = question.currentOutcome === "correct" ? "That selection brings the complete subject together."
    : question.currentOutcome === "incorrect" ? "That selection is not the complete subject yet. A clue can help you revise."
    : question.currentOutcome === "uncertain" ? "It is fine to be unsure. Read again, ask for a clue or reveal the worked explanation."
    : null;

  return <div className="ls-practice-shell">
    <article className="ls-question" aria-labelledby="ls-question-prompt">
      <div className="ls-row"><p className="eyebrow">{question.kind === "authored" ? `Sentence ${run.instances.indexOf(question) + 1} of ${run.instances.filter(item => item.kind === "authored").length}` : "Fresh sentence"}</p>
        <select aria-label="Review saved sentences" value={question.id} onChange={event => onView(event.target.value)}>
          {run.instances.map((item, i) => <option key={item.id} value={item.id}>Sentence {i + 1}{item.closed ? " · saved" : " · open"}</option>)}
        </select>
      </div>
      <h3 id="ls-question-prompt">{question.prompt}</h3>
      <div className="ls-token-row" role="group" aria-label="Sentence words">
        {question.tokens.map((token) => <button key={token.id} type="button" disabled={readOnly || question.closed || question.revealed || Boolean(pending)} aria-pressed={selected.includes(token.id)} onClick={() => toggle(token.id)}>{token.text}</button>)}
      </div>
      {question.revealed && question.solution && <div className="ls-reveal" role="status">
        <p><strong>Complete subject:</strong> {question.solution.text}</p>
        <p>{question.solution.basis}</p>
      </div>}
      {!question.revealed && (question.currentOutcome === "incorrect" || question.clue) && <div className="ls-clue" role="status">{question.clue ?? "Look at the whole noun group and decide where it ends."}</div>}
      {status && !question.revealed && question.currentOutcome !== "incorrect" && <p className="ls-answer-status" role="status">{status}</p>}

      {!readOnly && !question.revealed && !question.closed && <div className="ls-question-actions">
        <button type="button" className="button button-primary" disabled={!selected.length || Boolean(pending)} onClick={() => onEvent(question, "answer", selected)}>{latestAnswer ? "Save a revision" : "Check this group"}</button>
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "clue", selected)}>Give me a clue</button>
        <details key={question.id} className="ls-more"><summary>More options</summary>
          <div className="ls-question-actions">
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "uncertainty", [])}>I’m not sure</button>
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "reveal", [])}>Reveal answer</button>
        <button type="button" className="button button-quiet" disabled={!selected.length || Boolean(pending)} onClick={() => setLocalSelections((current) => ({ ...current, [question.id]: [] }))}>Clear</button>
          </div>
        </details>
      </div>}
      {readOnly && <button className="button button-primary" onClick={() => onView(active?.id ?? run.instances.at(-1)!.id)}>Continue practice →</button>}
      {!readOnly && question.closed && run.canAdvance && <div className="ls-question-actions">
        <button type="button" className="button button-primary" disabled={Boolean(pending)} onClick={onAdvance}>Try a fresh sentence →</button>
      </div>}
      {error && <div className="ls-write-error" role="alert"><span>That change was not confirmed. Your saved question is still available.</span>{pending && <button type="button" className="button button-quiet" onClick={onRetry}>Retry this same action</button>}</div>}
      <details key={question.id} className="ls-response-history">
        <summary>Your earlier choices</summary>
        {question.events.length === 0 ? <p>No response has been saved for this sentence yet.</p> : <ol>
          {question.events.map((event, index) => {
            const phrase = event.selectedTokenIds.map((id) => question.tokens.find((token) => token.id === id)?.text).filter(Boolean).join(" ");
            const label = event.type === "uncertainty" ? "Not sure"
              : event.type === "clue" ? "Clue requested"
                : event.type === "reveal" ? "Worked explanation opened"
                  : `${event.type === "revision" ? "Revision" : "Selection"}: ${phrase || "No words selected"}${event.correct ? " · matches the complete subject" : event.correct === false ? " · still under revision" : ""}`;
            return <li key={`${event.createdAt}-${index}`}>{label}</li>;
          })}
        </ol>}
        <button type="button" className="button button-quiet" onClick={onBegin} disabled={Boolean(pending)}>Start a new practice</button>
      </details>
    </article>
  </div>;
}

export function SubjectStation() {
  const router = useRouter();
  const [run, setRun] = useState<LearningRunView | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingWrite | null>(null);

  const selectView = useCallback((instanceId: string | null) => {
    setViewId(instanceId);
    const query = new URLSearchParams(window.location.search);
    if (instanceId) query.set("instanceId", instanceId);
    else query.delete("instanceId");
    const search = query.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const runId = query.get("runId");
    if (!runId) return;
    let cancelled = false;
    fetch(`/api/learning-station?runId=${encodeURIComponent(runId)}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "learning_station_unavailable");
        if (!cancelled) {
          const restored = data as LearningRunView;
          const requestedView = query.get("instanceId");
          selectView(restored.instances.some((item) => item.id === requestedView)
            ? requestedView
            : restored.activeInstanceId ?? restored.instances.at(-1)?.id ?? null);
          setRun(restored);
          try {
            const raw = sessionStorage.getItem(`learning-station-pending-${runId}`);
            if (raw) setPending(JSON.parse(raw) as PendingWrite);
          } catch { /* The server remains the source of truth when session storage is unavailable. */ }
        }
      })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [selectView]);

  const begin = useCallback(async () => {
    setError(null);
    let requestId: string;
    try {
      const existing = sessionStorage.getItem("learning-station-pending-start");
      requestId = existing ?? crypto.randomUUID();
      sessionStorage.setItem("learning-station-pending-start", requestId);
    } catch { requestId = crypto.randomUUID(); }
    setLoading(true);
    try {
      const created = await send({ kind: "begin", requestId }) as LearningRunView;
      try { sessionStorage.removeItem("learning-station-pending-start"); } catch { /* nonessential */ }
      setRun(created);

      const instanceId = created.activeInstanceId ?? created.instances.at(-1)?.id ?? null;
      selectView(instanceId);
      router.replace(`/dashboard/learning-station?runId=${encodeURIComponent(created.runId)}${instanceId ? `&instanceId=${encodeURIComponent(instanceId)}` : ""}`, { scroll: false });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); }
    finally { setLoading(false); }
  }, [router, selectView]);

  const apply = useCallback((reply: LearningActionReply | LearningRunView, keepViewing?: string) => {
    const next = "run" in reply ? reply.run : reply;
    setRun(next);
    selectView(keepViewing ?? next.activeInstanceId ?? next.instances.at(-1)?.id ?? null);

  }, [selectView]);

  const write = useCallback(async (payload: Omit<PendingWrite, "kind" | "runId" | "requestId"> & { action: LearningEventAction; instanceId: string }, runId: string) => {
    const action: PendingWrite = { kind: "event", runId, requestId: crypto.randomUUID(), ...payload };
    setPending(action);
    setError(null);
    try { sessionStorage.setItem(`learning-station-pending-${runId}`, JSON.stringify(action)); } catch { /* idempotency still applies until this page closes */ }
    try {
      const reply = await send({ kind: "event", requestId: action.requestId, runId: action.runId, instanceId: action.instanceId, action: action.action, selectedTokenIds: action.selectedTokenIds });
      try { sessionStorage.removeItem(`learning-station-pending-${runId}`); } catch { /* nonessential */ }
      setPending(null);
      apply(reply as LearningActionReply, action.instanceId);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); }
  }, [apply]);

  const advance = useCallback(async () => {
    if (!run) return;
    const action: PendingWrite = { kind: "advance", runId: run.runId, requestId: crypto.randomUUID() };
    setPending(action); setError(null);
    try { sessionStorage.setItem(`learning-station-pending-${run.runId}`, JSON.stringify(action)); } catch { /* nonessential */ }
    try {
      const next = await send({ kind: "advance", runId: run.runId, requestId: action.requestId }) as LearningRunView;
      try { sessionStorage.removeItem(`learning-station-pending-${run.runId}`); } catch { /* nonessential */ }
      setPending(null); setRun(next); selectView(next.activeInstanceId ?? next.instances.at(-1)?.id ?? null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); }
  }, [run, selectView]);

  const retryPending = useCallback(async () => {
    if (!pending) return;
    setError(null);
    try {
      const reply = await send(pending.kind === "event"
        ? { kind: "event", requestId: pending.requestId, runId: pending.runId, instanceId: pending.instanceId, action: pending.action, selectedTokenIds: pending.selectedTokenIds }
        : { kind: "advance", requestId: pending.requestId, runId: pending.runId });
      try { sessionStorage.removeItem(`learning-station-pending-${pending.runId}`); } catch { /* nonessential */ }
      setPending(null);
      if (pending.kind === "event") apply(reply as LearningActionReply, pending.instanceId);
      else {
        const next = reply as LearningRunView;
        setRun(next); selectView(next.activeInstanceId ?? next.instances.at(-1)?.id ?? null);
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); }
  }, [apply, pending, selectView]);

  const current = run?.instances.find(item => item.id === viewId) ?? run?.instances.at(-1);
  const guided = run?.instances.filter(item => item.kind === "authored") ?? [];
  const fresh = run?.instances.filter(item => item.kind === "generated").at(-1);
  function openGuided() {
    if (!run) { if (!loading && !pending) void begin(); return; }
    const target = guided.find(item => !item.closed) ?? guided.at(-1);
    if (target && current?.kind !== "authored") selectView(target.id);
  }

  function renderBlock(block: LessonBlock) {
    switch (block.kind) {
      case "purpose": return <p className="ls-copy">{block.summary} Keep the describing and identifying words with the noun. Stop before the words that tell what happens.</p>;
      case "illustration": return <div className="ls-illustration"><SleepingCat /><p>{block.summary}</p></div>;
      case "example": return <ExampleBlock />;
      case "materials": return <ul className="ls-materials"><li>One short sentence, read aloud or silently.</li><li>A way to mark the words that belong together.</li><li>Permission to pause, revise or leave the answer open.</li></ul>;
      case "practice": return <PracticeBlock run={run} viewId={viewId} onView={selectView} error={error} pending={pending} onBegin={() => void begin()} onEvent={(question, action, selectedTokenIds) => void write({ instanceId: question.id, action, selectedTokenIds }, run!.runId)} onAdvance={() => void advance()} onRetry={() => void retryPending()} onClearError={() => setError(null)} />;
      case "transfer": return <p>{block.summary}</p>;
      case "connections": return <div className="ls-copy"><p>{block.summary}</p><p>Subject head, agreement and finite verbs stay separate topics. This visit only asks which words belong to the complete subject.</p></div>;
    }
  }

  return <div className="ls-visit">
    <p className="eyebrow">Learning Station / {unit.station}</p>
    <h1>{unit.title}</h1>
    <p className="ls-goal">{unit.target} in a sentence.</p>
    {loading && <p role="status" className="ls-loading">Restoring this exact practice…</p>}
    {error && !pending && <p role="alert" className="ls-write-error">{error === "run_unavailable" ? "This saved practice is not available for this account." : "The station could not load. Check your connection and try again."}</p>}

    <FocusedLesson active={Boolean(run)} generated={current?.kind === "generated"}
      example={next => <SubjectExample next={next} />} onPractice={openGuided}
      onFresh={fresh ? () => selectView(fresh.id) : run?.canAdvance && !pending ? () => void advance() : undefined}
      practice={loading ? null : renderBlock(blocks.find(block => block.kind === "practice")!)}>
      {open => <StationCanvas renderBlock={block => block.kind === "practice" || block.kind === "transfer"
        ? <button className="button button-primary" onClick={open}>Open practice</button> : renderBlock(block)} />}
    </FocusedLesson>
    <footer className="ls-footer">Your submitted choices are saved privately.</footer>
  </div>;
}
