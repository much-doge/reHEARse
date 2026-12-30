"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SleepingCat } from "./cat";
import "./studio-lesson.css";

const stages = ["Explore", "Guided practice", "Sentence practice"] as const;
const clues = [
  "A verb tells us what happens or describes a state. Here, “sleeps” tells us what happens. We need a subject to know who sleeps.",
  "A noun names someone or something. “Cat” names the animal that sleeps. It’s the head, or main word, of our subject.",
  "Which cat? We keep “the”, “little” and “orange” with “cat”. The complete subject is “The little orange cat”.",
];

function Explore({ project, next }: { project: boolean; next: () => void }) {
  const [expanded, setExpanded] = useState(true);
  const [voiceError, setVoiceError] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  function listen() {
    const speech = window.speechSynthesis;
    const voice = speech?.getVoices().find(v => v.localService && /^en(-|$)/i.test(v.lang));
    if (!voice || !window.SpeechSynthesisUtterance) return setVoiceError(true);
    speech.cancel();
    const line = new SpeechSynthesisUtterance(expanded ? "The little orange cat sleeps." : "The cat sleeps.");
    line.voice = voice;
    line.lang = voice.lang;
    line.rate = 0.88;
    line.onerror = event => {
      if (!["canceled", "interrupted"].includes(event.error)) setVoiceError(true);
    };
    setVoiceError(false);
    speech.speak(line);
  }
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
    window.speechSynthesis?.cancel();
    setExpanded(true);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStep(1);
    setPlaying(!reduced);
  }

  return <article className="ls-paper ls-example">
    <div className="ls-art"><SleepingCat /></div>
    <div className="ls-copy">
      <h2>Who is sleeping?</h2>
      {step === 0 && <p>“Sleeps.” Can we tell who sleeps?</p>}
      <p className="ls-sentence" data-clue={step}>
        <span>The {expanded && "little orange "}<span>cat</span>{step === 3 && <small>Complete subject</small>}</span>{" "}
        <span>sleeps.{step === 3 && <small>Verb</small>}</span>
      </p>
      <div aria-live="polite">
        {step === 0 && <p>Which words give us the whole picture?</p>}
        {step > 0 && <p className="studio-clue">
          {expanded ? clues[step - 1] : "“The cat” is still a complete subject. We know who sleeps, even without the details."}
        </p>}
      </div>
      {step === 3 && <div className="ls-actions">
        <button type="button" className="ls-listen" onClick={listen}>Listen</button>
        <button type="button" className="button button-quiet" onClick={() => {
          window.speechSynthesis?.cancel();
          setExpanded(!expanded);
        }}>{expanded ? "Remove details" : "Add details"}</button>
        {voiceError && <small role="status">No local voice available. We can read the sentence aloud.</small>}
      </div>}
      <div className="ls-actions">
        <button type="button" className="button button-quiet" onClick={playing ? () => setPlaying(false) : play}>
          {playing ? "Pause" : step ? "Replay" : project ? "Reveal clues" : "Show me how"}
        </button>
        {step > 0 && step < 3 && <button type="button" className="button button-primary"
          onClick={() => { setPlaying(false); setStep(step + 1); }}>Next clue</button>}
        {project && step > 0 && <button type="button" className="button button-quiet"
          onClick={() => { window.speechSynthesis?.cancel(); setExpanded(true); setPlaying(false); setStep(0); }}>Hide clues</button>}
        {step === 3 && <button type="button" className="button button-primary" onClick={next}>Try one together →</button>}
      </div>
    </div>
  </article>;
}

const words = ["Our", "small", "dog", "barks"];
const guide = [
  { prompt: "Which verb tells us what happens?", target: [3],
    hint: "We need just the action word. What sound does the dog make?",
    answer: "“Barks” tells us what happens. Now we can ask who barks." },
  { prompt: "Which noun names the animal?", target: [2],
    hint: "Choose just the name of the animal, without its details.",
    answer: "“Dog” is the main word in our subject. Which words tell us more about it?" },
  { prompt: "Which words form the complete subject?", target: [0, 1, 2],
    hint: "Keep the animal and its details together. Leave out the action.",
    answer: "“Our small dog” is the complete subject. “Our” and “small” tell us which dog." },
];

function Guided({ project, next }: { project: boolean; next: () => void }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<"choosing" | "retry" | "shown">("choosing");
  const firstWord = useRef<HTMLButtonElement>(null);
  const { prompt, target, hint, answer } = guide[index];
  const shown = result === "shown";
  const last = index === guide.length - 1;

  const focusFirstWord = useRef(false);
  useLayoutEffect(() => {
    if (focusFirstWord.current) {
      focusFirstWord.current = false;
      firstWord.current?.focus();
    }
  }, [index, result]);

  function reset(to: number) {
    focusFirstWord.current = !project;
    setIndex(to);
    setPicked([]);
    setResult("choosing");
  }

  function respond() {
    if (shown) return last ? next() : reset(index + 1);
    if (result === "retry") return reset(index);
    const matches = picked.length === target.length && target.every(i => picked.includes(i));
    setResult(project || matches ? "shown" : "retry");
  }

  return <article className="ls-paper ls-task">
    <h2 aria-live="polite">{prompt}</h2>
    {project ? <p className="ls-sentence">Our small dog barks.</p> :
      <div className="ls-token-row" role="group" aria-label={prompt}>
        {words.map((word, i) => <button key={word} type="button"
          ref={i === 0 ? firstWord : undefined}
          aria-pressed={picked.includes(i)} disabled={result !== "choosing"}
          onClick={() => setPicked(picked.includes(i) ? picked.filter(n => n !== i) : [...picked, i])}>
          {word}
        </button>)}.
      </div>}
    <div role="status">{shown ? answer : result === "retry" ? hint :
      !project && (last ? "Select all the words that belong together." : "Select one word.")}</div>
    <div className="ls-actions">
      <button type="button" className="button button-primary" onClick={respond}
        disabled={!project && !picked.length}>
        {shown ? last ? "Sentence practice →" : "Next" :
          project ? "Reveal" : result === "retry" ? "Try again" : "Check"}
      </button>
      {project && shown && <button type="button" className="button button-quiet"
        onClick={() => reset(index)}>Hide clues</button>}
    </div>
  </article>;
}

const helpStages = ["explore", "guided", "practice"] as const;

type StudioProps = {
  practice: ReactNode;
  progress: { done: number; total: number; started: boolean };
  help: ReactNode | ((stage: typeof helpStages[number]) => ReactNode);
  project?: boolean;
  children?: ReactNode;
};

export function StudioLesson({ practice, progress, help, project = false, children }: StudioProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const stage = selected ?? (progress.started ? 2 : 0);
  const panel = useRef<HTMLDivElement>(null);
  // Focus the committed panel before the next key can target a child control.
  useLayoutEffect(() => {
    if (selected !== null) panel.current?.focus();
  }, [selected]);

  function move(index: number) {
    setSelected(index);
  }
  return <div className="studio-lesson">
    <div className="ls-row">
      <span className="eyebrow">Sentence foundations · 01.01</span>
      {!project && stage === 2 && progress.total > 0 && <span role="status">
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
      <div hidden={stage !== 1}><Guided key={String(project)} project={project} next={() => move(2)} /></div>
      <div className="ls-paper ls-task" hidden={stage !== 2}>{practice}</div>
    </div>
    {!project && <details className="studio-tip">
      <summary>Subject, verb and noun</summary>
      <p>In “The little orange cat sleeps”, the <strong>verb</strong> “sleeps” tells us what happens.
        The <strong>noun</strong> “cat” names the animal. We keep the details with “cat” to form
        the <strong>complete subject</strong> “The little orange cat”.</p>
    </details>}
    {children && <details><summary>Lesson materials &amp; layout</summary>{children}</details>}
    {typeof help === "function" ? help(helpStages[stage]) : help}
  </div>;
}
