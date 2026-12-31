"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useStationCues } from "./station-cue";
import { SleepingCat } from "./cat";
import { Feedback, Mark, StationIcon } from "./feedback";
import { WordTile } from "./subject-labels";
import { GuidedDog } from "./guided-dog";
import "./studio-lesson.css";

import { SubjectInstruction } from "./subject-instruction";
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
        {step === 3 && <button type="button" className="button button-primary" data-station-cue="silent" onClick={next}>Find the subject →</button>}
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

const guidedUrl = "/api/learning-station/guided";
type GuidedEntry = { cursor: string; step: number; picked: number[]; createdAt: string };

function GuidedHistory({ revision, before, setBefore }: { revision: number; before: string; setBefore: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<GuidedEntry[]>([]);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setFailed(false);
      try {
        const response = await fetch(guidedUrl + (before ? "?before=" + before : ""), { signal: controller.signal });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (controller.signal.aborted) return;
        setItems(old => before ? [...old, ...data.entries] : data.entries);
        setMore(data.more);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [open, before, revision, reload]);
  return <details className="guided-history" onToggle={e => { setBefore(""); setOpen(e.currentTarget.open); }}>
    <summary>Guided practice history</summary>
    {failed ? <p role="alert">History unavailable. <button onClick={() => setReload(n => n + 1)}>Reload history</button></p> :
      <>
        {!items.length && !loading && <p>Choose words and press Check to save your first attempt.</p>}
        <ol>{items.map(item => {
          const step = guide[item.step];
          const matched = item.picked.length === step.target.length && item.picked.every(i => step.target.includes(i));
          return <li key={item.cursor}>
            <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-GB")}</time>
            <strong>{step.prompt}</strong>
            You chose “{words.filter((_, i) => item.picked.includes(i)).join(" ")}” · {matched ? "That’s right" : "Try again"}
          </li>;
        })}</ol>
        {loading ? <p role="status">Loading attempts…</p> : more &&
          <button className="button button-quiet" onClick={() => setBefore(items.at(-1)!.cursor)}>Older attempts</button>}
      </>}
  </details>;
}

function Guided({ project, next, active }: { project: boolean; next: () => void; active: boolean }) {
  const trial = useRef<HTMLDivElement>(null);
  const cues = useStationCues(trial, active && !project);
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

  const [saving, setSaving] = useState(false);
  const [retryId, setRetryId] = useState("");
  const [revision, setRevision] = useState(0);
  const [before, setBefore] = useState("");
  async function respond() {
    if (shown) {
      if (last) return next();
      if (!project) cues.next();
      return reset(index + 1);
    }
    if (retry) {
      reset(index);
      setPicked(picked.filter(i => target.includes(i)));
      return;
    }
    if (project) return setResult("revealed");
    if (!picked.length) return;
    if (saving) return;
    const requestId = retryId || crypto.randomUUID();
    const confirm = cues.begin(String(index), Boolean(retryId));
    setSaving(true);
    try {
      const response = await fetch(guidedUrl, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: "guided-dog.v1", requestId, step: index, picked }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok || !(await response.json()).saved) throw Error();
      setRetryId("");
      setRevision(n => n + 1);
      setBefore("");
    } catch {
      setRetryId(requestId);
      return;
    } finally { setSaving(false); }
    const hits = picked.filter(i => target.includes(i)).length;
    const exact = hits === target.length && hits === picked.length;
    const kind = exact ? (last ? "complete" : "correct") : hits ? "partial" : "incorrect";
    setResult(kind);
    confirm(kind === "complete" ? "correct" : kind, last);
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
    <div ref={trial} className="studio-trial">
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
            const role = shown && (last || selected) ? ["Determiner", "Adjective", "Head noun", "Verb"][i] : undefined;
            return <WordTile key={word} role={role} index={i}><button type="button" data-mark={mark}
              ref={i === 0 ? firstWord : undefined}
              aria-pressed={selected} disabled={saving || !!retryId || result !== "clue"}
              aria-label={role ? word + ", " + role : selected && result !== "clue" ? `${word}, ${mark}` : undefined}
              onClick={() => setPicked(selected ? picked.filter(n => n !== i) : [...picked, i])}>
              {word}{mark && <Mark kind={mark} />}
            </button></WordTile>;
          })}.
        </div>}

      <Feedback kind={result} detail={detail} />
      <div className="ls-actions">
        <button type="button" className="button button-primary" onClick={respond}
          data-station-cue={project || retryId || shown ? "silent" : retry ? "retry" : "check"}
          disabled={saving || (!project && !picked.length)}>
          <StationIcon kind={shown ? "next" : project ? "revealed" : retry ? "retry" : "correct"} />
          {saving ? "Saving…" : retryId ? "Retry save" : shown ? last ? "Sentence practice" : "Next" : project ? "Reveal" : retry ? "Try again" : "Check"}
        </button>
        {project && shown && <button type="button" className="button button-quiet"
          onClick={() => reset(index)}><StationIcon kind="hide" /> Hide clues</button>}
      </div>
      {retryId && <p role="alert">Save unconfirmed. Check your connection and lesson access, then retry the same choice.</p>}
      {!project && <GuidedHistory revision={revision} before={before} setBefore={setBefore} />}
    </div>
  </article>;
}

const helpStages = ["explore", "guided", "practice"] as const;

type StudioProps = {
  practice: ReactNode;
  progress: { done: number; total: number; started: boolean; label?: string };
  help: ReactNode | ((stage: typeof helpStages[number]) => ReactNode);
  project?: boolean;
  onMove?: () => void;
  children?: ReactNode;
  finish?: ReactNode;
  position?: string;
  checking?: boolean;
  returnPath?: ReactNode;
  checked?: boolean;
};

export function StudioLesson({ practice, progress, help, project = false, children, onMove, finish, position, checking, returnPath, checked }: StudioProps) {
  const lesson = useRef<HTMLDivElement>(null);
  const transitions = useStationCues(lesson, !project);
  const [selected, setSelected] = useState<number | null>(null);
  const hasFinish = !project && finish != null && finish !== false;
  const stages = project ? ["Who sleeps?", "Find the subject", "Sentence practice"] :
    ["Lesson materials", "Guided example", "Sentence practice"];
  const descriptions = ["Illustrated steps", "Find the subject", "Support · adaptive rounds", "Independent · 3 new sentences"];
  if (hasFinish) stages.push("Subject checkpoint");
  const stage = Math.min(selected ?? (checking ? 3 : progress.started ? 2 : 0), stages.length - 1);
  const panel = useRef<HTMLDivElement>(null);
  // Focus the committed panel before the next key can target a child control.
  useLayoutEffect(() => {
    if (selected !== null) panel.current?.focus();
  }, [selected]);

  function move(index: number, forward = false) {
    if (forward && !project) transitions.next();
    onMove?.();
    setSelected(index);
  }
  return <div ref={lesson} className="studio-lesson">
    <div className="ls-row">
      <span className="eyebrow">Sentence foundations · 01.01</span>
      {!project && stage === (checking ? 3 : 2) && progress.total > 0 && <span role="status">
        {progress.done} of {progress.total} finished
      </span>}
    </div>
    <h1>Finding the Complete Subject</h1>
    <p className="ls-goal">Can we spot every word that tells us who or what the sentence is about?</p>
    <nav className="ls-steps subject-path" aria-label="Lesson steps">
      {stages.map((name, index) => <button type="button" key={name}
        aria-current={stage === index ? "step" : undefined} onClick={() => move(index)}>
        <span>{index === 3 && checked ? "✓" : "0"+(index+1)}</span><b>{name}{!project && <small>{descriptions[index]}</small>}</b>
      </button>)}
    </nav>
    <div ref={panel} tabIndex={-1} role="region" aria-label={stages[stage]}>
      {project ? stage === 0 && <Explore project next={() => move(1)} /> :
        <div hidden={stage !== 0}><SubjectInstruction next={() => move(1, true)} /></div>}
      {stage === 0 && !project && progress.started && <div className="lesson-return">
        <button className="button button-quiet" type="button" data-station-cue="silent"
          onClick={() => move(checking ? 3 : 2)}>Return to {position ?? "your sentence"} →</button>
      </div>}
      <div hidden={stage !== 1}><Guided active={stage === 1} key={project ? String(stage) : "learner"} project={project} next={() => move(2, true)} /></div>
      <div className="ls-paper ls-task" hidden={stage !== 2}>
        {!project && <p className="mode-intro"><strong>Supported practice</strong> Use clues and revise your choices. After the starting sentences, each round of ten adapts to your earlier work.</p>}
        {checking ? returnPath : practice}
        {hasFinish && <div className="guide-finish">
          <button type="button" className="button button-primary" data-station-cue="silent"
            onClick={() => move(3, true)}>{checking ? "Return to checkpoint" : "Open subject checkpoint →"}</button>
        </div>}
      </div>
      {checking && <div className="ls-paper ls-task" hidden={stage !== 3}>
          <p className="mode-intro"><strong>Independent checkpoint</strong> Try three fresh sentences on your own first. Clues and revisions are available. Finish all three to review your choices.</p>
          {practice}
        </div>}
      {stage === 3 && <>
        {!checking && finish}
        <button type="button" className="button button-quiet" onClick={() => move(2)}>Back to sentence practice</button>
      </>}
    </div>
    {project && children && <details><summary>Lesson materials &amp; layout</summary>{children}</details>}
    {(stage !== 3 || checking) && (typeof help === "function" ? help(helpStages[stage] ?? "practice") : help)}
  </div>;
}
