import type { LearningRunView } from "@/domain/learning-station/contracts";
import { practicePosition } from "@/domain/learning-station/practice-position";
import "./practice-path.css";

export function setName(batch: number) {
  return batch < 0 ? "Earlier practice" : batch ? "Practice set " + batch : "Starting sentences";
}

export function PracticePath({run, viewedId, onView, busy}: {
  run: LearningRunView; viewedId: string; onView: (id: string) => void; busy: boolean;
}) {
  const { sets, current, live, livePosition } = practicePosition(run.instances, viewedId);
  const reviewing = current.id !== viewedId && live[livePosition - 2]?.id !== viewedId;

  return <nav className="practice-path" aria-label="Practice sets">
    <div className="practice-path-links">
      {Array.from(sets, ([batch, items]) => {
        const isLive = batch === current.batch;
        const target = isLive ? current : items[0];
        const open = items.some(item=>item.id===viewedId);
        return <button type="button" key={batch} disabled={busy || (open && !isLive)} aria-pressed={open}
          aria-current={isLive?"step":undefined} aria-label={setName(batch) + (isLive ? " · Current" : " · Saved")} onClick={()=>onView(target.id)}>
          {isLive && !run.canAdvance ? "● " : "✓ "}{batch > 0 ? "Set " + batch : batch ? "Earlier" : "Start"}
          {isLive && !run.canAdvance ? " · Now" : ""}
        </button>;
      })}
      <span>→ {current.batch > 0 ? "Next · 10" : "Set 1 · 10"}</span>
    </div>
    {reviewing ? <button type="button" disabled={busy} className="practice-resume" onClick={()=>onView(current.id)}>
      {run.canAdvance ? "Return to " : "Resume "}{setName(current.batch)} · Sentence {livePosition} of {live.length} →
    </button> : <p>{run.canAdvance ? (current.batch ? "Set finished. Take a break or choose another 10 below." : "We’re getting the next 10 sentences ready.") : current.batch === 0
      ? "We’ll get 10 more sentences automatically when we finish."
      : "Finish this set to unlock another 10. We can keep practising in sets of 10."}</p>}
  </nav>;
}


export function PracticeHistory({run, busy}: {run: LearningRunView; busy: boolean}) {
  const runs = run.practices.runs;
  if (runs.length < 2) return null;
  return <div className="practice-path-head">
    <label htmlFor="station-runs">Saved practices</label>
    <form method="get" action="/dashboard/learning-station"><select id="station-runs" name="runId" aria-label="Saved practices" disabled={busy} value={run.runId}
        onChange={event => event.currentTarget.form?.requestSubmit()}>
        {runs.map((entry,i) => <option key={entry.id} value={entry.id}>Practice {runs.length-i} · {new Date(entry.createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}{i===0?" · newest":""}</option>)}
      </select></form>
  </div>;
}
