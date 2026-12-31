import { useLayoutEffect, useRef } from "react";
import { Feedback, Mark } from "./feedback";
import { WordTile } from "./subject-labels";
import { playCue } from "./station-cue";
import { evaluatePrediction, type Prediction } from "./subject-predictions";

export type Exploration = { picked: number[]; checked: boolean; history: number[][] };
export const blankExploration: Exploration = { picked: [], checked: false, history: [] };

export function PredictionBox({ item, state, change }: {
  item: Prediction; state: Exploration; change: (value: Exploration) => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  const { picked, checked, history } = state;
  const refocus = useRef(false);
  useLayoutEffect(() => {
    if (!checked && refocus.current) { refocus.current = false; first.current?.focus(); }
  }, [checked]);
  const words = item.sentence.split(" ");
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
    change({ picked, checked: true, history: [...history, picked] });
    playCue(evaluatePrediction(item, picked).kind);
  }
  return <div className="prediction">
    <p className="prediction-prompt">{item.prompt}</p>
    <div className="ls-token-row" role="group" aria-label={item.prompt}>
      {words.map((word, i) => {
        const selected = picked.includes(i);
        const mark = result?.marked.includes(i) ? result.kind === "incorrect" ? "incorrect" : "correct" :
          selected ? "selected" : undefined;
        return <WordTile key={i} index={i} role={roles[i]}>
          <button type="button" ref={i === 0 ? first : undefined} aria-pressed={selected}
            aria-label={[word, roles[i], mark !== "selected" && mark].filter(Boolean).join(", ")}
            data-mark={mark} disabled={checked}
            onClick={() => { if (!checked) change({ ...state, picked: selected ? picked.filter(n => n !== i) : [...picked, i] }); }}>
            {word}{mark && <Mark kind={mark}/>}
          </button>
        </WordTile>;
      })}
    </div>
    {result && <Feedback kind={result.kind} detail={result.detail}/>}
    <div className="prediction-controls">
      <button type="button" className="button button-primary" data-station-cue={result ? "retry" : "check"}
        disabled={!picked.length} onClick={respond}>{success ? "Try from memory" : result ? "Try again" : "Check choice"}</button>
      <small>Private to this lesson · clears on reload</small>
    </div>
    {history.length > 0 && <details>
      <summary>Review my choices</summary>
      <ol>{history.map((selection, i) => <li key={i}>
        <strong>{words.filter((_, n) => selection.includes(n)).join(" ")}</strong>
        <p>{evaluatePrediction(item, selection).detail}</p>
      </li>)}</ol>
    </details>}
  </div>;
}
