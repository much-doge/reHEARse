"use client";

import { useEffect, useState } from "react";
import type { AttemptResultBreakdown as Breakdown, ResultCategoryCounts } from "@protefl/application/attempt-result-breakdown";
import "./attempt-result-breakdown.css";

type Props = { resourceId: string; assignmentId: string; actorId: string; attemptId: string; heading?: string };
const categoryLabels = [
  { key: "correct", label: "Correct", symbol: "✓", className: "arb-correct" },
  { key: "incorrect", label: "Incorrect", symbol: "×", className: "arb-incorrect" },
  { key: "unanswered", label: "Unanswered", symbol: "○", className: "arb-unanswered" },
] as const;

function SummaryBar({ counts, label }: { counts: ResultCategoryCounts; label: string }) {
  const available = categoryLabels.every(({ key }) => counts[key] !== null) && counts.total !== null;
  if (!available) return <p className="arb-partial">Correct {counts.correct ?? "unknown"} of {counts.total ?? "unknown"}. Incorrect and unanswered detail is unavailable for this result.</p>;
  const total = counts.total || 1;
  const aria = categoryLabels.map(({ key, label: category }) => `${counts[key]} ${category.toLowerCase()}`).join(", ");
  return <div className="arb-counts">
    <div className="arb-bar" role="img" aria-label={`${label}: ${aria}, ${counts.total} scored questions`}>
      {categoryLabels.map(({ key, className }) => <span key={key} className={className} style={{ flexBasis: `${(counts[key]! / total) * 100}%` }} />)}
    </div>
    <ul>{categoryLabels.map(({ key, label: category, symbol, className }) => <li className={className} key={key}><span><b aria-hidden="true">{symbol}</b> {category}</span> <strong>{counts[key]}</strong></li>)}</ul>
    <small>{counts.total} scored questions</small>
  </div>;
}

function DrillQuestions({ breakdown }: { breakdown: Breakdown["sections"][number]["groups"][number] }) {
  if (!breakdown.questionOutcomes) return <p className="arb-partial">Per-question result detail is unavailable for this historical result.</p>;
  return <QuestionOutcomes key={breakdown.id} outcomes={breakdown.questionOutcomes} />;
}

function QuestionOutcomes({ outcomes }: { outcomes: NonNullable<Breakdown["sections"][number]["groups"][number]["questionOutcomes"]> }) {
  const [filter, setFilter] = useState("all");
  const filtered = outcomes.filter(item => filter === "all" || item.outcome === filter);
  return <><div className="arb-basis arb-filter" role="group" aria-label="Filter questions">
    {[{key:"all", label:"All"}, ...categoryLabels].map(category =>
      <button type="button" key={category.key} aria-pressed={filter === category.key} onClick={() => setFilter(category.key)}>{category.label}</button>)}
  </div>
  {!filtered.length && <p>No questions in this category.</p>}
  <ol className="arb-questions">{filtered.map((question) => <li key={question.number} className={`is-${question.outcome}`}>
    <span>Question {question.number}</span><b>{question.outcome === "correct" ? "✓ Correct" : question.outcome === "incorrect" ? "× Incorrect" : "○ Unanswered"}</b>
  </li>)}</ol></>;
}

export function AttemptResultBreakdown({ resourceId, assignmentId, actorId, attemptId, heading = "Result breakdown" }: Props) {
  const [basis, setBasis] = useState<"original" | "current">("current");
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; data?: Breakdown; error?: true }>();
  const key = `${resourceId}:${assignmentId}:${actorId}:${attemptId}:${basis}:${version}`;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/test-center/attempts/breakdown", {
          method: "POST", cache: "no-store", signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resourceId, assignmentId, actorId, attemptId, basis }),
        });
        if (!response.ok) throw new Error("breakdown_unavailable");
        const data = await response.json() as Breakdown;
        if (!controller.signal.aborted) setState({ key, data });
      } catch {
        if (!controller.signal.aborted) setState({ key, error: true });
      }
    }
    void load();
    return () => controller.abort();
  }, [resourceId, assignmentId, actorId, attemptId, basis, key]);

  const data = state?.key === key ? state.data : undefined;
  return <section className="arb" aria-label={heading} aria-busy={!state || state.key !== key}>
    <header className="arb-head"><div><p className="arb-eyebrow">{heading}</p>
      {data && <small>{data.packageCode} · version {data.packageVersion}</small>}
    </div>
      <div className="arb-basis" role="group" aria-label="Result basis">
        <button type="button" aria-pressed={basis === "current"} onClick={() => setBasis("current")}>Current</button>
        <button type="button" aria-pressed={basis === "original"} onClick={() => setBasis("original")}>Original</button>
      </div>
    </header>
    {!state || state.key !== key ? <p role="status">Loading result counts…</p> : state.error ? <p role="alert">Result breakdown unavailable. <button type="button" className="arb-link" onClick={() => setVersion((value) => value + 1)}>Retry</button></p>
      : !data ? <p role="alert">Result breakdown unavailable. <button type="button" className="arb-link" onClick={() => setVersion((value) => value + 1)}>Retry</button></p>
      : data.status === "in_progress" ? <p className="arb-partial">This attempt is in progress. Correct, incorrect, and unanswered counts appear after submission.</p>
        : data.status === "unavailable" ? <p className="arb-partial">{data.unavailableReason === "revision_unavailable" ? "The pinned package revision could not be verified." : data.unavailableReason === "result_missing" ? "The submitted attempt has no recorded result." : "This result does not include a complete count breakdown."}</p>
          : <>
            <p className="arb-basis-label">{data.basisLabel}</p>
            <div className="arb-overall"><h3>Overall</h3>{data.overall ? <SummaryBar counts={data.overall} label="Overall result" /> : <p className="arb-partial">Overall counts unavailable.</p>}</div>
            {data.sections.map((section) => <section className="arb-section" key={section.section}>
              <div className="arb-section-head"><h3>{section.section === "structure" ? "Structure" : section.section[0].toUpperCase() + section.section.slice(1)}</h3>
                {section.counts ? <SummaryBar counts={section.counts} label={`${section.section} result`} /> : <p className="arb-partial">Section counts unavailable.</p>}
              </div>
              {!!section.groups.length && <div className="arb-groups">{section.groups.map((group) => <details key={group.id} className="arb-group">
                <summary><span><b>{group.label}</b><small>{group.questions.length ? `Questions ${group.questions[0]}–${group.questions.at(-1)} · ${group.questions.length} questions` : "No selected questions"}</small></span>
                  {group.counts ? <span className="arb-group-summary">{group.counts.correct} ✓ · {group.counts.incorrect} × · {group.counts.unanswered} ○</span> : <span className="arb-partial">Breakdown unavailable</span>}
                </summary>
                {group.counts && <SummaryBar counts={group.counts} label={group.label} />}
                <DrillQuestions breakdown={group} />
              </details>)}</div>}
            </section>)}
          </>}
  </section>;
}
