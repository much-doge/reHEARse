"use client";

import { useEffect, useState } from "react";
import type { FollowupQueueItem, FollowupReason } from "@protefl/adapters/postgres-attempt-history";
import "./attempt-followups.css";

type Props = { onOpenAttempt?: (item: FollowupQueueItem) => void; attemptId?: string; onSaved?: () => void };
const names = { result_unavailable: "Submitted result unavailable", reset_due: "Teacher reset due soon", unfinished: "No activity for 24 hours", reset_monitoring: "Teacher reset is in progress", recent_activity: "Recorded in the last 15 minutes", multiple_assignments: "Multiple active assignments" };
const suggestions = {
  result_unavailable: "Check submission processing before restarting the test.",
  reset_due: "Check whether the participant can finish the reset in time.",
  unfinished: "Check the last checkpoint and ask whether the participant can resume.",
  reset_monitoring: "A section is open for another sitting.",
  recent_activity: "A recorded event does not indicate online status.",
  multiple_assignments: "Overlapping assignments may be intentional.",
};
function waitLabel(item: FollowupQueueItem) {
  if (!item.dueAt || Date.parse(item.dueAt) > Date.now() + 86_400_000) return "Wait 1 day";
  return Date.parse(item.dueAt) > Date.now() ? "Wait until deadline" : null;
}
const tabs = ["open", "monitoring", "waiting"] as const;

async function save(attemptId: string, action: "wait" | "open" | "resolve", reason: FollowupReason | null) {
  const response = await fetch("/api/test-center/attempts/followups", { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action === "wait" ? { operation: "save", attemptId, action, reason, nextCheckAt: new Date(Date.now() + 86_400_000).toISOString() } : { operation: "save", attemptId, action, reason, nextCheckAt: null }) });
  if (!response.ok) throw new Error("save_failed");
}

export function AttemptFollowups({ onOpenAttempt, attemptId, onSaved }: Props) {
  const [items, setItems] = useState<FollowupQueueItem[]>();
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [tab, setTab] = useState<(typeof tabs)[number]>("open");
  const [undo, setUndo] = useState<string>();
  const [busy, setBusy] = useState<string>();
  const [message, setMessage] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/test-center/attempts/followups", { method: "POST", cache: "no-store", signal: controller.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ operation: "list" }) }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json() as { items: FollowupQueueItem[] };
      if (!controller.signal.aborted) { setItems(data.items); setFailed(false); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [version]);
  useEffect(() => {
    const refresh = () => setVersion(value => value + 1);
    window.addEventListener("attempt-followups-change", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { window.clearInterval(timer); window.removeEventListener("attempt-followups-change", refresh); };
  }, []);
  const act = async (id: string, action: "wait" | "open" | "resolve") => {
    setBusy(id); setMessage("");
    try {
      const item = items?.find(value => value.id === id);
      const reason = action === "wait" ? item?.reason === "result_unavailable" ? "awaiting_result" : "check_later"
        : action === "resolve" && (item?.reason === "result_unavailable" || item?.reason === "reset_due" || item?.reason === "unfinished") ? item.reason : null;
      await save(id, action, reason);
      setUndo(action === "wait" ? id : undefined); window.dispatchEvent(new Event("attempt-followups-change")); onSaved?.(); setMessage(action === "resolve" ? "Follow-up marked resolved." : action === "wait" ? "Moved to Waiting. Check again within a day or by the deadline." : "Follow-up returned to Open.");
    }
    catch { setMessage("Couldn’t save this follow-up. Try again."); }
    finally { setBusy(undefined); }
  };
  if (attemptId) {
    const item = items?.find(value => value.id === attemptId);
    return <div className="afu-inline" aria-busy={!items && !failed}>
      <h3>Teacher follow-up</h3>
      {failed ? <p role="alert">Follow-up state unavailable. <button type="button" onClick={() => setVersion(v => v + 1)}>Retry</button></p>
        : !items ? <p role="status">Loading follow-up state…</p>
          : <><p>{item ? `${names[item.reason]} · ${item.queue === "waiting" ? `Waiting until ${new Date(item.nextCheckAt!).toLocaleString("en-GB", { timeZone: "Asia/Jakarta" })} WIB` : item.queue === "open" ? "Open" : "Monitoring"}` : "No open follow-up recorded for this attempt."}</p>
            <div className="afu-actions">{item?.queue === "open" && waitLabel(item) && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(attemptId, "wait")}>{waitLabel(item)}</button>}
              {item?.queue === "waiting" && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(attemptId, "open")}>Return to open</button>}
              {!!item && item.queue !== "monitoring" && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(attemptId, "resolve")}>Mark resolved</button>}</div></>}
      {message && <p role="status">{message} {undo && items?.some(item => item.id === undo && item.queue === "waiting") && <button className="ah-btn" type="button" disabled={!!busy} onClick={() => void act(undo,"open")}>Undo</button>}</p>}
    </div>;
  }
  const visible = (items ?? []).filter(item => item.queue === tab);
  const counts = Object.fromEntries(tabs.map(name => [name, (items ?? []).filter(item => item.queue === name).length]));
  return <section className="afu-board" aria-labelledby="afu-title" aria-busy={!items && !failed}>
    <div className="afu-board-head"><div><span className="ah-kicker">Teacher workspace</span><h2 id="afu-title">Follow-up queue</h2><p>One row per attempt. Missing results come first, followed by resets due soon and inactive attempts.</p></div><button type="button" className="ah-btn" onClick={() => setVersion(value => value + 1)}>Refresh</button></div>
    <nav className="afu-tabs" aria-label="Follow-up status">{tabs.map(name => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name[0].toUpperCase() + name.slice(1)} · {failed || !items ? "—" : counts[name]}</button>)}</nav>
    {message && <p role="status">{message} {undo && items?.some(item => item.id === undo && item.queue === "waiting") && <button className="ah-btn" type="button" disabled={!!busy} onClick={() => void act(undo,"open")}>Undo</button>}</p>}
    {failed ? <div className="afu-empty" role="alert">Follow-up queue unavailable. Counts are not available. <button type="button" onClick={() => setVersion(value => value + 1)}>Retry</button></div>
      : !items ? <p role="status">Loading follow-ups…</p>
        : visible.length ? <div className="afu-list">{visible.map(item => <article className="afu-item" key={item.id}>
          <div><h3>{item.name}</h3><p>{item.resourceTitle} · {item.assignmentTitle}</p><strong>{names[item.reason]}</strong><p>{suggestions[item.reason]}</p><small>Last recorded activity · {new Date(item.activityAt).toLocaleString("en-GB", { timeZone: "Asia/Jakarta" })} WIB</small>{item.queue === "waiting" && <small>Waiting until {new Date(item.nextCheckAt!).toLocaleString("en-GB", { timeZone: "Asia/Jakarta" })} WIB · {item.followupReason?.replaceAll("_", " ")}</small>}</div>
          {item.reason === "reset_due" && item.dueAt && <small>Assignment deadline · {new Date(item.dueAt).toLocaleString("en-GB", { timeZone: "Asia/Jakarta" })} WIB</small>}
          <div className="afu-actions">{onOpenAttempt && <button type="button" className="ah-btn afu-open" onClick={() => onOpenAttempt(item)}>Open attempt</button>}
            {item.queue === "open" && waitLabel(item) && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(item.id, "wait")}>{waitLabel(item)}</button>}
            {item.queue === "waiting" && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(item.id, "open")}>Return to open</button>}
            {item.queue !== "monitoring" && <button type="button" className="ah-btn" disabled={!!busy} onClick={() => void act(item.id, "resolve")}>Resolve</button>}</div>
        </article>)}</div> : <div className="afu-empty"><h3>No {tab} follow-ups</h3><p>When an attempt needs a teacher check, it will appear here.</p></div>}
  </section>;
}
