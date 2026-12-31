"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { SubjectLabels, WordTile, wordRoles } from "./subject-labels";
import { RoundReflection, SubjectFinish } from "./unit-finish";
import type { LearningActionReply, LearningEventAction, LearningQuestionView, LearningRunView } from "@/domain/learning-station/contracts";
import { Feedback, Mark, StationIcon } from "./feedback";
import { playCue, useStationCues } from "./station-cue";
import { readStation } from "./station-sound";
import { PracticeHistory, practiceName, setName } from "./practice-path";

import { StudioLesson } from "./studio-lesson";
import { StationHelp } from "./station-help";
import Link from "next/link";


type PendingWrite = { kind: "event" | "advance"; requestId: string; runId: string; instanceId?: string; action?: LearningEventAction; selectedTokenIds?: string[] };

class PracticeConflict extends Error {}

async function send(payload: Record<string, unknown>) {
  const response = await fetch("/api/learning-station", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 409) throw new PracticeConflict(data.error);
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "learning_station_unavailable");
  return data as LearningActionReply | LearningRunView;
}

function PracticeBlock({ onCheck, onForward, authoredCount, run, viewId, onView, error, pending, onBegin, onEvent, onAdvance, onRetry, onClearError }: {
  onCheck: () => void;
  authoredCount: number;
  run: LearningRunView | null;
  viewId: string | null;
  onView: (id: string) => void;
  error: string | null;
  pending: PendingWrite | null;
  onBegin: () => void;
  onEvent: (question: LearningQuestionView, action: LearningEventAction, selected: string[]) => void;
  onAdvance: () => void;
  onForward: (id: string) => void;
  onRetry: () => void;
  onClearError: () => void;
}) {
  const [localSelections, setLocalSelections] = useState<Record<string, string[]>>({});
  const location = useRef<HTMLParagraphElement>(null);
  function browse(id: string) {
    onView(id);
    location.current?.focus();
  }
  function restart() {
    if (window.confirm("Retake the starting sentences from the beginning? Your saved sets stay in Practice history. This does not add another set.")) onBegin();
  }
  const active = run?.instances.find((question) => question.id === run.activeInstanceId) ?? null;
  const viewed = run?.instances.find((question) => question.id === viewId) ?? null;
  const question = viewed ?? active ?? run?.instances.at(-1) ?? null;
  const readOnly = Boolean(question && question.id !== (active?.id ?? run?.instances.at(-1)?.id));
  const draftKey = question ? question.id + "/" + question.events.length : "";
  const draft = question?.closed ? undefined : localSelections[draftKey];
  const selected = draft ?? question?.currentSelection ?? [];

  function toggle(id: string) {
    if (!question) return;
    setLocalSelections((current) => {
      const selectedNow = current[draftKey] ?? question.currentSelection;
      return { ...current, [draftKey]: selectedNow.includes(id) ? selectedNow.filter((item) => item !== id) : [...selectedNow, id] };
    });
    onClearError();
  }

  if (!run) return <div className="ls-practice-empty">
    <p>Let’s try {authoredCount} starting sentences to see which parts need attention. Then we can practise in rounds of ten or go straight to the checkpoint.</p>
    <p>We’ll use our earlier choices in this lesson to plan each new round.</p>
    <button type="button" className="button button-primary" onClick={onBegin} disabled={Boolean(pending)}>Try the starting sentences</button>
  </div>;

  if (!question) return <div className="ls-practice-empty">
    <p>This saved run has no available question. Your earlier runs remain unchanged.</p>
    <button type="button" className="button button-primary" onClick={restart} disabled={Boolean(pending)}>Retake the starting sentences</button>
  </div>;

  const group=run.instances.filter(item=>item.batch===question.batch);
  const latestAnswer = question.events.some(e => e.type === "answer" || e.type === "revision");
  const event = question.events.at(-1);
  const signal = draft ? null : question.signal;
  const kind = draft ? null : question.revealed ? "revealed" : signal?.kind ??
    (event?.type === "clue" ? "clue" : event?.type === "uncertainty" ? "unsure" : null);
  const detail = kind === "revealed" && question.solution ? question.solution.text + ". " + question.solution.basis
    : kind === "correct" ? "We found the whole subject."
    : kind === "partial" ? "Keep the checked words. What else belongs with them?"
    : kind === "incorrect" ? "Tap the crossed word to remove it. Who or what is this about?"
    : kind === "unsure" ? "We can keep going. Let’s try another sentence together."
    : kind === "clue" ? question.clue ?? "Who or what is this about?" : "";
  const labels = question.answeredCorrectly && !question.revealed ? question.labels ?? null : null;
  const roles = wordRoles(labels, question.tokens.map(token => token.text));
  const tiles = question.tokens.map((token, index) => {
    const pressed = selected.includes(token.id);
    const mark = question.revealed ? question.solution?.tokenIds.includes(token.id) ? "revealed" : undefined
      : signal?.marked.includes(token.id) ? signal.kind === "incorrect" ? "incorrect" : "correct"
      : pressed ? "selected" : undefined;
    const role = roles[index];
    const label = [token.text, role, mark === "selected" ? undefined : mark].filter(Boolean).join(", ");
    return <WordTile key={token.id} role={role} index={index}><button type="button" data-mark={mark} aria-label={label}
      disabled={readOnly || question.closed || Boolean(pending)} aria-pressed={question.revealed ? undefined : pressed}
      onClick={() => toggle(token.id)}>
      {token.text}{mark && <Mark kind={mark} />}
    </button></WordTile>;
  });
  const spoken = kind === "correct" ? "That’s right!" : kind === "partial" ? "Partly right."
    : kind === "incorrect" ? "Let’s try again." : kind === "revealed" ? "Answer revealed." : "";
  return <div className="ls-practice-shell">
    <article className="ls-question" aria-labelledby="ls-question-prompt">
      <div className="station-position">
        <p ref={location} tabIndex={-1} aria-live="polite">
          {readOnly && "Review · "}{practiceName(run)} · {setName(question.batch)}
        </p>
        <label className="station-picker">
          Sentence {group.indexOf(question) + 1} of {group.length} <span aria-hidden="true">⌄</span>
          <select disabled={Boolean(pending)} aria-label="Choose a sentence" value={question.id}
            onChange={event => { playCue("tap"); onView(event.target.value); }}>
            {group.map((item,i) =>
              <option key={item.id} value={item.id} disabled={!item.closed && item.id!==active?.id}>
                Sentence {i+1}{item.closed?" · saved":item.id===active?.id?" · current":" · up next"}
              </option>)}
          </select>
        </label>
      </div>
      <div className="station-track" aria-label="Sentence progress">{group.map(item=>
        <span key={item.id} aria-current={item.id===question.id?"step":undefined} data-saved={item.closed} />)}</div>
      {question.cue && <p>{question.cue}</p>}
      <div className="station-listen-row">
        <h3 id="ls-question-prompt">{question.prompt}</h3>
        <button type="button" className="station-read" onClick={() => readStation([question.prompt, question.sentence, spoken, detail].join(" "))}>
          <StationIcon kind="listen"/> Listen
        </button>
      </div>
      <div className={roles.length ? "ls-token-row role-map" : "ls-token-row"} role="group" aria-label="Sentence words">
        {roles.length && labels ? <SubjectLabels labels={labels} tiles={tiles} /> : tiles}
      </div>
      {kind && <div key={question.id + question.events.length} data-response={kind}>
        {kind === "unsure" ? <p role="status">❔ {detail}</p> : <Feedback kind={kind} detail={detail} />}
      </div>}


      {!readOnly && !question.closed && <div className="ls-question-actions">
        <button type="button" className="button button-primary" data-station-cue="check" disabled={!selected.length || Boolean(pending)} onClick={() => onEvent(question, "answer", selected)}><StationIcon kind={kind === "incorrect" ? "retry" : "correct"} /> {pending?.action === "answer" && !error ? "Checking…" : latestAnswer ? "Save a revision" : "Check this group"}</button>
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "clue", selected)}><StationIcon kind="clue" /> Give me a clue</button>
        <details key={question.id} className="ls-more"><summary>More options</summary>
          <div className="ls-question-actions">
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "uncertainty", [])}>I’m not sure</button>
        <button type="button" className="button button-quiet" disabled={Boolean(pending)} onClick={() => onEvent(question, "reveal", [])}><StationIcon kind="revealed" /> Reveal answer</button>
        <button type="button" className="button button-quiet" disabled={!selected.length || Boolean(pending)} onClick={() => setLocalSelections((current) => ({ ...current, [draftKey]: [] }))}>Clear</button>
          </div>
        </details>
      </div>}
      {readOnly && <button className="button button-primary" disabled={Boolean(pending)} data-station-cue="silent" onClick={() => {
        if (active && group[group.indexOf(question)+1]?.id === active.id) onForward(question.id);
        browse(active?.id ?? run.instances.at(-1)!.id);
      }}><StationIcon kind="next" /> {active && group[group.indexOf(question)+1]?.id===active.id ? "Next sentence" :
          active ? "Resume " + setName(active.batch) + " · Sentence " + (run.instances.filter(item => item.batch === active.batch && item.closed).length + 1) : "Return to the last sentence"}</button>}
      {question.closed && group.every(item=>item.closed) && (question.batch===-2 || (run.canAdvance && question.batch === run.instances.at(-1)?.batch)) && <div className="station-finish">
        <RoundReflection items={group} currentId={question.id} />
        <div className="ls-question-actions">
          {question.batch===-2 && !run.practices.runs.some(r=>r.sets.some(s=>s.batch===-2 && s.saved<s.total)) &&
            <button type="button" className="button button-quiet" disabled={!!pending} onClick={onCheck}>Try a fresh checkpoint</button>}
          <Link className="button button-quiet" href="/dashboard">Browse activities</Link>
          <Link href="/vocabulary" className="button button-quiet">Explore Word Studio</Link>
          {run.canAdvance && question.batch === run.instances.at(-1)?.batch && <button type="button" className="button button-primary" disabled={Boolean(pending)} onClick={onAdvance}>Give me 10 more sentences to practice!</button>}
        </div>

      </div>}
      {error && pending && <div className="ls-write-error" role="alert"><span>That change was not confirmed. Your saved question is still available.</span>{pending && <button type="button" className="button button-quiet" data-station-cue="silent" onClick={onRetry}>Retry this same action</button>}</div>}
      {question.events.length > 0 && <details key={question.id} className="ls-response-history">
        <summary>Saved choices for this sentence ({question.events.length})</summary>
        <ol>
          {question.events.map((event, index) => {
            const phrase = question.tokens.filter(token => event.selectedTokenIds.includes(token.id)).map(token => token.text).join(" ");
            const label = event.type === "uncertainty" ? "Not sure"
              : event.type === "clue" ? "Clue requested" + (phrase ? " for “" + phrase + "”" : "")
                : event.type === "reveal" ? "Worked explanation opened"
                  : `${event.type === "revision" ? "Revision" : "Selection"}: ${phrase || "No words selected"}${event.correct ? " · matches the complete subject" : event.correct === false ? " · still under revision" : ""}`;
            return <li key={`${event.createdAt}-${index}`}><time dateTime={event.createdAt}>{new Date(event.createdAt).toLocaleString("en-GB")}</time>{label}</li>;
          })}
        </ol>
      </details>}
    </article>
    <PracticeHistory run={run} viewedId={question.id} onView={browse} onBegin={onBegin} busy={Boolean(pending)} />
    {run.instances.some(item=>item.events.length>0) &&
      <StationHelp key={run.runId+":"+run.instances.length+":"+run.instances.reduce((n,item)=>n+item.events.length,0)}
        report stage="practice" context={{runId:run.runId,instanceId:question.id}}/>}
  </div>;
}

export function SubjectStation({authoredCount}:{authoredCount:number}) {
  const router = useRouter();
  const practiceRoot = useRef<HTMLDivElement>(null);
  const cues = useStationCues(practiceRoot);
  const forwardFrom = useRef<string | null>(null);
  const leave = () => {
    cues.cancel();
    forwardFrom.current = null;
  };
  const [run, setRun] = useState<LearningRunView | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recovery, setRecovery] = useState<"refreshing" | "failed" | "updated" | null>(null);
  const [pending, setPending] = useState<PendingWrite | null>(null);

  const selectView = useCallback((instanceId: string | null, runId?: string) => {
    setViewId(instanceId);
    const query = new URLSearchParams(window.location.search);
    if (runId) query.set("runId", runId);
    if (instanceId) query.set("instanceId", instanceId);
    else query.delete("instanceId");
    const search = query.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const runId = query.get("runId");

    let cancelled = false;
    fetch(runId ? `/api/learning-station?runId=${encodeURIComponent(runId)}` : "/api/learning-station", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "learning_station_unavailable");
        if (!cancelled && data) {
          const restored = data as LearningRunView;
          const requestedView = query.get("instanceId");
          selectView(restored.instances.some((item) => item.id === requestedView && (item.closed || item.id===restored.activeInstanceId))
            ? requestedView
            : restored.activeInstanceId ?? restored.instances.at(-1)?.id ?? null, restored.runId);
          setRun(restored);
          try {
            const raw = sessionStorage.getItem(`learning-station-pending-${restored.runId}`);
            if (raw) {setPending(JSON.parse(raw) as PendingWrite);setError("retry_pending");}
          } catch { /* The server remains the source of truth when session storage is unavailable. */ }
        }
      })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "learning_station_unavailable"); })
      .finally(() => { if (!cancelled) { setLoading(false); setRestoring(false); } });
    return () => { cancelled = true; };
  }, [selectView]);

  const begin = useCallback(async (check = false) => {
    const startKey = check ? "subject-check-pending" : "learning-station-pending-start";
    setError(null);
    let requestId: string;
    try {
      const existing = sessionStorage.getItem(startKey);
      requestId = existing ?? crypto.randomUUID();
      sessionStorage.setItem(startKey, requestId);
    } catch { requestId = crypto.randomUUID(); }
    setLoading(true);
    try {
      const created = await send({ kind: check ? "checkpoint" : "begin", requestId }) as LearningRunView;
      try { sessionStorage.removeItem(startKey); } catch { /* nonessential */ }
      setRun(created);

      const instanceId = created.activeInstanceId ?? created.instances.at(-1)?.id ?? null;
      selectView(instanceId, created.runId);
      router.replace(`/dashboard/learning-station?runId=${encodeURIComponent(created.runId)}${instanceId ? `&instanceId=${encodeURIComponent(instanceId)}` : ""}`, { scroll: false });
    } catch (cause) {
      if (cause instanceof Error && cause.message === "station_assignment_required") {
        try { sessionStorage.removeItem(startKey); } catch { /* storage unavailable */ }
      }
      setError(cause instanceof Error ? cause.message : "learning_station_unavailable");
    }
    finally { setLoading(false); }
  }, [router, selectView]);

  const apply = useCallback((reply: LearningActionReply | LearningRunView, keepViewing?: string) => {
    const next = "run" in reply ? reply.run : reply;
    setRun(next);
    selectView(keepViewing ?? next.activeInstanceId ?? next.instances.at(-1)?.id ?? null, next.runId);

  }, [selectView]);

  const refreshPractice = useCallback(async (runId: string) => {
    setRecovery("refreshing");
    try {
      const response = await fetch(`/api/learning-station?runId=${encodeURIComponent(runId)}`, { cache: "no-store" });
      if (response.status === 403) {
        setError("station_assignment_required");
        return;
      }
      if (!response.ok) throw new Error("refresh_failed");
      const latest: LearningRunView = await response.json();
      if (latest.runId !== runId) throw new Error("run_mismatch");
      apply(latest);
      setRecovery("updated");
    } catch {
      setRecovery("failed");
    }
  }, [apply]);

  // Opening a completed practice is read-only. Only a confirmed final response
  // can trigger automatic preparation of the first ten.
  const prepareFirstSet = useRef<string | null>(null);
  const submit = useCallback(async (action: PendingWrite, replay = false) => {
    const confirm = action.kind === "event" && action.instanceId
      ? cues.begin(action.instanceId, replay) : null;
    if (action.kind === "event") forwardFrom.current = null;
    const key = `learning-station-pending-${action.runId}`;
    setRecovery(null);
    setPending(action);
    setError(null);
    try { sessionStorage.setItem(key, JSON.stringify(action)); } catch { /* memory still retains the action */ }
    try {
      const reply = await send(action);
      const next = "run" in reply ? reply.run : reply;
      if (action.kind === "event" && next.canAdvance && next.instances[0]?.batch !== -2 && !next.instances.some(item => item.kind === "generated")) {
        prepareFirstSet.current = next.runId;
      }
      const saved = next.instances.find(item => item.id === action.instanceId);
      const firstSet = action.kind === "advance" && run?.instances[0]?.batch !== -2 && !run?.instances.some(item=>item.kind==="generated");
      apply(reply, firstSet ? viewId ?? undefined : action.instanceId);
      const result = action.action === "answer" ? saved?.signal?.kind ?? null : null;
      if (next.runId === action.runId && saved && confirm?.(result, next.canAdvance)) {
        forwardFrom.current = saved.closed ? saved.id : null;
      }
    } catch (cause) {
      if (cause instanceof Error && cause.message === "station_assignment_required") {
        try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
        setPending(null);
        setError(cause.message);
        return;
      }
      if (!(cause instanceof PracticeConflict)) {
        // Network loss may follow a successful commit. Keep the same request ID.
        setError("retry_pending");
        return;
      }
      // A rejected request must never be replayed on reload.
      try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
      setPending(null);
      await refreshPractice(action.runId);
      return;
    }
    try { sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
    setPending(null);
  }, [apply, refreshPractice, run, viewId, cues]);

  const advance = useCallback(() => {
    if (run) return submit({kind:"advance",runId:run.runId,requestId:crypto.randomUUID()});
  }, [run, submit]);

  const current = run?.instances.find(item => item.id === viewId) ?? run?.instances.find(item => item.id===run.activeInstanceId) ?? run?.instances.at(-1);
  useEffect(()=>{
    if(!run || pending || error || recovery === "refreshing" || recovery === "failed" || !run.canAdvance || run.instances.some(item=>item.kind==="generated") || prepareFirstSet.current !== run.runId) return;
    prepareFirstSet.current = null;
    void advance();
  },[run,pending,error,recovery,advance]);

  if (error === "station_assignment_required") return <section role="alert" className="ls-clue">
    <h2>Learning Station access has changed</h2>
    <p>Ask your teacher to assign Learning Station again. Your saved practice is still here.</p>
  </section>;

  if (restoring) return <p role="status">Opening your Learning Station…</p>;

  const items = run?.instances ?? [];
  const group = items.filter(item=>item.batch===current?.batch);
  const checking = current?.batch === -2;
  const rounds = run?.practices.runs.flatMap(entry=>entry.sets.map(round=>({...round,id:entry.id}))) ?? [];
  const regular = rounds.filter(r=>r.batch!==-2);
  const back = regular.find(r=>r.saved<r.total) ?? regular[0];
  return <div className="ls-visit">
    {error && !pending && <p role="alert" className="ls-write-error">{error === "check_exhausted" ? "We’ve tried all the available checkpoint sentences. Let’s review a previous one." : error === "run_unavailable" ? "This saved practice is not available for this account." : "We couldn’t load the practice. Please try again."}</p>}
    <StudioLesson key={checking ? "check" : "work"} onMove={leave}
      position={current ? setName(current.batch) + " · Sentence " + (group.indexOf(current) + 1) : undefined}
      checking={checking} checked={rounds.some(r=>r.batch===-2 && r.saved===r.total)}
      returnPath={back ? <a className="button button-primary" href={"?runId="+back.id+"&instanceId="+back.targetId}>Open saved sentences →</a> :
        <button className="button button-primary" type="button" disabled={loading||!!pending} onClick={()=>void begin()}>Try the starting sentences</button>}
      finish={<SubjectFinish run={run} start={()=>void begin(true)} busy={loading||!!pending}/>} progress={{started:Boolean(run),done:group.filter(item=>item.closed).length,total:group.length,label:setName(group[0]?.batch ?? 0)}}
      help={stage=><StationHelp key={stage+current?.id} stage={stage} context={stage==="practice"&&run&&current?{runId:run.runId,instanceId:current.id}:undefined}/>}
      practice={<div ref={practiceRoot}>
        {recovery === "updated" && <div className="ls-clue ls-sync" role="status">
          <span>We’ve opened the latest saved practice. Your last change in this tab wasn’t saved.</span>
          <button className="button button-quiet" onClick={() => setRecovery(null)}>Got it</button>
        </div>}
        {recovery === "failed" && run ? <div className="ls-write-error" role="alert">
          We couldn’t open the latest practice. Your last change wasn’t saved.
          <button className="button button-quiet" onClick={() => void refreshPractice(run.runId)}>Reload practice</button>
        </div> : loading || recovery === "refreshing" ? <p role="status">Opening our practice…</p> : <PracticeBlock onCheck={()=>void begin(true)} authoredCount={authoredCount} run={run} viewId={viewId} onView={id => { forwardFrom.current = null; selectView(id); }}
        onForward={id => { if (forwardFrom.current === id) cues.next(); }} error={error} pending={pending} onBegin={() => void begin()} onEvent={(question, action, selectedTokenIds) => void submit({kind:"event",requestId:crypto.randomUUID(),runId:run!.runId,instanceId:question.id,action,selectedTokenIds})} onAdvance={() => void advance()} onRetry={() => pending && void submit(pending, true)} onClearError={() => setError(null)} />}
        {pending?.kind==="advance" && !error && <p role="status">Let’s get ten more sentences ready…</p>}
      </div>} />
  </div>;
}
