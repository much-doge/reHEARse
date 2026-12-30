"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SleepingCat } from "./cat";
import "./studio-lesson.css";

const stages = ["Explore", "Guided practice", "Sentence practice"] as const;
const clues = [
  "We find the verb first. What happens? Something sleeps.",
  "What sleeps? “Cat” is the head, the main word in our subject.",
  "Which cat? We keep “the”, “little” and “orange” with “cat”. The complete subject is “The little orange cat”.",
];

function Explore({ project, next }: { project: boolean; next: () => void }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step === 2) setPlaying(false);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  function play() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStep(reduced ? 3 : 1);
    setPlaying(!reduced);
  }

  return <article className="ls-paper ls-example">
    <div className="ls-art"><SleepingCat /></div>
    <div className="ls-copy">
      <h2>Who is sleeping?</h2>
      <p>“Sleeps.” Can we tell who sleeps?</p>
      <p className="ls-sentence" data-clue={step}>
        <span>The little orange <span>cat</span></span> <span>sleeps</span>.
      </p>
      <div aria-live="polite">
        {step === 0 && <p>Which words give us the whole picture?</p>}
        {step > 0 && <ol className="studio-clues">
          {clues.slice(0, step).map((clue, index) => <li key={index}>{clue}</li>)}
        </ol>}
      </div>
      <div className="ls-actions">
        <button type="button" className="button button-quiet" onClick={playing ? () => setPlaying(false) : play}>
          {playing ? "Pause" : step ? "Replay" : project ? "Reveal clues" : "Show me how"}
        </button>
        {step > 0 && step < 3 && <button type="button" className="button button-quiet"
          onClick={() => { setPlaying(false); setStep(step + 1); }}>Next clue</button>}
        {project && step > 0 && <button type="button" className="button button-quiet"
          onClick={() => { setPlaying(false); setStep(0); }}>Hide clues</button>}
        {step === 3 && <button type="button" className="button button-primary" onClick={next}>Try one together →</button>}
      </div>
    </div>
  </article>;
}

const guide = [
  ["What happens?", "We find the verb “barks”."],
  ["Who barks?", "“Dog” is the main word. Now we look for details about the dog."],
  ["Which words belong together?", "Our small dog is the complete subject. “Our” and “small” tell us which dog."],
];

function Guided({ project, next }: { project: boolean; next: () => void }) {
  const [count, setCount] = useState(0);
  return <article className="ls-paper ls-task">
    <p className="ls-sentence">Our small dog barks.</p>
    <div aria-live="polite">
      {guide.slice(0, count).map(([question, answer]) => <p key={question}>{answer}</p>)}
      {count < guide.length && <h2>{guide[count][0]}</h2>}
    </div>
    <div className="ls-actions">
      {count < guide.length ?
        <button type="button" className="button button-primary" onClick={() => setCount(count + 1)}>
          {project ? "Reveal" : "Check our thinking"} · {count + 1} of {guide.length}
        </button> :
        <button type="button" className="button button-primary" onClick={next}>Sentence practice →</button>}
      {count > 0 && <button type="button" className="button button-quiet" onClick={() => setCount(0)}>
        {project ? "Hide clues" : "Start again"}
      </button>}
    </div>
  </article>;
}

type StudioProps = {
  practice: ReactNode;
  progress: { done: number; total: number; started: boolean };
  help: ReactNode;
  project?: boolean;
  children?: ReactNode;
};

export function StudioLesson({ practice, progress, help, project = false, children }: StudioProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const stage = selected ?? (progress.started ? 2 : 0);
  const panel = useRef<HTMLDivElement>(null);
  function move(index: number) {
    setSelected(index);
    requestAnimationFrame(() => panel.current?.focus());
  }
  return <div className="studio-lesson">
    <div className="ls-row">
      <span className="eyebrow">Sentence foundations · 01.01</span>
      {!project && progress.total > 0 && <span role="status">
        {progress.done >= progress.total ? "Practice complete. Nicely done!" :
          `${progress.done} of ${progress.total} sentences explored`}
      </span>}
    </div>
    <h1>Finding the Complete Subject</h1>
    <p className="ls-goal">Can we spot every word that tells us who or what the sentence is about?</p>
    <nav className="ls-steps" aria-label="Lesson steps">
      {stages.map((name, index) => <button type="button" key={name}
        aria-current={stage === index ? "step" : undefined} onClick={() => move(index)}>
        <span>0{index + 1}</span>{name}
      </button>)}
    </nav>
    <div ref={panel} tabIndex={-1} role="region" aria-label={stages[stage]}>
      {stage === 0 && <Explore key={String(project)} project={project} next={() => move(1)} />}
      {stage === 1 && <Guided key={String(project)} project={project} next={() => move(2)} />}
      <div className="ls-paper ls-task" hidden={stage !== 2}>{practice}</div>
    </div>
    {!project && <details className="studio-tip">
      <summary title="The subject names who or what the sentence is about.">What does “subject” mean?</summary>
      <p>The subject names who or what the sentence is about. <Link href="/vocabulary" prefetch={false}>Open Vocabulary</Link></p>
    </details>}
    {children && <details><summary>Lesson materials &amp; layout</summary>{children}</details>}
    {help}
  </div>;
}
