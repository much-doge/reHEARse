import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AttemptRow } from "@/lib/attempt-history";
import { AnsweredQuestions, AttemptResultSummary, MissedQuestions, type ManagedCandidate } from "./resources";

export function HistoryDialog({ title, children, close, locked = false, wide = false }: {
  title: string; children: ReactNode; close: () => void; locked?: boolean; wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    node.showModal();
    return () => {
      node.close();
      if (opener?.isConnected) requestAnimationFrame(() => opener.focus({ preventScroll: true }));
    };
  }, []);
  return <dialog ref={dialog} aria-label={title} className={`ah-dialog${wide ? " ah-review" : ""}`}
    onCancel={(event) => { event.preventDefault(); if (!locked) close(); }}>
    <div className="ah-row ah-dialog-head">
      <h2>{title}</h2>
      <button className="ah-btn ah-quiet" aria-label="Close dialog" disabled={locked} onClick={close}>×</button>
    </div>
    {children}
  </dialog>;
}

type Root = ManagedCandidate["attempts"][number];
type Summary = Pick<Root, "id" | "number" | "archivedAt" | "status"> & {
  retakes: Pick<Root["retakes"][number], "id" | "section" | "number" | "teacherIssuedRestart" | "archivedAt">[];
};

const target = (row: AttemptRow) => ({
  resourceId: row.assignedResourceId, assignmentId: row.assignmentId, candidateActorId: row.actorId,
});

function AssignmentReview({ row, attempt }: { row: AttemptRow; attempt: Root }) {
  const props = { resourceId: row.assignedResourceId, candidateActorId: row.actorId };
  const current = attempt.effectiveResult ?? attempt.result;
  return <>
    <h3>{attempt.effectiveResult ? "Recalculated result" : "Original result"}</h3>
    {current ? <AttemptResultSummary result={current} /> : <p>{attempt.status === "completed" ? "Result unavailable." : "Attempt in progress."}</p>}
    {attempt.effectiveResult && <details className="ptc-answer-review">
      <summary>Original completed result</summary><AttemptResultSummary result={attempt.result} />
    </details>}
    <details open className="ptc-answer-review">
      <summary>Submitted answers · original attempt</summary>
      <AnsweredQuestions {...props} attempt={attempt} />
    </details>
    {attempt.result && <details className="ptc-answer-review">
      <summary>Missed questions and answer key · original attempt</summary>
      <MissedQuestions {...props} result={attempt.result} attemptId={attempt.id} />
    </details>}
    {attempt.retakes.map(retry => <details key={retry.id} className="ptc-answer-review">
      <summary>{retry.section} {retry.teacherIssuedRestart ? "reset" : "practice"} {retry.number} · {retry.archivedAt ? "Archived" : retry.status === "completed" ? "Completed" : "In progress"}</summary>
      {retry.result ? <>
        <AttemptResultSummary result={retry.result} />
        <details className="ptc-answer-review">
          <summary>Submitted answers</summary>
          <AnsweredQuestions {...props} attempt={{ ...retry, scope: retry.section, deliveryScope: attempt.deliveryScope, retakes: [] }} />
        </details>
        <details className="ptc-answer-review">
          <summary>Missed questions and answer key</summary>
          <MissedQuestions {...props} result={retry.result} attemptId={retry.id} />
        </details>
      </> : <p>No submitted result.</p>}
    </details>)}
  </>;
}

function useAssignment(row: AttemptRow, preview: boolean) {
  const [assignment, setAssignment] = useState<{ attempts: Summary[]; review?: Root } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(target(row));
    if (preview) params.set("view", "restart-preview");
    else params.set("attemptId", row.id);
    async function load() {
      const response = await fetch(`/api/test-center/teaching?${params}`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error();
      if (preview) {
        const { candidate } = await response.json() as { candidate: { attempts: Summary[] } };
        if (!candidate.attempts.some(item => item.id === row.id && !item.archivedAt)) throw new Error();
        if (!controller.signal.aborted) setAssignment({ attempts: candidate.attempts });
      } else {
        const { candidate } = await response.json() as { candidate: ManagedCandidate };
        const review = candidate.attempts.find(item => item.id === row.id);
        if (!review) throw new Error();
        if (!controller.signal.aborted) setAssignment({ attempts: [], review });
      }
    }
    load().catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [row, preview]);
  return { assignment, failed };
}

type Action = "manage" | "review" | "reset" | "restart";
const titles = { manage: "Manage attempt", review: "Answer review", reset: "Reset one section?", restart: "Restart this assignment?" };

export function AttemptActions({ row, onChange }: { row: AttemptRow; onChange: (message: string) => void }) {
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const sections = row.scope === "full" ? ["listening", "structure", "reading"] : [row.scope];
  const available = sections.filter(s => !row.pendingSections.includes(s));
  const [section, setSection] = useState(available[0] ?? "");
  const close = () => { setAction(null); setError(""); };

  async function confirm(expectedAttemptIds?: string[]) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const payload = expectedAttemptIds
        ? { action: "archive_candidate_attempts", expectedAttemptIds }
        : { action: "reset_candidate_section", parentAttemptId: row.id, section };
      const response = await fetch("/api/test-center/teaching", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target(row), ...payload }),
      });
      const data = await response.json();
      if (!response.ok || !(expectedAttemptIds ? data.archive : data.restart)) {
        setError(data.error === "active_attempt_exists" ? "An attempt is already in progress." : "The attempt may have changed or access has ended.");
        return;
      }
      close();
      onChange(expectedAttemptIds
        ? "The assignment’s attempts were archived. The participant can start again."
        : data.restart.existing ? "This section reset is already in progress." : "Section reset issued. The original result is preserved.");
    } catch {
      setError("We couldn’t confirm the change. Check the latest history before trying again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <>
    <div className="ah-actions">
      <button className="ah-btn ah-primary" onClick={() => setAction("review")}>Review answers</button>
      {row.status !== "archived" && <button className="ah-btn" onClick={() => setAction("manage")}>Manage ⌄</button>}
    </div>
    {action && <HistoryDialog key={action} title={titles[action]} locked={busy} close={close} wide={action === "review"}>
      <div className="ah-context"><strong>{row.name}</strong> · {row.email}<br />{row.resourceTitle} · {row.assignmentTitle} · Attempt {row.number}</div>
      {error ? <><p role="alert">{error}</p><button className="ah-btn" onClick={() => { close(); onChange(""); }}>Refresh history</button></> :
        action === "manage" ? <>
          {row.status !== "completed" ? <p>Section resets are available after submission.</p> :
            available.length > 0 && <button className="ah-option" onClick={() => setAction("reset")}>Reset one section →</button>}
          {row.pendingSections.length > 0 && <p>Reset in progress · {row.pendingSections.join(", ")}</p>}
          <button className="ah-option" onClick={() => setAction("restart")}>Restart assignment →</button>
        </> : action === "reset" ? <>
          <label className="ah-field">Section
            <select value={section} disabled={busy} onChange={event => setSection(event.target.value)}>
              {available.map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
            </select>
          </label>
          <p>The participant will redo this entire section. Completion updates the current score and preserves the original submission.</p>
          <div className="ah-actions">
            <button className="ah-btn" disabled={busy} onClick={close}>Cancel</button>
            <button className="ah-btn ah-primary" disabled={busy || !available.includes(section)} onClick={() => void confirm()}>{busy ? "Saving…" : "Confirm reset"}</button>
          </div>
        </> : <AssignmentDetail row={row} preview={action === "restart"} confirm={confirm} busy={busy} close={close} refresh={() => { close(); onChange(""); }} />}
    </HistoryDialog>}
  </>;
}

function AssignmentDetail({ row, preview, confirm, busy, close, refresh }: {
  row: AttemptRow; preview: boolean; confirm: (ids: string[]) => void; busy: boolean; close: () => void; refresh: () => void;
}) {
  const { assignment, failed } = useAssignment(row, preview);
  if (failed) return <><p role="alert">Couldn’t load this attempt. Access or its status may have changed.</p><button className="ah-btn" onClick={refresh}>Refresh history</button></>;
  if (!assignment) return <p role="status">Loading assignment…</p>;
  if (assignment.review) return <AssignmentReview row={row} attempt={assignment.review} />;
  const roots = assignment.attempts.filter(item => !item.archivedAt);
  const children = assignment.attempts.flatMap(item => item.retakes.filter(retry => !retry.archivedAt));
  const ids = [...roots, ...children].map(item => item.id);
  return <>
    <p>All current attempts for this assignment will be archived. Answers and results stay in history. The participant can start again.</p>
    <ul>{assignment.attempts.map(item => <li key={item.id}>
      Attempt {item.number}{item.archivedAt ? " (already archived)" : item.status === "completed" ? " · completed" : " · in progress"}
      {item.retakes.filter(retry => !retry.archivedAt).map(retry => <div key={retry.id}>↳ {retry.section} {retry.teacherIssuedRestart ? "reset" : "practice"} {retry.number}</div>)}
    </li>)}</ul>
    <div className="ah-actions">
      <button className="ah-btn" disabled={busy} onClick={close}>Cancel</button>
      <button className="ah-btn ah-primary" disabled={busy || !ids.length} onClick={() => void confirm(ids)}>{busy ? "Saving…" : "Archive and restart"}</button>
    </div>
  </>;
}
