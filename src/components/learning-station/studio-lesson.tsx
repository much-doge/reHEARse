"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SleepingCat } from "./cat";
import { Feedback, Mark, StationIcon } from "./feedback";
import { GuidedDog } from "./guided-dog";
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
  const [result, setResult] = useState<"clue" | "correct" | "incorrect" | "partial" | "complete" | "revealed">("clue");
  const firstWord = useRef<HTMLButtonElement>(null);
  const { prompt, target, hint, answer } = guide[index];
  const shown = result === "correct" || result === "complete" || result === "revealed";
  const retry = result === "incorrect" || result === "partial";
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
    setResult("clue");
  }

  function respond() {
    if (shown) return last ? next() : reset(index + 1);
    if (retry) return reset(index);
    if (project) return setResult("revealed");
    if (!picked.length) return;
    const hits = picked.filter(i => target.includes(i)).length;
    const exact = hits === target.length && hits === picked.length;
    const kind = exact ? (last ? "complete" : "correct") : hits ? "partial" : "incorrect";
    setResult(kind);
    window.dispatchEvent(new CustomEvent("station-cue", { detail: kind }));
  }

  const detail = shown ? answer : result === "partial"
    ? picked.some(i => !target.includes(i))
      ? "We found a match. Let’s leave out the crossed words and check again."
      : "We have part of the group. Let’s include the animal and its details."
    : retry ? hint : project ? "Let’s discuss our choices before we reveal the answer."
      : last ? "Compare the two dogs. Which words tell us exactly which one?"
        : index === 0 ? "Let’s choose one word for the action." : "Let’s choose one word that names the animal.";

  function listen() {
    window.dispatchEvent(new CustomEvent("station-read", {
      detail: [prompt, "Our small dog barks.", detail].join(" "),
    }));
  }

  return <article className="ls-paper studio-guided">
    <div className="studio-garden">
      <GuidedDog key={index} compare={last} complete={last && shown} />
      {last && shown && <strong>Our small dog</strong>}
    </div>
    <div className="studio-trial">
      <div className="ls-row">
        <span className="eyebrow">Step {index + 1} of {guide.length}</span>
        <button type="button" className="ls-listen" onClick={listen}><StationIcon kind="listen" /> Listen</button>
      </div>
      <h2 aria-live="polite">{prompt}</h2>
      {project ? <p className="ls-sentence">{words.map((word,i) =>
        <span key={word}>{i > 0 && " "}{shown && target.includes(i) ? <mark>{word}</mark> : word}</span>)}.</p> :
        <div className="ls-token-row" role="group" aria-label={prompt}>
          {words.map((word, i) => {
            const selected = picked.includes(i);
            const mark = !selected ? undefined : result === "clue" ? "selected" :
              target.includes(i) ? "correct" : "incorrect";
            return <button key={word} type="button" data-mark={mark}
              ref={i === 0 ? firstWord : undefined}
              aria-pressed={selected} disabled={result !== "clue"}
              aria-label={selected && result !== "clue" ? `${word}, ${mark}` : undefined}
              onClick={() => setPicked(selected ? picked.filter(n => n !== i) : [...picked, i])}>
              {word}{mark && <Mark kind={mark} />}
            </button>;
          })}.
        </div>}
      <Feedback kind={result} detail={detail} />
      <div className="ls-actions">
        <button type="button" className="button button-primary" onClick={respond}
          disabled={!project && !picked.length}>
          <StationIcon kind={shown ? "next" : project ? "revealed" : retry ? "retry" : "correct"} />
          {shown ? last ? "Sentence practice" : "Next" : project ? "Reveal" : retry ? "Try again" : "Check"}
        </button>
        {project && shown && <button type="button" className="button button-quiet"
          onClick={() => reset(index)}><StationIcon kind="hide" /> Hide clues</button>}
      </div>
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
      <div hidden={stage !== 1}><Guided key={project ? String(stage) : "learner"} project={project} next={() => move(2)} /></div>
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
