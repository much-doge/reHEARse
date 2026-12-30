"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { ManagedScoreCandidate } from "@protefl/adapters/postgres-resources";
import { scoreDelta, scoreHistory, sectionLabel, type ScorePoint } from "./score-history";
import { AttemptResultBreakdown } from "./attempt-result-breakdown";

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${String(date.getUTCDate()).padStart(2, "0")} ${monthNames[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function percentLabel(value: number | null): string {
  return value === null ? "—" : `${value}%`;
}

function deltaLabel(value: number | null): string {
  if (value === null) return "—";
  return value > 0 ? `+${value} pts` : value < 0 ? `${value} pts` : "0 pts";
}

function convertedLabel(values: number[] | null): string {
  if (!values?.length) return "—";
  return values.length === 1 ? String(values[0]) : `${values[0]}–${values.at(-1)}`;
}

function stateLabel(candidate: ManagedScoreCandidate, points: ScorePoint[]): string {
  const active = candidate.attempts.some((attempt) => !attempt.archivedAt && attempt.status === "in_progress");
  if (active) return points.length ? "Retake in progress" : "In progress";
  return points.length ? "Completed" : "Not started";
}

function escapeCsv(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll("\"", "\"\"")}"`;
}

function downloadCsv(candidates: ManagedScoreCandidate[]) {
  const header = ["Participant", "Email", "Resource code", "Package", "Assignment", "Attempt", "Completed at", "Correct", "Total", "Percent", "Converted", "Change", "Listening", "Structure", "Reading", "State"];
  const rows: Array<Array<string | number | null>> = [];
  for (const candidate of candidates) {
    const points = scoreHistory(candidate.attempts);
    if (!points.length) {
      rows.push([candidate.name, candidate.email, candidate.resourceCode, candidate.resourceTitle, candidate.assignmentTitle, "", "", "", "", "", "", "", "", "", "", stateLabel(candidate, points)]);
      continue;
    }
    points.forEach((point, index) => {
      const previous = index > 0 ? points[index - 1] : null;
      rows.push([
        candidate.name,
        candidate.email,
        candidate.resourceCode,
        candidate.resourceTitle,
        candidate.assignmentTitle,
        point.number,
        point.completedAt ?? "",
        point.correct,
        point.total,
        point.percent,
        convertedLabel(point.converted),
        previous ? point.percent - previous.percent : "",
        point.sections.listening ? `${point.sections.listening.correct}/${point.sections.listening.total}` : "",
        point.sections.structure ? `${point.sections.structure.correct}/${point.sections.structure.total}` : "",
        point.sections.reading ? `${point.sections.reading.correct}/${point.sections.reading.total}` : "",
        index === points.length - 1 ? stateLabel(candidate, points) : "Completed",
      ]);
    });
  }
  const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `test-center-scores-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function MiniSparkline({ points }: { points: ScorePoint[] }) {
  if (!points.length) return <span className="ptc-score-muted">—</span>;
  const width = 92;
  const height = 24;
  const padding = 3;
  const innerWidth = width - padding * 2;
  const innerHeight = height - padding * 2;
  const coordinates = points.map((point, index) => {
    const x = points.length === 1 ? width / 2 : padding + (index / (points.length - 1)) * innerWidth;
    const y = padding + (1 - point.percent / 100) * innerHeight;
    return { x, y };
  });
  return <svg className="ptc-score-sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Score trend across ${points.length} attempt${points.length === 1 ? "" : "s"}`}>
    {points.length > 1 && <polyline points={coordinates.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" />}
    {coordinates.map(({ x, y }, index) => <circle key={points[index].attemptId} cx={x} cy={y} r={index === coordinates.length - 1 ? 2.8 : 2} />)}
  </svg>;
}

function ScoreChart({ points }: { points: ScorePoint[] }) {
  if (!points.length) return <div className="ptc-score-empty"><strong>No completed attempt yet</strong><p>The trend appears after the participant submits a scored attempt.</p></div>;
  const width = 760;
  const height = 260;
  const left = 42;
  const right = 18;
  const top = 18;
  const bottom = 44;
  const innerWidth = width - left - right;
  const innerHeight = height - top - bottom;
  const xFor = (index: number) => points.length === 1 ? left + innerWidth / 2 : left + (index / (points.length - 1)) * innerWidth;
  const yFor = (percent: number) => top + (1 - percent / 100) * innerHeight;
  const line = points.map((point, index) => `${xFor(index)},${yFor(point.percent)}`).join(" ");
  const labelEvery = Math.max(1, Math.ceil(points.length / 7));
  return <div className="ptc-score-chart-wrap">
    <svg className="ptc-score-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Score history across ${points.length} completed attempt${points.length === 1 ? "" : "s"}`}>
      <title>Score history by completed attempt</title>
      {[100, 75, 50, 25, 0].map((value) => <g key={value}>
        <line className="ptc-score-grid" x1={left} x2={width - right} y1={yFor(value)} y2={yFor(value)} />
        <text className="ptc-score-axis-label" x={left - 10} y={yFor(value) + 4} textAnchor="end">{value}%</text>
      </g>)}
      {points.length > 1 && <polyline className="ptc-score-line" points={line} fill="none" />}
      {points.map((point, index) => <g key={point.attemptId}>
        <circle className="ptc-score-dot" cx={xFor(index)} cy={yFor(point.percent)} r={4.5}>
          <title>Attempt {point.number}: {point.correct}/{point.total} ({point.percent}%) · {shortDate(point.completedAt)}</title>
        </circle>
        {(index % labelEvery === 0 || index === points.length - 1) && <text className="ptc-score-axis-label" x={xFor(index)} y={height - 18} textAnchor="middle">Attempt {point.number}</text>}
        {(index % labelEvery === 0 || index === points.length - 1) && <text className="ptc-score-axis-label is-date" x={xFor(index)} y={height - 5} textAnchor="middle">{shortDate(point.completedAt)}</text>}
      </g>)}
    </svg>
  </div>;
}

function SectionScores({ point }: { point: ScorePoint }) {
  const sections = Object.entries(point.sections);
  if (!sections.length) return <span className="ptc-score-muted">No section breakdown</span>;
  return <div className="ptc-score-sections">{sections.map(([section, value]) => <span key={section}><b>{sectionLabel(section)}</b> {value.correct}/{value.total}</span>)}</div>;
}

export function ScoreAdministration({ initial }: { initial: ManagedScoreCandidate[] }) {
  const [candidates, setCandidates] = useState(initial);
  const [resourceFilter, setResourceFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(() => initial.find((candidate) => scoreHistory(candidate.attempts).length)?.assignmentId ?? initial[0]?.assignmentId ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [breakdownAttemptId, setBreakdownAttemptId] = useState("");

  const resources = useMemo(() => Array.from(new Map(candidates.map((candidate) => [candidate.resourceId, candidate])).values()), [candidates]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return candidates.filter((candidate) => (resourceFilter === "all" || candidate.resourceId === resourceFilter) && (!needle || [candidate.name, candidate.email, candidate.assignmentTitle, candidate.resourceTitle, candidate.resourceCode].some((value) => value.toLocaleLowerCase().includes(needle))));
  }, [candidates, query, resourceFilter]);
  const selected = filtered.find((candidate) => candidate.assignmentId === selectedId) ?? filtered[0] ?? null;
  const selectedHistory = selected ? scoreHistory(selected.attempts) : [];
  const latest = selectedHistory.at(-1);
  const latestAttempt = selected?.attempts.find((attempt) => attempt.id === latest?.attemptId);
  const latestComparable = latestAttempt ? [...selectedHistory].reverse().slice(1).find((point) => {
    const attempt = selected?.attempts.find((candidate) => candidate.id === point.attemptId);
    return attempt?.packageCode === latestAttempt.packageCode && attempt.packageVersion === latestAttempt.packageVersion
      && attempt.deliveryScope === latestAttempt.deliveryScope;
  }) : undefined;
  const selectedDelta = scoreDelta(selectedHistory);
  const completedCandidates = candidates.filter((candidate) => scoreHistory(candidate.attempts).length);
  const latestPercents = completedCandidates.map((candidate) => scoreHistory(candidate.attempts).at(-1)?.percent).filter((value): value is number => value !== undefined);
  const averageLatest = latestPercents.length ? Math.round(latestPercents.reduce((sum, value) => sum + value, 0) / latestPercents.length) : null;
  const totalAttempts = completedCandidates.reduce((sum, candidate) => sum + scoreHistory(candidate.attempts).length, 0);

  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/test-center/scores", { cache: "no-store" });
      if (!response.ok) throw new Error("score_history_unavailable");
      const data = await response.json() as { candidates: ManagedScoreCandidate[] };
      setCandidates(data.candidates);
    } catch {
      setMessage("Score history could not be refreshed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="ptc-resources-shell ptc-scores-shell">
    <header className="ptc-resources-header"><Link href="/test-center/teaching">← Teacher workspace</Link><strong>Score administration</strong><Link href="/test-center">Test Center</Link></header>
    <section className="ptc-resources-intro ptc-scores-intro">
      <p className="eyebrow">SCORE ADMINISTRATION</p>
      <h1>Participant score history</h1>
      <p>Track each participant’s completed attempts, section scores and score change over time. Results are scoped to the assignments you manage.</p>
      <div className="ptc-scores-actions"><button type="button" onClick={() => void refresh()} disabled={busy}>{busy ? "Refreshing…" : "Refresh"}</button><button type="button" onClick={() => downloadCsv(filtered)}>Download CSV</button></div>
      {message && <p className="ptc-scores-message" role="status">{message}</p>}
    </section>
    <section className="ptc-score-metrics" aria-label="Score administration summary">
      <div><strong>{new Set(candidates.map((candidate) => candidate.actorId)).size}</strong><span>Participants</span><small>{candidates.length} assignments</small></div>
      <div><strong>{completedCandidates.length}</strong><span>With a completed score</span><small>{totalAttempts} completed attempts</small></div>
      <div><strong>{percentLabel(averageLatest)}</strong><span>Average latest score</span><small>Across completed participants</small></div>
      <div><strong>{candidates.filter((candidate) => candidate.attempts.some((attempt) => !attempt.archivedAt && attempt.status === "in_progress")).length}</strong><span>In progress now</span><small>Latest attempt is active</small></div>
    </section>
    <section className="ptc-score-filters" aria-label="Filter score history">
      <label>Package<select value={resourceFilter} onChange={(event) => setResourceFilter(event.target.value)}><option value="all">All packages</option>{resources.map((resource) => <option key={resource.resourceId} value={resource.resourceId}>{resource.resourceTitle}</option>)}</select></label>
      <label>Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Participant, email, or assignment" /></label>
      <span>{filtered.length} {filtered.length === 1 ? "assignment" : "assignments"}</span>
    </section>
    <div className="ptc-score-layout">
      <section className="ptc-score-table-panel" aria-label="Participant scores">
        <div className="ptc-score-table-wrap"><table className="ptc-score-table">
          <caption>Latest completed score and trend for each assignment. Select a participant to open the full attempt history.</caption>
          <thead><tr><th scope="col">Participant</th><th scope="col">Assignment</th><th scope="col">Latest score</th><th scope="col">Trend</th><th scope="col">Change</th><th scope="col">State</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
          <tbody>{filtered.map((candidate) => {
            const points = scoreHistory(candidate.attempts);
            const current = points.at(-1);
            const delta = scoreDelta(points);
            const isSelected = selected?.assignmentId === candidate.assignmentId;
            return <tr className={isSelected ? "is-selected" : undefined} key={candidate.assignmentId}>
              <th scope="row"><strong>{candidate.name}</strong><small>{candidate.email}</small></th>
              <td><span>{candidate.assignmentTitle}</span><small>{candidate.resourceTitle}</small></td>
              <td>{current ? <><strong>{current.correct} / {current.total}</strong><small>{current.percent}% correct{current.converted ? ` · converted ${convertedLabel(current.converted)}` : ""}</small></> : <span className="ptc-score-muted">—</span>}</td>
              <td><MiniSparkline points={points} /></td>
              <td className={delta === null ? "ptc-score-muted" : delta > 0 ? "is-up" : delta < 0 ? "is-down" : ""}>{deltaLabel(delta)}</td>
              <td><span className={`ptc-score-state is-${stateLabel(candidate, points).toLowerCase().replaceAll(" ", "-")}`}>{stateLabel(candidate, points)}</span></td>
              <td><button type="button" className={isSelected ? "ptc-score-row-select is-selected" : "ptc-score-row-select"} aria-pressed={isSelected} onClick={() => { setSelectedId(candidate.assignmentId); setBreakdownAttemptId(""); }}>View</button></td>
            </tr>;
          })}</tbody>
        </table></div>
        {!filtered.length && <p className="ptc-score-empty">No assignments match this filter.</p>}
      </section>
      <aside className="ptc-score-detail" aria-label="Selected participant score detail">
        {!selected ? <div className="ptc-score-empty"><strong>No participant selected</strong><p>Choose a participant from the table to inspect their score history.</p></div> : <>
          <header className="ptc-score-detail-heading"><div><p className="eyebrow">SCORE HISTORY</p><h2>{selected.name}</h2><p>{selected.assignmentTitle} · {selected.resourceTitle}</p></div><span>{selected.email}</span></header>
          <div className="ptc-score-detail-metrics">
            <div><span>Latest completed</span><strong>{latest ? `${latest.correct} / ${latest.total}` : "—"}</strong><small>{latest ? `${latest.percent}% correct${latest.converted ? ` · converted ${convertedLabel(latest.converted)}` : ""} · ${shortDate(latest.completedAt)}` : "No completed attempt"}</small></div>
            <div><span>Change</span><strong className={selectedDelta === null ? "" : selectedDelta > 0 ? "is-up" : selectedDelta < 0 ? "is-down" : ""}>{deltaLabel(selectedDelta)}</strong><small>Versus previous completed attempt</small></div>
            <div><span>Attempts</span><strong>{selectedHistory.length}</strong><small>{stateLabel(selected, selectedHistory)}</small></div>
          </div>
          <section className="ptc-comparable-score" aria-label="Latest and prior comparable attempt">
            <h3>Latest vs prior comparable attempt</h3>
            <p>Comparison uses the same package revision and delivery scope. Other revisions and scopes remain separate.</p>
            {latest && latestComparable ? <div className="ptc-comparable-grid">
              <div><span>Prior · Attempt {latestComparable.number}</span><strong>{latestComparable.correct} / {latestComparable.total}</strong><small>{latestComparable.percent}% correct</small></div>
              <div><span>Latest · Attempt {latest.number}</span><strong>{latest.correct} / {latest.total}</strong><small>{latest.percent}% correct</small></div>
              <div><span>Change</span><strong>{deltaLabel(latest.percent - latestComparable.percent)}</strong><small>{latest.correct - latestComparable.correct} correct · pinned revision comparable</small></div>
            </div> : <p className="ptc-score-empty">There is no earlier scored attempt with this same package revision and delivery scope.</p>}
          </section>
          <ScoreChart points={selectedHistory} />
          <div className="ptc-score-history-table-wrap"><table className="ptc-score-history-table">
            <caption>Completed attempts in order, including teacher-issued section retakes where recorded.</caption>
            <thead><tr><th scope="col">Attempt</th><th scope="col">Completed</th><th scope="col">Score</th><th scope="col">Percent</th><th scope="col">Converted</th><th scope="col">Sections</th></tr></thead>
            <tbody>{selectedHistory.map((point) => <tr key={point.attemptId}><th scope="row">Attempt {point.number}</th><td>{shortDate(point.completedAt)}</td><td>{point.correct} / {point.total}</td><td>{point.percent}%</td><td>{convertedLabel(point.converted)}</td><td><SectionScores point={point} /></td></tr>)}</tbody>
          </table></div>
          {!!selectedHistory.length && <section className="ptc-score-breakdown-picker" aria-label="Choose a result breakdown">
            <h3>Question breakdown</h3>
            <p>Choose an attempt to inspect its package-pinned section groups and answer counts.</p>
            <div className="ptc-score-breakdown-buttons">{selectedHistory.map((point) => <button type="button" key={point.attemptId} aria-pressed={breakdownAttemptId === point.attemptId} onClick={() => setBreakdownAttemptId(point.attemptId)}>Attempt {point.number} · {shortDate(point.completedAt)}</button>)}</div>
            {breakdownAttemptId && selected.attempts.some((attempt) => attempt.id === breakdownAttemptId) && <AttemptResultBreakdown resourceId={selected.attempts.find((attempt) => attempt.id === breakdownAttemptId)!.resourceId || selected.resourceId} assignmentId={selected.assignmentId} actorId={selected.actorId} attemptId={breakdownAttemptId} heading="Question breakdown" />}
          </section>}
          {!selectedHistory.length && <p className="ptc-score-empty">This participant has no completed scored attempt yet. {stateLabel(selected, selectedHistory)} status is recorded in the table.</p>}
          {selected.attempts.some((attempt) => attempt.retakes.length > 0) && <p className="ptc-score-note">Teacher-issued section retakes are folded into the effective score for the parent attempt when available.</p>}
        </>}
      </aside>
    </div>
  </main>;
}
