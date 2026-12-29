"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import type { Attention, AttemptView, AttemptPage, AttemptRow, AttemptQuery } from "@/lib/attempt-history";
import { AttemptActions, HistoryDialog } from "./attempt-history-actions";
import { AttemptResultBreakdown } from "./attempt-result-breakdown";
import { AttemptFollowups } from "./attempt-followups";
import "./attempt-history.css";

const endpoint = "/api/test-center/attempts";
const headers = { "Content-Type": "application/json" };
const views: AttemptView[] = ["attempt", "participant", "package"];
const labels = { attempt: "By attempt", participant: "By participant", package: "By test package" };
const scopes = { full: "Full test", listening: "Listening", structure: "Structure", reading: "Reading" };
const statuses = { in_progress: "In progress", archived: "Archived", completed: "Completed" };
const reasons: Record<Attention, [string, string]> = {
  any: ["All reasons", "Each matching attempt is counted once."],
  unfinished: ["Unfinished for 24 hours", "An unfinished attempt has had no recorded activity for at least 24 hours."],
  pending: ["Reset pending", "A teacher-issued section reset is still open."],
  missing: ["Result unavailable", "A submitted attempt has no recorded result."],
  multiple: ["Multiple active assignments", "The participant has more than one active assignment in your workspace."],
  recent: ["Recent activity", "Activity was recorded in the last 15 minutes. This does not indicate online status."],
};
const columns = {
  attempt: ["Participant", "Test package", "Status", "Activity ↓"],
  participant: ["Participant", "Packages", "Attempts", "Latest ↓"],
  package: ["Test package", "Participants", "Attempts", "Latest ↓"],
};
const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
const clock = (value: string) => `${date.format(new Date(value))} · ${time.format(new Date(value))}`;
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const titleCase = (name: string) => name ? name[0].toUpperCase() + name.slice(1).replaceAll("_", " ") : "";
const groupKey = (row: AttemptRow, view: AttemptView) => view === "participant" ? row.actorId : view === "package" ? row.resourceId : row.id;
const narrow = "(max-width: 1050px)";
function observeWidth(notify: () => void) {
  const media = window.matchMedia(narrow);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function usePage(query: AttemptQuery, version: number) {
  const body = JSON.stringify(query);
  const key = version + body;
  const [result, setResult] = useState<{ key: string; data?: AttemptPage; failed?: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(endpoint, { method: "POST", cache: "no-store", headers, body, signal: controller.signal });
        if (!response.ok) throw new Error();
        const data: AttemptPage = await response.json();
        if (data.contractVersion !== "attempt-history.v1") throw new Error();
        if (!controller.signal.aborted) setResult({ key, data });
      } catch {
        if (!controller.signal.aborted) setResult({ key, failed: true });
      }
    }
    const timer = window.setTimeout(load, query.q ? 220 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [key, body, query.q]);
  return result?.key === key ? result : undefined;
}

function Pager({ data, jump }: { data: AttemptPage; jump: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  if (pages <= 1 && data.page === 1) return null;
  return <div className="ah-row ah-pager">
    <button className="ah-btn" disabled={data.page === 1} onClick={() => jump(Math.min(pages, data.page - 1))}>← Previous</button>
    <small>Page {data.page} of {pages}</small>
    <button className="ah-btn" disabled={data.page >= pages} onClick={() => jump(data.page + 1)}>Next →</button>
  </div>;
}

function Status({ row }: { row: AttemptRow }) {
  return <span className={`ah-badge${row.status === "in_progress" ? " active" : ""}`}>{statuses[row.status]}</span>;
}

function AttemptCells({ row, view }: { row: AttemptRow; view: AttemptView }) {
  const statusDetail = row.status === "in_progress" ? titleCase(row.currentSection)
    : row.scoreLabel ? `Original ${row.scoreLabel}` : row.status === "completed" ? "Result unavailable" : "";
  return <>
    {view === "package" ? <span>{row.resourceTitle}<small>{count(row.assignmentCount, "assignment")}</small></span>
      : <span>{row.name}<small>{row.email}</small></span>}
    {view === "attempt" ? <>
      <span>{row.resourceTitle}<small>{row.assignmentTitle} · {scopes[row.scope]}</small></span>
      <span><Status row={row} /><small>{row.pendingSections.length && row.status !== "archived" ? "Reset pending" : statusDetail}</small></span>
    </> : <>
      <span>{view === "participant" ? count(row.packageCount, "package") : count(row.participantCount, "participant")}</span>
      <span>{count(row.attemptCount, "attempt")}<small>{row.inProgressCount} in progress</small></span>
    </>}
    <span className="ah-stamp">{row.activityAt ? <>{time.format(new Date(row.activityAt))}<small>{date.format(new Date(row.activityAt))}</small></> : "Unknown"}</span>
  </>;
}

function Timeline({ row }: { row: AttemptRow }) {
  const events = [{ at: row.createdAt, what: `${scopes[row.scope]} started` }];
  if (row.completedAt) events.push({ at: row.completedAt, what: "Original submission" });
  if (row.archivedAt) events.push({ at: row.archivedAt, what: "Attempt archived" });
  for (const child of row.retries) {
    const label = `${titleCase(child.section)} ${child.teacherIssuedRestart ? "reset" : "practice"} ${child.number}`;
    events.push({ at: child.createdAt, what: label + (child.teacherIssuedRestart ? " issued" : " started") });
    if (child.completedAt) events.push({ at: child.completedAt, what: label + " completed" });
    if (child.archivedAt) events.push({ at: child.archivedAt, what: label + " archived" });
  }
  if (row.activityAt && !events.some(event => Date.parse(event.at) === Date.parse(row.activityAt))) {
    events.push({ at: row.activityAt, what: titleCase(row.activitySource) });
  }
  events.sort((a,b) => Date.parse(b.at) - Date.parse(a.at));
  return <div className="ah-block">
    <h3 className="ah-cap">Attempt timeline</h3>
    <ol className="ah-timeline">{events.map((event, index) => <li key={index}>
      <b>{event.what}</b><small><time dateTime={event.at}>{clock(event.at)}</time></small>
    </li>)}</ol>
  </div>;
}

function Detail({ row, onChange, browse }: {
  row: AttemptRow; onChange: (message: string) => void; browse: (query: AttemptQuery) => void;
}) {
  return <>
    <h2>{row.name}</h2><small>{row.email}</small>
    <div className="ah-block">
      <div className="ah-row"><h3>{row.resourceTitle}</h3><Status row={row} /></div>
      <small>{row.assignmentTitle} · {scopes[row.scope]} · Attempt {row.number}</small>
      <small>{row.packageCode} · Version {row.packageVersion}</small>
      {row.status === "in_progress" && <small>Current section · {titleCase(row.currentSection)}</small>}
      {row.scoreLabel && <small>Original result · {row.scoreLabel}</small>}
      <small>Last activity · {row.activityAt ? `${titleCase(row.activitySource)} · ${clock(row.activityAt)} WIB` : "Unknown"}</small>
    </div>
    <AttemptResultBreakdown resourceId={row.assignedResourceId} assignmentId={row.assignmentId} actorId={row.actorId} attemptId={row.id} />
    <AttemptFollowups attemptId={row.id} onSaved={() => onChange("")} />
    {row.flags.length > 0 && <div className="ah-signal">
      <b>{row.flags.map(flag => reasons[flag][0]).join(" · ")}</b>
      {row.flags.map(flag => <small key={flag}>{reasons[flag][1]}</small>)}
    </div>}
    <Timeline row={row} />
    <AttemptActions row={row} onChange={onChange} />
    <div className="ah-block ah-links">
      <button className="ah-option" onClick={() => browse({ view: "attempt", page: 1, actorId: row.actorId })}>All attempts by {row.name} →</button>
      <button className="ah-option" onClick={() => browse({ view: "attempt", page: 1, resourceId: row.resourceId })}>All attempts for {row.resourceTitle} →</button>
      <Link prefetch={false} href={`/test-center/scores?actorId=${row.actorId}`}>Score history →</Link>
      <Link prefetch={false} href={`/test-center/teaching?resourceId=${row.resourceId}#ptc-package-catalog`}>Open test package →</Link>
      {row.hasConversation && <Link prefetch={false} href={`/test-center/teaching?conversationAttempt=${row.id}#ptc-forum`}>Ask Miko conversations →</Link>}
    </div>
  </>;
}

function AttemptGroup({ row, query, page, drill, pick, jump, onChange, browse }: {
  row: AttemptRow; query: AttemptQuery; page: number; drill?: string; pick: (id: string) => void;
  jump: (page: number) => void; onChange: (message: string) => void; browse: (query: AttemptQuery) => void;
}) {
  const [version, retry] = useState(0);
  const byPerson = query.view === "participant";
  const result = usePage({ ...query, page, view: "attempt", ...(byPerson ? { actorId: row.actorId } : { resourceId: row.resourceId }) }, version);
  if (result?.failed) return <p role="alert">Couldn’t load these attempts. <button className="ah-btn" onClick={() => retry(v => v + 1)}>Retry</button></p>;
  const data = result?.data;
  if (!data) return <p role="status">Loading attempts…</p>;
  if (drill) {
    const attempt = data.rows.find(item => item.id === drill);
    return attempt ? <Detail key={attempt.id} row={attempt} onChange={onChange} browse={browse} />
      : <p role="alert">This attempt is no longer in the current list. Return to the group and refresh.</p>;
  }
  return <>
    <h2>{byPerson ? row.name : row.resourceTitle}</h2>
    <small>{byPerson ? row.email : count(row.assignmentCount, "assignment")}</small>
    <div className="ah-block"><h3>{data.total} matching attempts</h3>
      {data.rows.map(item => <button className="ah-option" key={item.id} onClick={() => pick(item.id)}>
        {byPerson ? item.resourceTitle : item.name} · #{item.number} →
        <small>{!byPerson && item.email + " · "}{item.assignmentTitle} · {scopes[item.scope]}</small>
        <small>{item.activityAt ? clock(item.activityAt) : "Unknown"} · {statuses[item.status]}{item.pendingSections.length > 0 ? " · Reset pending" : ""}</small>
      </button>)}
      <Pager data={data} jump={jump} />
    </div>
  </>;
}

function Panel({ narrowScreen, close, back, auto, heading, children }: {
  narrowScreen: boolean; close: () => void; back: boolean; auto: boolean; heading: string; children: ReactNode;
}) {
  const panel = useRef<HTMLElement>(null);
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!auto) {
      if (panel.current) panel.current.scrollTop = 0;
      action.current?.focus({ preventScroll: true });
      if (!narrowScreen) panel.current?.scrollIntoView({ block: "nearest" });
    }
  }, [auto, narrowScreen, back]);
  const contents = <>
    <div className="ah-row"><strong className="ah-kicker">{heading}</strong>
      <button ref={action} className="ah-btn ah-quiet" onClick={close} aria-label={back ? "Back to group" : "Close details"}>{back ? "←" : "×"}</button>
    </div>
    {children}
  </>;
  return <aside aria-label={heading} className="ah-panel" ref={panel}>{contents}</aside>;
}

function FilterDialog({ query, close, apply }: {
  query: AttemptQuery; close: () => void; apply: (filters: Partial<AttemptQuery>) => void;
}) {
  const [scope, setScope] = useState(query.scope ?? "");
  const [from, setFrom] = useState(query.from ?? "");
  const [to, setTo] = useState(query.to ?? "");
  return <HistoryDialog title="Filter attempts" close={close}>
    <form onSubmit={event => { event.preventDefault(); apply({ scope, from, to }); }}>
      <label className="ah-field">Test scope
        <select value={scope} onChange={event => setScope(event.target.value as AttemptQuery["scope"] & string)}>
          <option value="">All scopes</option>
          {Object.entries(scopes).map(([value,label]) => <option value={value} key={value}>{label}</option>)}
        </select>
      </label>
      <label className="ah-field">Activity from (WIB)<input type="date" value={from} max={to} onChange={e => setFrom(e.target.value)} /></label>
      <label className="ah-field">Through (WIB)<input type="date" min={from} value={to} onChange={e => setTo(e.target.value)} /></label>
      <div className="ah-actions">
        <button type="button" className="ah-btn" onClick={() => apply({ scope: "", from: "", to: "" })}>Clear these filters</button>
        <button className="ah-btn ah-primary">Apply filters</button>
      </div>
    </form>
  </HistoryDialog>;
}

type Position = {
  query: AttemptQuery;
  selected?: string | null;
  groupPage?: number;
  drill?: string;
};
const initial: Position = { query: { view: "attempt", page: 1 } };

// Keep names, emails, search terms and server responses out of URLs and storage.
// Browser history stores only navigation IDs, public filter choices and an opaque search key.
function usePosition() {
  const [position, setPosition] = useState<Position>(initial);
  const terms = useRef(new Map<string, string>());
  const nextTerm = useRef(0);
  useEffect(() => {
    function restore() {
      const saved: (Position & { term?: string }) | undefined = window.history.state?.attemptBrowser;
      if (!saved) return setPosition(initial);
      const q = saved.term ? terms.current.get(saved.term) : undefined;
      setPosition(saved.term && !q ? { query: { ...saved.query, page: 1 } } : { ...saved, query: { ...saved.query, q } });
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  function navigate(next: Position, replace = false) {
    const { q, ...query } = next.query;
    const term = q ? Date.now() + "-" + ++nextTerm.current : undefined;
    if (term && q) terms.current.set(term, q);
    const state = { attemptBrowser: { ...next, query, term } };
    if (replace) window.history.replaceState(state, "");
    else window.history.pushState(state, "");
    setPosition(next);
  }
  return { position, navigate };
}

export function AttemptHistory() {
  const { position, navigate } = usePosition();
  const { query, selected, drill } = position;
  const { view, attention } = query;
  const [version, setVersion] = useState(0);
  const [menu, setMenu] = useState<"filters" | "attention" | null>(null);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(false);
  const list = useRef<HTMLElement>(null);
  const narrowScreen = useSyncExternalStore(observeWidth, () => window.matchMedia(narrow).matches, () => true);
  const result = usePage(query, version);
  const data = result?.data;
  const active = selected === undefined && !narrowScreen && view === "attempt"
    ? data?.rows[0] : data?.rows.find(row => groupKey(row, view) === selected);
  const blocked = !!active && narrowScreen;
  const extra = [query.scope && scopes[query.scope], query.from && "From " + query.from, query.to && "Through " + query.to].filter(Boolean);
  const filters = [
    query.actorId && "Single participant", attention && reasons[attention][0], ...extra,
  ].filter(Boolean);
  const filtered = filters.length || query.status || query.q || query.resourceId;
  const change = (patch: Partial<AttemptQuery>, replace = false) => {
    setMessage("");
    setMenu(null);
    navigate({ query: { ...query, page: 1, ...patch } }, replace);
  };
  function refresh(note = "") {
    setMessage(note);
    setVersion(v => v + 1);
    if (selected) navigate({ query, selected: null }, true);
  }
  function close() {
    navigate(drill ? { ...position, drill: undefined } : { query, selected: null }, true);
    const anchor = list.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (!drill) requestAnimationFrame(() => anchor?.focus({ preventScroll: true }));
  }
  async function download() {
    setExporting(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", cache: "no-store", headers, body: JSON.stringify({ ...query, csv: true, view: "attempt", page: 1 }),
      });
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("text/csv")) throw new Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await response.blob());
      link.download = "attempt-history.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setMessage("CSV export failed. Retry or narrow the filters.");
    } finally { setExporting(false); }
  }
  return <main className="ah-shell" onKeyDown={event => {
    if (event.key === "Escape" && active && !document.querySelector("dialog[open]")) close();
  }}>
    <div inert={blocked}>
      <header className="app-header">
        <BrandMark />
        <Link href="/test-center/teaching">Teacher workspace</Link>
        <Link href="/test-center/scores" className="ah-desktop">Score administration</Link>
      </header>
      <div className="ah-row ah-intro">
        <div><span className="ah-kicker">TOEFL-like Test Center</span><h1>Attempt history</h1>
          <p>Follow assigned diagnostic tests from the first sitting through resets and practice.</p>
        </div>
        <button className="ah-btn" onClick={download} disabled={exporting || !data?.total} title="Export all matching attempts across every page">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" fill="none" strokeWidth="1.6"><path d="M10 1v12m-5-5 5 5 5-5M2 13v5h16v-5"/></svg>
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>
      <nav className="ah-tabs" aria-label="Browse history">
        {views.map(mode => <button key={mode} aria-pressed={mode === view} onClick={() => change({ view: mode })}>{labels[mode]}</button>)}
      </nav>
      <AttemptFollowups onOpenAttempt={item => navigate({ query: { view: "attempt", page: 1, actorId: item.actorId }, selected: item.id })} />
      <div className="ah-tools">
        <label className="ah-search">
          <span id="ah-search-hint" hidden>Search by name, email, package or assignment</span>
          <svg aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="7" cy="7" r="6"/><path d="m12 12 5 5"/></svg>
          <input type="search" aria-label="Search attempts" placeholder="Search people or tests…" aria-describedby="ah-search-hint" maxLength={120}
            value={query.q ?? ""} onChange={event => change({ q: event.target.value }, true)} />
        </label>
        <select aria-label="Status" value={query.status ?? ""} onChange={event => change({ status: event.target.value as AttemptQuery["status"] })}>
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <select aria-label="Test package" value={query.resourceId ?? ""} onChange={event => change({ resourceId: event.target.value })}>
          <option value="">All packages</option>
          {query.resourceId && !data?.packages.some(item => item.id === query.resourceId) && <option value={query.resourceId}>Selected package</option>}
          {data?.packages.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
        <button className="ah-btn" onClick={() => setMenu("filters")}>Filters {extra.length ? "· " + extra.length : "+"}</button>
        <button className="ah-btn ah-accent" aria-pressed={!!attention} onClick={() => setMenu("attention")} disabled={!data}>
          Needs attention · {data?.counts[attention || "any"] ?? "…"} ⌄
        </button>
      </div>
      {!!filtered && <div className="ah-row ah-note">
        <p>{filters.join(" · ")}</p>
        <button className="ah-btn ah-quiet" onClick={() => navigate({ query: { view, page: 1 } })}>Clear filters</button>
      </div>}
      {message && <p className="ah-note" role="status">{message}</p>}
    </div>
    <div className={`ah-grid${active ? "" : " ah-full"}`}>
      <section className="ah-list" ref={list} inert={blocked} aria-label={labels[view]} aria-busy={!result}>
        {!result && <p role="status" className="ah-empty">Loading history…</p>}
        {result?.failed && <div className="ah-empty" role="alert">History unavailable. <button className="ah-btn" onClick={() => refresh()}>Retry</button></div>}
        {data && <>
          <div className="ah-row ah-list-header">
            <strong aria-live="polite">{count(data.total, view)}</strong>
            <span>Latest activity first · WIB <button className="ah-btn ah-quiet" aria-label="Refresh history" onClick={() => refresh()}>↻</button></span>
          </div>
          <div className="ah-columns ah-cap" aria-hidden="true">{columns[view].map(title => <span key={title}>{title}</span>)}</div>
          {data.rows.map(row => <button className="ah-entry" key={groupKey(row, view)}
            aria-pressed={row === active} onClick={() => navigate({ query, selected: groupKey(row, view) })}>
            <AttemptCells row={row} view={view} />
          </button>)}
          {!data.rows.length && <div className="ah-empty"><p>{filtered ? "No matching attempts." : "No attempts on this page."}</p>
            <button className="ah-btn ah-quiet" onClick={() => navigate({ query: { view, page: 1 } })}>{filtered ? "Clear all filters" : "First page"}</button>
          </div>}
          <Pager data={data} jump={page => { change({ page }); list.current?.scrollIntoView({ block: "start" }); }} />
        </>}
      </section>
      {active && <Panel key={groupKey(active, view)} narrowScreen={narrowScreen} auto={!selected} back={!!drill} close={close}
        heading={drill || view === "attempt" ? "Attempt details" : view === "participant" ? "Participant history" : "Package history"}>
        {view === "attempt"
          ? <Detail row={active} onChange={refresh} browse={query => navigate({ query })} />
          : <AttemptGroup row={active} query={query} page={position.groupPage ?? 1} drill={drill}
            pick={id => navigate({ ...position, drill: id })} jump={groupPage => navigate({ ...position, groupPage })}
            onChange={refresh} browse={query => navigate({ query })} />}
      </Panel>}
    </div>
    <footer>Diagnostic assignments · Times in Jakarta (WIB). Recent activity shows recorded events only.</footer>
    {menu === "filters" && <FilterDialog query={query} close={() => setMenu(null)} apply={change} />}
    {menu === "attention" && <HistoryDialog title="Needs attention" close={() => setMenu(null)}>
      <p>Choose one reason. Counts reflect matching attempts across all pages.</p>
      {(Object.keys(reasons) as Attention[]).map(reason => <button className="ah-option" key={reason}
        aria-pressed={attention === reason} onClick={() => change({ attention: reason })}>
        <b>{data?.counts[reason]}</b>{reasons[reason][0]}<small>{reasons[reason][1]}</small>
      </button>)}
      <button className="ah-btn ah-quiet" onClick={() => change({ attention: "" })}>Remove attention filter</button>
    </HistoryDialog>}
  </main>;
}
