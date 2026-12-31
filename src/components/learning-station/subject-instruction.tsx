import { useLayoutEffect, useRef, useState } from "react";
import { LessonScene } from "./lesson-scene";
import { subjectPages } from "./subject-pages";
import { readStation } from "./station-sound";
import { useStationCues } from "./station-cue";
import "./subject-instruction.css";

const topics = [...new Set(subjectPages.map(page => page.topic))];

export function SubjectInstruction({ next }: { next: () => void }) {
  const [index, setIndex] = useState(0);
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
  function go(to: number) {
    if (to === index) return;
    moved.current = true;
    if (to === index + 1) cues.next();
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
  }, [index]);

  return <div ref={root} className="subject-guide ls-paper">
    <div className="lesson-tools">
      <label className="lesson-outline">
        <span>Lesson outline · {index + 1} of {subjectPages.length}</span>
        <b aria-hidden="true">{topic} ▾</b>
        <select aria-label="Lesson outline · Choose a step" value={index} onChange={e => go(Number(e.target.value))}>
          {topics.map(section => <optgroup key={section} label={section}>
            {subjectPages.map((item, i) => item.topic === section &&
              <option key={item.title} value={i}>{i + 1}. {item.title}</option>)}
          </optgroup>)}
        </select>
      </label>
      <button type="button" className="ls-listen" onClick={() => readStation(
        [title, sentence.replaceAll("[", "").replaceAll("]", "").replace("___", "blank"), caption, explanation].join(" ")
      )}>Listen</button>
    </div>
    <div className="lesson-spread">
      <LessonScene page={page}/>
      <div className="lesson-body">
        <div className="eyebrow">{page.check ? "Self-check" : last ? "Take it with you" : "Example " + (index + 1)}</div>
        <h2 tabIndex={-1} ref={heading}>{title}</h2>
        <div aria-live="polite" aria-atomic="true">
          <p className="lesson-line">{before}{focus && <mark key={sentence}>{focus}</mark>}{after}</p>
          {caption && <p className="lesson-caption">{caption}</p>}
          <p className="lesson-reason">{explanation}</p>
        </div>
        {demo && <button className={page.check ? "lesson-check button button-quiet" : "lesson-demo button button-quiet"}
          type="button" onClick={() => setExpanded(!expanded)}>
          {expanded ? page.check ? "Hide explanation" : "Show the first example" : demo[0]}
        </button>}
      </div>
    </div>
    <div className="lesson-controls">
      <button type="button" className="button button-quiet" disabled={!index} onClick={() => go(index - 1)}>Back</button>
      {last && <button type="button" className="button button-quiet" onClick={() => go(0)}>Read again</button>}
      <button type="button" className="lesson-next button button-primary" data-station-cue="silent"
        onClick={() => last ? next() : go(index + 1)}>
        {last ? "Guided example" : index === subjectPages.length - 2 ? "Finish lesson" : "Next"} →
      </button>
    </div>
  </div>;
}
