import type { LearningRunView } from "@/domain/learning-station/contracts";
import { practicePosition } from "@/domain/learning-station/practice-position";
import "./practice-path.css";

export function setName(batch: number) {
  return batch < 0 ? "Earlier sentences" : batch ? "Practice set " + batch : "Starting sentences";
}

type SetSummary = { batch: number; total: number; saved: number; targetId: string };
type HistoryEntry = { id: string; createdAt: string; sets?: readonly SetSummary[] };

export function practiceName(run: LearningRunView) {
  const { runs } = run.practices;
  const index = runs.findIndex(entry => entry.id === run.runId);
  return index < 0 ? "This practice" : "Practice " + (runs.length - index);
}

function setStatus(set: SetSummary) {
  const progress = set.saved + " of " + set.total + " saved";
  return progress + (set.saved < set.total ? " · Sentence " + (set.saved + 1) : " · Review");
}

export function PracticeHistory({ run, viewedId, onView, busy }: {
  run: LearningRunView; viewedId: string; onView: (id: string) => void; busy: boolean;
}) {
  const { viewed, sets } = practicePosition(run.instances, viewedId);
  const runs: readonly HistoryEntry[] = run.practices.runs;
  // Older lists only describe the loaded practice in detail.
  const entries = runs.map((entry, index) => ({
    ...entry,
    name: "Practice " + (runs.length - index),
    sets: entry.sets ?? (entry.id === run.runId ? Array.from(sets, ([batch, items]) => ({
      batch, total: items.length, saved: items.filter(item => item.closed).length,
      targetId: (items.find(item => !item.closed) ?? items[0]).id,
    })) : []),
  }));
  const unfinished = entries.flatMap(entry => entry.sets.map(set => ({ entry, set })))
    .filter(({entry, set}) => set.batch !== 0 && set.saved < set.total &&
      (entry.id !== run.runId || set.batch !== viewed.batch));

  const other = unfinished.find(({entry}) => entry.id === run.runId) ?? unfinished[0];

  function destination(id: string, targetId?: string) {
    const params = new URLSearchParams({runId: id});
    if (targetId) params.set("instanceId", targetId);
    return "/dashboard/learning-station?" + params.toString();
  }

  function control(entry: typeof entries[number], set: SetSummary, shortcut = false) {
    const same = entry.id === run.runId;
    const here = same && viewed.batch === set.batch;
    const props = {
      className: shortcut ? "history-resume" : "history-set",
      "aria-current": here ? "location" as const : undefined,
    };
    const content = <>
      <strong>{shortcut && "Resume " + entry.name + " · "}{setName(set.batch)}</strong>
      <span>{setStatus(set)}{here && " · Viewing"}</span>
    </>;
    return same || busy
      ? <button key={set.batch} {...props} type="button" disabled={busy} onClick={() => onView(set.targetId)}>{content}</button>
      : <a key={set.batch} {...props} href={destination(entry.id, set.targetId)}>{content}</a>;
  }

  return <nav className="practice-history" aria-label="Practice history">
    {other && control(other.entry, other.set, true)}
    <details>
      <summary>Practice history <span>({runs.length})</span></summary>
      <div className="history-list">
        {entries.map(entry => <fieldset key={entry.id}>
          <legend>{entry.name} · <time dateTime={entry.createdAt}>
            {new Date(entry.createdAt).toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })}
          </time></legend>
          <div className="history-sets">
            {entry.sets.map(set => control(entry, set))}
            {!entry.sets.length && !busy && <a className="history-set" href={destination(entry.id)}>Open {entry.name}</a>}
          </div>
        </fieldset>)}
      </div>
    </details>
  </nav>;
}
