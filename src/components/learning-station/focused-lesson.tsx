"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SleepingCat } from "./cat";

type Sentence = { subject: string; predicate: string };
const foundation = {
  example: { subject: "The little orange cat", predicate: "sleeps" },
  contrast: { subject: "The cat", predicate: "sleeps" },
};

function SentenceMap({ item }: { item: Sentence }) {
  return <div className="ls-map" aria-label="Sentence diagram">
    <span className="ls-subject">{item.subject}<small>Complete subject</small></span>
    <span>{item.predicate}.<small>What happens</small></span>
  </div>;
}

function ReadAloud({ item }: { item: Sentence }) {
  const [error, setError] = useState(false);
  function speak() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return setError(true);
    const line = new SpeechSynthesisUtterance([item.subject, item.predicate].join(" ") + ".");
    const voice = window.speechSynthesis.getVoices().find(v => v.localService && v.lang.startsWith("en"));
    if (!voice) return setError(true);
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = .88;
    line.onerror = event => { if (!["canceled", "interrupted"].includes(event.error)) setError(true); };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(line);
  }
  return error ? <small role="status">Device voice unavailable. Read the sentence aloud.</small> :
    <button className="ls-listen" onClick={speak} title="Use the device voice">
      <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M2 8h3l5-4v12l-5-4H2zM13 7q3 3 0 6m3-9q6 6 0 12"/></svg>Listen
    </button>;
}

export function SubjectExample({ project = false, next }: { project?: boolean; next: () => void }) {
  const [expanded, setExpanded] = useState(true);
  const [revealed, setRevealed] = useState(!project);
  const item = expanded ? foundation.example : foundation.contrast;
  return <article className="ls-paper ls-example">
    <div className="ls-art"><SleepingCat /></div>
    <div className="ls-copy">
      <div className="ls-row"><span className="eyebrow">Worked example</span><ReadAloud item={item} /></div>
      <h2>Who is sleeping?</h2>
      {revealed ? <SentenceMap item={item}/> : <p className="ls-sentence">{[item.subject, item.predicate].join(" ")}.</p>}
      <p>{!revealed ? "Read the sentence aloud. Which words belong together?" : expanded ?
        <><em>Little</em> and <em>orange</em> tell us which cat. Keep them with <em>the</em> and <em>cat</em> to form the <strong>complete subject</strong>.</> :
        <>The subject is shorter now. <em>The cat</em> still names who is sleeping. The action stays the same.</>}</p>
      <div className="ls-actions">
        {!revealed ? <button className="button button-primary" onClick={()=>setRevealed(true)}>Reveal diagram</button> :
        <button className="button button-primary" onClick={next}>{project ? "Try as a class →" : "Try it yourself →"}</button>}
        <button className="button button-quiet" onClick={()=>setExpanded(!expanded)}>{expanded ? "Remove details" : "Add details"}</button>
        {project && revealed && <button className="button button-quiet" onClick={()=>setRevealed(false)}>Hide diagram</button>}
      </div>
    </div>
  </article>;
}

export function FocusedLesson({ example, practice, fresh, generated, active, onPractice, onFresh, children }: {
  example: (next: () => void) => ReactNode;
  practice: ReactNode;
  fresh?: ReactNode;
  active: boolean;
  generated?: boolean;
  onPractice?: () => void;
  onFresh?: () => void;
  children: (open: () => void) => ReactNode;
}) {
  const [panel, setPanel] = useState<"example" | "practice" | "fresh" | "blocks" | null>(null);
  const shown = panel ?? (active ? "practice" : "example");
  const stage = shown === "practice" && generated ? "fresh" : shown;
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function move(to: NonNullable<typeof panel>) {
    window.speechSynthesis?.cancel();
    setPanel(to === "fresh" && !fresh ? "practice" : to);
    if (to === "practice") onPractice?.();
    if (to === "fresh") onFresh?.();
    requestAnimationFrame(() => {
      const nav = document.getElementById("lesson-steps");
      if (nav && nav.getBoundingClientRect().top < 0) nav.scrollIntoView();
    });
  }
  return <>
    <nav className="ls-steps" id="lesson-steps" aria-label="Lesson steps">
      <button aria-current={stage === "example" ? "step" : undefined} onClick={() => move("example")}><span>01</span>Example</button>
      <button aria-current={stage === "practice" ? "step" : undefined} onClick={() => move("practice")}><span>02</span>Guided practice</button>
      <button aria-current={stage === "fresh" ? "step" : undefined} disabled={!fresh && !onFresh} title={!fresh && !onFresh ? "Try the three guided sentences first" : undefined} onClick={() => move("fresh")}><span>03</span>Fresh sentence</button>
    </nav>
    {shown === "example" && example(() => move("practice"))}
    <div className="ls-paper ls-task" hidden={shown !== "practice"}>{practice}</div>
    {shown === "fresh" && <div className="ls-paper ls-task">{fresh}</div>}
    <button className="ls-options" aria-expanded={shown === "blocks"} onClick={() => move(shown === "blocks" ? "example" : "blocks")}>{shown === "blocks" ? "← Back to example" : "Lesson materials & layout"}</button>
    <div hidden={shown !== "blocks"}>{children(() => move("practice"))}</div>
  </>;
}
