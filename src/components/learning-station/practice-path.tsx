import { useLayoutEffect, useId, useRef, useState } from "react";
import type { LearningRunView } from "@/domain/learning-station/contracts";
import { practicePosition } from "@/domain/learning-station/practice-position";
import "./practice-path.css";

export function setName(batch: number) {
  return batch === -2 ? "Subject checkpoint" : batch < 0 ? "Earlier sentences" : batch ? "Round " + batch : "Starting sentences";
}

const topics: Record<string,string> = {
  opening:"Separating time from the subject", modifier:"Keeping identifying phrases",
  head:"Finding the head noun", object:"Subject or object?", verb:"Finding where the verb starts",
  details:"Keeping the little words", support:"Shorter sentences", transfer:"New combinations",
};
type SetSummary = { topic?: string; batch: number; total: number; saved: number; targetId: string };
type HistoryEntry = { id: string; createdAt: string; sets?: readonly SetSummary[] };

export function practiceName(run: LearningRunView) {
  const { runs } = run.practices;
  const index = runs.findIndex(entry => entry.id === run.runId);
  return index < 0 ? "This visit" : "Visit " + (runs.length - index);
}

function Notebook() {
  const id = useId();
  return <svg className="history-book" aria-hidden="true" viewBox="0 0 100 82" fill="none">
    <ellipse cx="50" cy="73" rx="42" ry="5" fill="#153e30" opacity=".09"/>
    <g transform="rotate(-10 50 40)">
      <rect x="16" y="13" width="64" height="57" rx="6" fill="#153e38"/>
      <rect x="19" y="11" width="60" height="55" rx="4" fill="#fff6db"/>
      <path d="M26 61h51m-51 3h51" stroke="#c9b995"/>
      <rect x="16" y="6" width="64" height="54" rx="5" fill="#286952"/>
      <path d="M25 7v52" stroke="#133e37" strokeWidth="2"/>
      <path d="M31 6h10v26l-5-4-5 4" fill="#ffd37a"/>
      <path d="M38 41h26m-26 6h17" stroke="#f7edcf" strokeWidth="2.5" strokeLinecap="round"/>
    </g>
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      <stop stopColor="#2647bc"/><stop offset=".55" stopColor="#6789ff"/><stop offset="1" stopColor="#315ee8"/>
    </linearGradient>
    <g transform="rotate(30 79 40)">
      <rect x="74" y="6" width="10" height="53" rx="2" fill={`url(#${id})`}/>
      <path d="M74 16h10" stroke="#fff1c6" strokeWidth="4"/>
      <path d="M74 58h10l-5 13Z" fill="#e3a970"/><path d="M77 66h4l-2 5Z" fill="#26383c"/>
    </g>
  </svg>;
}

export function PracticeHistory({ run, viewedId, onView, busy, onBegin }: {
  run: LearningRunView; viewedId: string; onView: (id: string) => void; busy: boolean;
  onBegin: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [confirming, setConfirming] = useState(false);
  useLayoutEffect(() => {
    if (dialog.current?.open) dialog.current.querySelector<HTMLButtonElement>(confirming ? ".button-quiet" : ".history-new")?.focus();
  }, [confirming]);
  const { viewed, sets } = practicePosition(run.instances, viewedId);
  const runs: readonly HistoryEntry[] = run.practices.runs;
  // Older lists only describe the loaded practice in detail.
  const entries = runs.map((entry, index) => ({
    ...entry,
    name: "Visit " + (runs.length - index),
    sets: entry.sets ?? (entry.id === run.runId ? Array.from(sets, ([batch, items]) => ({
      batch, total: items.length, saved: items.filter(item => item.closed).length,
      targetId: (items.find(item => !item.closed) ?? items[0]).id,
    })) : []),
  }));
  const unfinished = entries.flatMap(entry => entry.sets.map(set => ({ entry, set })))
    .filter(({entry, set}) => set.batch > 0 && set.saved < set.total &&
      (entry.id !== run.runId || set.batch !== viewed.batch));

  const other = unfinished.find(({entry}) => entry.id === run.runId) ?? unfinished[0];

  function destination(id: string, targetId?: string) {
    const params = new URLSearchParams({runId: id});
    if (targetId) params.set("instanceId", targetId);
    return "/dashboard/learning-station?" + params.toString();
  }

  function control(entry: typeof entries[number], set: SetSummary, shortcut = false) {
    const same = entry.id === run.runId;
    const here = same && viewedId === set.targetId;
    const props = {
      className: shortcut ? "history-resume" : "history-set",
      "aria-current": here ? "location" as const : undefined,
    };
    const finished = set.saved === set.total;
    const name = set.batch > 0 ? "Round " + set.batch : setName(set.batch);
    const content = shortcut ? <>
      <span>Resume {entry.name} · {name}</span>
      <small>Sentence {set.saved + 1} of {set.total} →</small>
    </> : <>
      <span className="history-description">
        <strong>{name}</strong>
        {set.topic && topics[set.topic] && <small>{topics[set.topic]}</small>}
        <small>{set.saved} of {set.total} finished{!finished && " · Sentence " + (set.saved + 1)}</small>
      </span>
      <span className="history-action">{here ? "Viewing" : finished ? "Review" : set.saved ? "Resume" : "Start"}
        {!here && <span aria-hidden="true"> →</span>}
      </span>
    </>;
    return same || busy
      ? <button key={set.batch} {...props} type="button" disabled={busy}
          onClick={() => { dialog.current?.close(); onView(set.targetId); }}>{content}</button>
      : <a key={set.batch} {...props} href={destination(entry.id, set.targetId)}>{content}</a>;
  }

  return <nav className="practice-history" aria-label="Saved work">
    <button type="button" className="history-open" aria-haspopup="dialog" disabled={busy}
      onClick={() => dialog.current?.showModal()}>
      <Notebook /> Practice history
    </button>
    {other && control(other.entry, other.set, true)}
    <dialog className="history-dialog" ref={dialog} aria-labelledby={title}
      onClose={() => setConfirming(false)}>
      <header>
        <div><small>Sentence foundations · 01.01</small>
          <h2 id={title}>{confirming ? "Repeat the starting sentences?" : <>Practice <em>history</em></>}</h2>
        </div>
        <button type="button" className="history-close" aria-label="Close practice history"
          onClick={() => dialog.current?.close()}>×</button>
      </header>
      {confirming ? <div className="history-confirm">
        <p>We’ll repeat the original sentences. Our history and guidance will carry over.</p>
        <div className="ls-question-actions">
          <button className="button button-quiet" type="button" onClick={() => setConfirming(false)}>Go back</button>
          <button className="button button-primary" type="button" disabled={busy}
            onClick={() => { dialog.current?.close(); onBegin(); }}>Retake the starting exercise</button>
        </div>
      </div> : <>
        <div className="history-list">
          <p>A visit starts with the original exercise or a checkpoint. Each extra round gives us ten sentences. Choose a round to review or continue.</p>
          {entries.map(entry => <fieldset key={entry.id}>
            <legend>{entry.name}
              <time dateTime={entry.createdAt}>
                {new Date(entry.createdAt).toLocaleString("en-GB", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" })}
              </time>
            </legend>
            {entry.sets.map(set => control(entry, set))}
            {!entry.sets.length && !busy && <a className="history-set" href={destination(entry.id)}>Open {entry.name}</a>}
          </fieldset>)}
        </div>
        <footer><button className="history-new" type="button" disabled={busy}
          onClick={() => setConfirming(true)}>Retake the starting exercise…</button></footer>
      </>}
    </dialog>
  </nav>;
}
