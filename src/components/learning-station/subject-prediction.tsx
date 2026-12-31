import { useLayoutEffect, useRef } from "react";
import { Feedback, Mark, StationIcon } from "./feedback";
import { WordTile } from "./subject-labels";
import { useStationCues } from "./station-cue";
import { evaluatePrediction, type Prediction } from "./subject-predictions";

export type Exploration = { picked: number[]; checked: boolean; history: number[][] };
export const blankExploration: Exploration = { picked: [], checked: false, history: [] };

function ChoiceReview({ item, history }: { item: Prediction; history: number[][] }) {
  const words = item.sentence.split(" ");
  return <details className="choice-review">
    <summary data-station-cue="silent">Review my choices</summary>
    <ol>{history.map((selection, i) => {
      const result = evaluatePrediction(item, selection);
      const outcome = { correct: "Correct", partial: "Incomplete", incorrect: "Try again" }[result.kind];
      return <li key={i} data-outcome={result.kind}>
        <strong><StationIcon kind={result.kind}/>Choice {i + 1} · {outcome}</strong>
        <p className="choice-sentence">{words.map((word, index) => {
          const flagged = result.kind === "incorrect" && result.marked.includes(index);
          return <span key={index}>{index > 0 && " "}{selection.includes(index)
            ? <mark className={flagged ? "choice-flag" : undefined}>
              <span className="choice-label">Selected word {index + 1}, {flagged && "check this word, "}</span>
              {word}{flagged && <StationIcon kind="incorrect"/>}
            </mark>
            : word}</span>;
        })}</p>
        <p>{result.detail}</p>
      </li>;
    })}</ol>
  </details>;
}

export function PredictionBox({ item, state, change }: {
  item: Prediction; state: Exploration; change: (value: Exploration) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const cues = useStationCues(root);
  const first = useRef<HTMLButtonElement>(null);
  const { picked, checked, history } = state;
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (!checked && refocus.current) { refocus.current = false; first.current?.focus(); }
  }, [checked]);
  const words = item.sentence.split(" ");
  const normalized = words.map(word => word.toLowerCase());
  const result = checked ? evaluatePrediction(item, picked) : null;
  const success = result?.kind === "correct";
  const roles = success ? item.roles.split("|") : [];
  function respond() {
    if (result) {
      change({ ...state, checked: false, picked: result.kind === "partial" ? picked : [] });
      refocus.current = true;
      return;
    }
    if (!picked.length) return;
    const confirm = cues.begin(item.sentence, false);
    confirm(evaluatePrediction(item, picked).kind, false);
    change({ picked, checked: true, history: [...history, picked] });
  }
  return <div className="prediction" ref={root}>
    <p className="prediction-prompt">{item.prompt}</p>
    <div className="ls-token-row" role="group" aria-label={item.prompt}>
      {words.map((word, i) => {
        const selected = picked.includes(i);
        const position = normalized.indexOf(normalized[i]) !== normalized.lastIndexOf(normalized[i]) ? "word " + (i + 1) : undefined;
        const mark = result?.marked.includes(i) ? result.kind === "incorrect" ? "incorrect" : "correct" :
          selected ? "selected" : undefined;
        return <WordTile key={i} index={i} role={roles[i]}>
          <button type="button" ref={i === 0 ? first : undefined} aria-pressed={selected}
            aria-label={[word, position, roles[i], mark !== "selected" && mark].filter(Boolean).join(", ")}
            data-mark={mark} disabled={checked}
            onClick={() => { if (!checked) change({ ...state, picked: selected ? picked.filter(n => n !== i) : [...picked, i] }); }}>
            {word}{mark && <Mark kind={mark}/>}
          </button>
        </WordTile>;
      })}
    </div>
    {result && <Feedback kind={result.kind} detail={result.detail}/>}
    <div className="prediction-controls">
      <button type="button" className="button button-primary" data-station-cue={result ? "retry" : "silent"}
        disabled={!picked.length} onClick={respond}>{success ? "Try from memory" : result ? "Try again" : "Check choice"}</button>
      <small>Private to this lesson · clears on reload</small>
    </div>
    {history.length > 0 && <ChoiceReview key={checked ? "checked" : "retry"} item={item} history={history}/>}
  </div>;
}
