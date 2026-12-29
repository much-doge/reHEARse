"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import type { AccountScoreHistory, AccountScoreHistorySnapshot, ScoreView, TimelineEvent } from "@protefl/application/account-score-history";
import { AttemptResultBreakdown } from "./attempt-result-breakdown";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${String(date.getUTCDate()).padStart(2, "0")} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function percent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function delta(value: number | null): string {
  if (value === null) return "—";
  return value > 0 ? `+${value.toFixed(1)} pp` : `${value.toFixed(1)} pp`;
}

function range(score: ScoreView | null): string {
  if (!score?.range) return "—";
  const { low, high, basis } = score.range;
  return `${low}–${high}${basis === "estimated" ? " est." : basis === "unknown" ? " ?" : ""}`;
}

function latestScored(account: AccountScoreHistory): { event: TimelineEvent; score: ScoreView } | null {
  const event = [...account.timeline].reverse().find((item) => item.scoreStatus === "available" && item.effective);
  return event?.effective ? { event, score: event.effective } : null;
}

function activeLabel(account: AccountScoreHistory): string {
  if (!account.active.length) return "—";
  return account.active.map((activity) => `${activity.kind === "root" ? "root" : activity.kind === "teacherReset" ? "teacher reset" : "practice"} · ${activity.scope}`).join("; ");
}

function stateOf(account: AccountScoreHistory): string {
  if (account.active.length) return account.active.some((activity) => activity.kind === "root") ? "In progress" : "Active retake";
  return account.timeline.length ? "Completed" : "No visible tests";
}

function escapeCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const text = String(value).replaceAll("\"", "\"\"");
  return /^[=+\-@\t\r]|^\s+[=+\-@]/.test(text) ? `"'${text}"` : `"${text}"`;
}

function downloadCsv(accounts: AccountScoreHistory[]) {
  const header = ["Participant", "Account ID", "Tests taken", "Full tests", "Section tests", "Distinct packages", "Active", "Sequence", "Attempt ID", "Completed at", "Package code", "Package title", "Version", "Assignment", "Scope", "Score status", "Original correct", "Original denominator", "Original percent", "Effective correct", "Effective denominator", "Effective percent", "Delta pp", "Range low", "Range high", "Range basis", "Adjustments"];
  const rows: Array<Array<string | number | null>> = [];
  for (const account of accounts) {
    const base = [account.name, account.actorId, account.testsTaken, account.fullCount, account.sectionCount, account.packageCount, activeLabel(account)];
    if (!account.timeline.length) {
      rows.push([...base, "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "no_visible_tests"]);
      continue;
    }
    for (const event of account.timeline) {
      rows.push([
        ...base,
        event.sequence,
        event.attemptId,
        event.completedAt ?? "",
        event.packageCode,
        event.packageTitle,
        event.packageVersion,
        event.assignmentId,
        event.deliveryScope,
        event.scoreStatus,
        event.original?.correct ?? "",
        event.original?.denominator ?? "",
        event.original ? event.original.percent.toFixed(1) : "",
        event.effective?.correct ?? "",
        event.effective?.denominator ?? "",
        event.effective ? event.effective.percent.toFixed(1) : "",
        event.deltaPp === null ? "" : event.deltaPp.toFixed(1),
        event.effective?.range?.low ?? "",
        event.effective?.range?.high ?? "",
        event.effective?.range?.basis ?? "",
        event.adjustments.map((adjustment) => `${adjustment.section}:${adjustment.applied ? "applied" : "not applied"}`).join("; "),
      ]);
    }
  }
  const csv = [header, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `test-center-account-history-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Sparkline({ events }: { events: TimelineEvent[] }) {
  if (!events.length) return <span className="ptc-score-muted">—</span>;
  const width = 100;
  const height = 25;
  const padding = 3;
  const scored = events.map((event, index) => ({ event, index })).filter(({ event }) => event.effective);
  if (!scored.length) return <span className="ptc-score-muted">No score</span>;
  const xFor = (index: number) => events.length === 1 ? width / 2 : padding + (index / (events.length - 1)) * (width - padding * 2);
  const yFor = (value: number) => padding + (1 - value / 100) * (height - padding * 2);
  return <svg className="ptc-score-sparkline" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Score trend across ${events.length} attempts`}>
    {scored.map(({ event, index }, position) => {
      const prior = scored[position - 1];
      if (!prior || prior.index + 1 !== index) return null;
      return <line key={`${event.attemptId}-line`} x1={xFor(prior.index)} y1={yFor(prior.event.effective!.percent)} x2={xFor(index)} y2={yFor(event.effective!.percent)} className={prior.event.deliveryScope === event.deliveryScope ? undefined : "is-dashed"} />;
    })}
    {scored.map(({ event, index }) => <circle key={event.attemptId} cx={xFor(index)} cy={yFor(event.effective!.percent)} r={2.2} />)}
  </svg>;
}

function TimelineChart({ events }: { events: TimelineEvent[] }) {
  if (!events.length) return <div className="ptc-score-empty"><strong>No visible completed tests</strong><p>This account has no completed diagnostic root in the visible grants.</p></div>;
  const scored = events.map((event, index) => ({ event, index })).filter(({ event }) => event.effective);
  if (!scored.length) return <div className="ptc-score-empty"><strong>No scored test</strong><p>Completed tests exist, but their result data is missing or invalid.</p></div>;
  const width = 760;
  const height = 270;
  const left = 44;
  const right = 20;
  const top = 18;
  const bottom = 50;
  const innerWidth = width - left - right;
  const innerHeight = height - top - bottom;
  const xFor = (index: number) => events.length === 1 ? left + innerWidth / 2 : left + (index / Math.max(1, events.length - 1)) * innerWidth;
  const yFor = (value: number) => top + (1 - value / 100) * innerHeight;
  const labelEvery = Math.max(1, Math.ceil(events.length / 8));
  return <div className="ptc-score-chart-wrap"><svg className="ptc-score-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Account score timeline across ${events.length} completed tests`}>
    <title>Account score timeline; dashed segments cross delivery-scope changes</title>
    {[100, 75, 50, 25, 0].map((value) => <g key={value}><line className="ptc-score-grid" x1={left} x2={width - right} y1={yFor(value)} y2={yFor(value)} /><text className="ptc-score-axis-label" x={left - 10} y={yFor(value) + 4} textAnchor="end">{value}%</text></g>)}
    {scored.map(({ event, index }, position) => {
      const prior = scored[position - 1];
      if (!prior || prior.index + 1 !== index) return null;
      return <line key={`${event.attemptId}-line`} className={prior.event.deliveryScope === event.deliveryScope ? "ptc-score-line" : "ptc-score-line is-dashed"} x1={xFor(prior.index)} y1={yFor(prior.event.effective!.percent)} x2={xFor(index)} y2={yFor(event.effective!.percent)} />;
    })}
    {events.map((event, index) => event.effective ? <g key={event.attemptId}>
      <circle className={event.deliveryScope === "full" ? "ptc-score-dot" : "ptc-score-dot is-section"} cx={xFor(index)} cy={yFor(event.effective.percent)} r={4.5}><title>{`#${event.sequence} · ${event.packageCode} v${event.packageVersion} · ${event.deliveryScope} · ${event.effective.correct}/${event.effective.denominator} (${event.effective.percent.toFixed(1)}%) · ${shortDate(event.completedAt)}`}</title></circle>
      {(index % labelEvery === 0 || index === events.length - 1) && <><text className="ptc-score-axis-label" x={xFor(index)} y={height - 24} textAnchor="middle">#{event.sequence} {event.packageCode.length > 22 ? `${event.packageCode.slice(0, 20)}…` : event.packageCode}</text><text className="ptc-score-axis-label is-date" x={xFor(index)} y={height - 8} textAnchor="middle">{shortDate(event.completedAt)}</text></>}
    </g> : null)}
  </svg></div>;
}

function TimelineTable({ events }: { events: TimelineEvent[] }) {
  return <div className="ptc-score-history-table-wrap"><table className="ptc-score-history-table">
    <caption>Chronological completed tests. Effective scores include applied teacher section resets; original values are retained.</caption>
    <thead><tr><th scope="col">#</th><th scope="col">Completed</th><th scope="col">Package</th><th scope="col">Scope</th><th scope="col">Original</th><th scope="col">Effective</th><th scope="col">Range</th><th scope="col">Δ</th><th scope="col">Adjustments</th></tr></thead>
    <tbody>{events.map((event) => <tr key={event.attemptId}><th scope="row">{event.sequence}</th><td>{shortDate(event.completedAt)}</td><td><strong>{event.packageCode}</strong><small>{event.packageTitle} · v{event.packageVersion}</small></td><td>{event.deliveryScope}</td><td>{event.original ? `${event.original.correct}/${event.original.denominator}` : "—"}</td><td>{event.effective ? `${event.effective.correct}/${event.effective.denominator} · ${percent(event.effective.percent)}` : event.scoreStatus}</td><td>{range(event.effective)}</td><td>{event.deltaPp === null ? "—" : delta(event.deltaPp)}</td><td>{event.adjustments.length ? event.adjustments.map((adjustment) => `${adjustment.section}${adjustment.applied ? "" : " (not applied)"}`).join(", ") : "—"}</td></tr>)}</tbody>
  </table></div>;
}

export function AccountScoreAdministration({ initial, actorId }: { initial: AccountScoreHistorySnapshot; actorId?: string }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [packageFilter, setPackageFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedActorId, setSelectedActorId] = useState(() => initial.accounts.find(account => account.actorId === actorId)?.actorId ?? initial.accounts.find((account) => account.timeline.length)?.actorId ?? initial.accounts[0]?.actorId ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [breakdownAttemptId, setBreakdownAttemptId] = useState("");

  const packages = useMemo(() => Array.from(new Map(snapshot.accounts.flatMap((account) => account.assignments).map((assignment) => [assignment.packageId, assignment])).values()), [snapshot]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return snapshot.accounts.filter((account) => {
      const packageMatch = packageFilter === "all" || account.assignments.some((assignment) => assignment.packageId === packageFilter);
      const textMatch = !needle || [account.name, account.email, ...account.assignments.flatMap((assignment) => [assignment.assignmentTitle, assignment.packageTitle, assignment.packageCode])].some((value) => value.toLocaleLowerCase().includes(needle));
      return packageMatch && textMatch;
    });
  }, [snapshot, packageFilter, query]);
  const selected = filtered.find((account) => account.actorId === selectedActorId) ?? filtered[0] ?? null;
  const selectedLatest = selected ? latestScored(selected) : null;
  const latestComparable = selectedLatest && selected ? selected.timeline.filter((event) => event.effective
    && event.packageCode === selectedLatest.event.packageCode && event.packageVersion === selectedLatest.event.packageVersion
    && event.deliveryScope === selectedLatest.event.deliveryScope).at(-2) : undefined;
  const totalTests = filtered.reduce((sum, account) => sum + account.testsTaken, 0);
  const scoredAccounts = filtered.filter((account) => account.scoredCount > 0).length;
  const activeAccounts = filtered.filter((account) => account.active.length > 0).length;
  const averageLatest = scoredAccounts ? filtered.filter((account) => account.latestScoredAttemptId).reduce((sum, account) => sum + (account.timeline.find((event) => event.attemptId === account.latestScoredAttemptId)?.effective?.percent ?? 0), 0) / scoredAccounts : null;

  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/test-center/scores?view=accounts-v1", { cache: "no-store" });
      if (!response.ok) throw new Error("score_history_unavailable");
      setSnapshot(await response.json() as AccountScoreHistorySnapshot);
    } catch {
      setMessage("Account score history could not be refreshed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="ptc-resources-shell ptc-scores-shell">
    <header className="ptc-resources-header"><Link href="/test-center/teaching">← Teacher workspace</Link><strong>Score administration</strong><Link href="/test-center/attempts">Attempt history</Link><Link href="/test-center">Test Center</Link></header>
    <section className="ptc-resources-intro ptc-scores-intro"><p className="eyebrow">ACCOUNT SCORE HISTORY</p><h1>Participant account timeline</h1><p>One row per participant account: tests taken, packages in completion order, and the score at each sitting. Results are limited to assignments you manage.</p><div className="ptc-scores-actions"><button type="button" onClick={() => void refresh()} disabled={busy}>{busy ? "Refreshing…" : "Refresh"}</button><button type="button" onClick={() => downloadCsv(filtered)} disabled={!filtered.length}>Download CSV</button></div>{message && <p className="ptc-scores-message" role="status">{message}</p>}</section>
    <section className="ptc-score-metrics" aria-label="Account history summary"><div><strong>{filtered.length}</strong><span>Accounts</span><small>{snapshot.accounts.length} visible accounts</small></div><div><strong>{totalTests}</strong><span>Tests taken</span><small>Completed full + section roots</small></div><div><strong>{percent(averageLatest)}</strong><span>Average latest score</span><small>{scoredAccounts} accounts with a score</small></div><div><strong>{activeAccounts}</strong><span>Accounts active now</span><small>Root or section retake</small></div></section>
    <section className="ptc-score-filters" aria-label="Filter accounts"><label>Package<select value={packageFilter} onChange={(event) => setPackageFilter(event.target.value)}><option value="all">All packages</option>{packages.map((assignment) => <option key={assignment.packageId} value={assignment.packageId}>{assignment.packageTitle}</option>)}</select></label><label>Search<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Participant, email, assignment, or package" /></label><span>{filtered.length} {filtered.length === 1 ? "account" : "accounts"} · timeline remains complete</span></section>
    <div className="ptc-score-layout">
      <section className="ptc-score-table-panel" aria-label="Participant accounts"><div className="ptc-score-table-wrap"><table className="ptc-score-table">
        <caption>One row per participant account. Package filter selects accounts; it does not narrow the visible timeline.</caption>
        <thead><tr><th scope="col">Participant</th><th scope="col">Tests</th><th scope="col">Packages</th><th scope="col">Latest score</th><th scope="col">Trend</th><th scope="col">Change</th><th scope="col">State</th><th scope="col"><span className="sr-only">Open</span></th></tr></thead>
        <tbody>{filtered.map((account) => <tr className={selected?.actorId === account.actorId ? "is-selected" : undefined} key={account.actorId}>
          <th scope="row"><strong>{account.name}</strong><small>{account.email}</small></th>
          <td><strong>{account.testsTaken}</strong><small>{account.fullCount} full · {account.sectionCount} section</small></td>
          <td><strong>{account.packageCount}</strong><small>{account.assignments.length} assignment{account.assignments.length === 1 ? "" : "s"}</small></td>
          <td>{latestScored(account) ? <><strong>{latestScored(account)!.score.correct} / {latestScored(account)!.score.denominator}</strong><small>{percent(latestScored(account)!.score.percent)} · {latestScored(account)!.event.packageCode}</small></> : <span className="ptc-score-muted">—</span>}</td>
          <td><Sparkline events={account.timeline} /></td>
          <td className={account.deltaPp === null ? "ptc-score-muted" : account.deltaPp > 0 ? "is-up" : account.deltaPp < 0 ? "is-down" : ""}>{delta(account.deltaPp)}</td>
          <td><span className={`ptc-score-state is-${stateOf(account).toLowerCase().replaceAll(" ", "-")}`}>{stateOf(account)}</span></td>
          <td><button type="button" className={selected?.actorId === account.actorId ? "ptc-score-row-select is-selected" : "ptc-score-row-select"} aria-pressed={selected?.actorId === account.actorId} onClick={() => { setSelectedActorId(account.actorId); setBreakdownAttemptId(""); }}>View</button></td>
        </tr>)}</tbody>
      </table></div>{!filtered.length && <p className="ptc-score-empty">No accounts match this filter.</p>}</section>
      <aside className="ptc-score-detail" aria-label="Selected account history">{!selected ? <div className="ptc-score-empty"><strong>No account selected</strong><p>Choose an account from the table to inspect its timeline.</p></div> : <>
        <header className="ptc-score-detail-heading"><div><p className="eyebrow">ACCOUNT SCORE HISTORY</p><h2>{selected.name}</h2><p>{selected.testsTaken} tests · {selected.packageCount} packages · {selected.assignments.length} assignments</p></div><span>{selected.email}</span></header>
        <div className="ptc-score-detail-metrics"><div><span>Latest scored</span><strong>{selectedLatest ? `${selectedLatest.score.correct} / ${selectedLatest.score.denominator}` : "—"}</strong><small>{selectedLatest ? `${percent(selectedLatest.score.percent)} · ${selectedLatest.event.packageCode} v${selectedLatest.event.packageVersion} · ${shortDate(selectedLatest.event.completedAt)}` : "No valid result"}</small></div><div><span>Change</span><strong className={selected.deltaPp === null ? "" : selected.deltaPp > 0 ? "is-up" : selected.deltaPp < 0 ? "is-down" : ""}>{delta(selected.deltaPp)}</strong><small>Adjacent same-scope completions</small></div><div><span>Active</span><strong>{selected.active.length || "—"}</strong><small>{activeLabel(selected)}</small></div></div>
        <TimelineChart events={selected.timeline} />
        <section className="ptc-comparable-score" aria-label="Latest and prior comparable attempt">
          <h3>Latest vs prior comparable attempt</h3>
          <p>Comparison uses the same package revision and delivery scope. Different revisions or scopes are not compared.</p>
          {selectedLatest && latestComparable?.effective ? <div className="ptc-comparable-grid">
            <div><span>Prior · #{latestComparable.sequence}</span><strong>{latestComparable.effective.correct} / {latestComparable.effective.denominator}</strong><small>{percent(latestComparable.effective.percent)} · {shortDate(latestComparable.completedAt)}</small></div>
            <div><span>Latest · #{selectedLatest.event.sequence}</span><strong>{selectedLatest.score.correct} / {selectedLatest.score.denominator}</strong><small>{percent(selectedLatest.score.percent)} · {shortDate(selectedLatest.event.completedAt)}</small></div>
            <div><span>Change</span><strong>{delta(selectedLatest.score.percent - latestComparable.effective.percent)}</strong><small>{selectedLatest.score.correct - latestComparable.effective.correct} correct · same package/version/scope</small></div>
          </div> : <p className="ptc-score-empty">There is no earlier scored attempt with this same package revision and delivery scope.</p>}
        </section>
        <TimelineTable events={selected.timeline} />
        <section className="ptc-score-breakdown-picker" aria-label="Choose an account attempt result breakdown">
          <h3>Question breakdown</h3>
          <p>Original preserves the root result. Current includes the latest completed teacher reset for each supported section.</p>
          <div className="ptc-score-breakdown-buttons">{selected.timeline.map((event) => <button type="button" key={event.attemptId} aria-pressed={breakdownAttemptId === event.attemptId} onClick={() => setBreakdownAttemptId(event.attemptId)}>#{event.sequence} · {event.packageCode} · {shortDate(event.completedAt)}</button>)}</div>
          {breakdownAttemptId && selected.timeline.some((event) => event.attemptId === breakdownAttemptId) && (() => {
            const event = selected.timeline.find((item) => item.attemptId === breakdownAttemptId)!;
            return <AttemptResultBreakdown resourceId={event.packageId} assignmentId={event.assignmentId} actorId={selected.actorId} attemptId={event.attemptId} heading="Account attempt breakdown" />;
          })()}
        </section>
        {!selected.timeline.length && <p className="ptc-score-empty">No visible completed tests. This account may have an assignment but no submitted diagnostic root.</p>}
        {selected.assignments.length > 1 && <p className="ptc-score-note">Multiple assignments remain distinct even when they use the same package. The chart follows completion order, not assignment creation order.</p>}
      </>}</aside>
    </div>
  </main>;
}
