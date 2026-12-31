import { useLayoutEffect, useRef, useState } from "react";
import { LessonScene } from "./lesson-scene";
import { subjectPages } from "./subject-pages";
import { readStation } from "./station-sound";
import { useStationCues } from "./station-cue";
import { PredictionBox, blankExploration, type Exploration } from "./subject-prediction";
import { predictions, challenges, evaluatePrediction } from "./subject-predictions";
import "./subject-instruction.css";

const topics = [...new Set(subjectPages.map(page => page.topic))];

export function SubjectInstruction({ next }: { next: () => void }) {
  const [index, setIndex] = useState(0);
  const [attempts, setAttempts] = useState<Record<string, Exploration>>({});
  const [challenge, setChallenge] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const cues = useStationCues(root);
  const page = subjectPages[index];
  const last = index === subjectPages.length - 1;
  const { title, topic, example, why, demo } = page;
  const [sentence, caption] = expanded && demo ? demo[1] : example;
  const explanation = expanded && demo ? demo[2] : why;
  const [before, focus, after] = sentence.split(/[[\]]/);
  const extension = challenge === null ? undefined : challenges[challenge];
  const item = extension ?? (page.predict && predictions[page.predict]);
  const key = extension ? extension.title : title;
  const state = attempts[key] ?? blankExploration;
  const result = item && state.checked ? evaluatePrediction(item, state.picked) : null;
  const flagged = result?.kind === "incorrect" ? result.marked[0] : undefined;
  const spoken = item ? [key, extension?.model ?? explanation, item.prompt, item.sentence,
    flagged === undefined ? "" : `Check word ${flagged + 1}, ${item.sentence.split(" ")[flagged]}.`,
    result?.detail].filter(Boolean).join(" ") :
    [title, sentence.replaceAll("[", "").replaceAll("]", "").replace("___", "blank"), caption, explanation].join(" ");
  function go(to: number, fromOutline = false) {
    setChallenge(null);
    if (to === index) return;
    moved.current = !fromOutline;
    if (!fromOutline && to === index + 1) cues.next();
    setExpanded(false);
    setIndex(to);
  }
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus({ preventScroll: true });
    const rect = root.current?.getBoundingClientRect();
    if (rect && (rect.top < 0 || rect.bottom > window.innerHeight)) {
      root.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [index, challenge]);

  return <div ref={root} className="subject-guide ls-paper">
    <div className="lesson-tools">
      <label className="lesson-outline">
        <span>Lesson outline · {index + 1} of {subjectPages.length}</span>
        <b aria-hidden="true">{topic} ▾</b>
        <select aria-label="Lesson outline · Choose a step" value={index} onChange={e => go(Number(e.target.value), true)}>
          {topics.map(section => <optgroup key={section} label={section}>
            {subjectPages.map((item, i) => item.topic === section &&
              <option key={item.title} value={i}>{i + 1}. {item.title}</option>)}
          </optgroup>)}
        </select>
      </label>
      <button type="button" className="ls-listen" onClick={() => readStation(spoken)}>Listen</button>
    </div>
    {extension && <label className="challenge-nav">Private challenge
      <select className="challenge-picker" value={challenge ?? 0} onChange={e => setChallenge(Number(e.target.value))}>
        {challenges.map((entry, i) => <option key={entry.title} value={i}>{i+1}. {entry.title}</option>)}
      </select>
    </label>}
    <div className={extension ? "challenge-spread" : "lesson-spread"}>
      {!extension && <LessonScene page={page}/>}
      <div className="lesson-body">
        <div className="eyebrow">{extension ? "Structure lab" : page.predict ? "Your turn" : last ? "Take it with you" : "Example " + (index + 1)}</div>
        <h2 tabIndex={-1} ref={heading}>{key}</h2>
        {item ? <>
          <p className="lesson-reason">{extension?.model ?? why}</p>
          <PredictionBox key={key} item={item} state={state}
            change={value => setAttempts(old => ({ ...old, [key]: value }))}/>
        </> : <div aria-live="polite" aria-atomic="true">
          <p className="lesson-line">{before}{focus && <mark key={sentence}>{focus}</mark>}{after}</p>
          {caption && <p className="lesson-caption">{caption}</p>}
          <p className="lesson-reason">{explanation}</p>
        </div>}
        {!extension && demo && <button className={page.check ? "lesson-check button button-quiet" : "lesson-demo button button-quiet"}
          type="button" onClick={() => setExpanded(!expanded)}>
          {expanded ? page.check ? "Hide explanation" : "Show the first example" : demo[0]}
        </button>}
        {last && !extension && <div className="challenge-invite">
          <p>Ready for a harder example? Try six private sentences with competing nouns, passive verbs and two clauses. These examples stay separate from your saved rounds.</p>
          <button type="button" className="challenge-open button button-quiet" data-station-cue="silent"
            onClick={() => { moved.current = true; cues.next(); setChallenge(0); }}>Try the optional challenge →</button>
        </div>}
      </div>
    </div>
    {extension && challenge !== null ? <div className="lesson-controls">
      <button type="button" className="button button-quiet" onClick={() => { moved.current = true; setChallenge(null); }}>Back to lesson</button>
      <button type="button" className="button button-primary" data-station-cue="silent" onClick={() => {
        moved.current = true;
        cues.next();
        setChallenge(challenge + 1 < challenges.length ? challenge + 1 : null);
      }}>{challenge + 1 < challenges.length ? "Next challenge →" : "Finish challenge"}</button>
    </div> : <div className="lesson-controls">
      <button type="button" className="button button-quiet" disabled={!index} onClick={() => go(index - 1)}>Back</button>
      {last && <button type="button" className="button button-quiet" onClick={() => go(0)}>Read again</button>}
      <button type="button" className="lesson-next button button-primary" data-station-cue="silent"
        onClick={() => last ? next() : go(index + 1)}>
        {last ? "Guided example" : index === subjectPages.length - 2 ? "Finish lesson" : "Next"} →
      </button>
    </div>}
  </div>;
}
