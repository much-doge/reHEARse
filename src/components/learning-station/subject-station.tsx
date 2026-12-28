"use client";

import { useEffect, useState } from "react";
import { foundation, examples, words, subjectClue, type Sentence } from "@/domain/learning-station/subjects";
import { SleepingCat } from "./cat";

function SentenceMap({ item }: { item: Sentence }) {
  return <div className="ls-map" aria-label="Sentence diagram">
    {item.opener && <span>{item.opener}<small>When</small></span>}
    <span className="ls-subject">{item.subject}<small>Complete subject</small></span>
    <span>{item.predicate}.<small>What happens</small></span>
  </div>;
}

function ReadAloud({ item }: { item: Sentence }) {
  const [error, setError] = useState(false);
  function speak() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return setError(true);
    const line = new SpeechSynthesisUtterance(words(item).join(" ") + ".");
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

function Example({ project, next }: { project: boolean; next: () => void }) {
  const [expanded, setExpanded] = useState(true);
  const [revealed, setRevealed] = useState(!project);
  const item = expanded ? foundation.example : foundation.contrast;
  return <article className="ls-paper ls-example">
    <div className="ls-art"><SleepingCat /></div>
    <div className="ls-copy">
      <div className="ls-row"><span className="eyebrow">Worked example</span><ReadAloud item={item} /></div>
      <h2>Who is sleeping?</h2>
      {revealed ? <SentenceMap item={item}/> : <p className="ls-sentence">{words(item).join(" ")}.</p>}
      <p>{!revealed ? "Read the sentence aloud. Which words belong together?" : expanded ?
        <>The <strong>complete subject</strong> is the whole group of words that names who or what the sentence is about. Here, <em>little</em> and <em>orange</em> tell us which cat. Keep them with <em>the</em> and <em>cat</em>.</> :
        <>The subject is shorter now. <em>The cat</em> still names who is sleeping. The action stays the same.</>}</p>
      <div className="ls-actions">
        {!revealed ? <button className="button button-primary" onClick={()=>setRevealed(true)}>Reveal diagram</button> :
        <button className="button button-primary" onClick={next}>Try it yourself →</button>}
        <button className="button button-quiet" onClick={()=>setExpanded(!expanded)}>{expanded ? "Remove details" : "Add details"}</button>
        {project && revealed && <button className="button button-quiet" onClick={()=>setRevealed(false)}>Hide diagram</button>}
      </div>
    </div>
  </article>;
}

function SpanPractice({ item, transfer, project, next }: { item: Sentence; transfer: boolean; project: boolean; next: () => void }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [first, setFirst] = useState<number[] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const tokens = words(item);
  const label = (indices: number[]) => indices.map(index => tokens[index]).join(" ") || "Not sure";
  function toggle(index: number) {
    setPicked(picked.includes(index) ? picked.filter(i=>i!==index) : [...picked,index].sort((a,b)=>a-b));
  }
  return <article className="ls-paper ls-practice">
    <div className="ls-row"><span className="eyebrow">{transfer ? "Fresh sentence" : "Guided practice"}</span><ReadAloud item={item}/></div>
    <h2>Which words form the complete subject?</h2>
    {!revealed && <p>{project ? "Give everyone time to choose on paper. Invite someone to explain where the subject ends." : "Select each word that belongs. Select it again to remove it."}</p>}
    {revealed ? <div aria-live="polite">
      <SentenceMap item={item}/>
      <p>The phrase <strong>“{item.subject}”</strong> names who does the action. {item.subject.match(/ (near|in|on|by) /) ? "The words after the noun narrow down which one or which group." : "Keep the describing words with the noun."} The action is <em>“{item.predicate}.”</em>{item.opener && " The opening words tell us when."}</p>
      {!first && !project && picked.length > 0 && <div className="ls-note">Your choice · {label(picked)}</div>}
      {first && !project && <div className="ls-note">First choice · {label(first)}<br/>Revised choice · {label(picked)}</div>}
    </div> : <>
      <div className="ls-words" role="group" aria-label="Select the complete subject">
        {tokens.map((word,i)=><button key={i} aria-pressed={picked.includes(i)} onClick={()=>toggle(i)}>{word}{i===tokens.length-1 ? "." : ""}</button>)}
      </div>
      {first && <div className="ls-note" role="status">
        {!project && <div>First choice · {label(first)}</div>}
        <strong>Look again. </strong>{subjectClue(item,first)} You can change your selection.
      </div>}
    </>}
    <div className="ls-actions">
      {revealed ? <>
        <button className="button button-primary" onClick={next}>{transfer ? "Generate another" : "Try a new sentence →"}</button>
        <button className="button button-quiet" onClick={()=>setRevealed(false)}>Revisit sentence</button>
      </> : <>
        {!first && <button className="button button-primary" disabled={!picked.length} onClick={()=>setFirst(picked)}>Get a clue</button>}
        {!first && <button className="button button-quiet" onClick={()=>{setPicked([]);setFirst([]);}}>{project ? "Guiding question" : "I’m not sure"}</button>}
        {(first || project || transfer) && <button className="button button-primary" onClick={()=>setRevealed(true)}>Reveal diagram</button>}
        <button className="button button-quiet" disabled={!picked.length} onClick={()=>setPicked([])}>Clear selection</button>
      </>}
    </div>
  </article>;
}

const stages = ["Example", "Guided practice", "Fresh sentence"];

function Visit({ project }: { project: boolean }) {
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  function move(to: number) {
    window.speechSynthesis?.cancel();
    setStep(to);
  }
  function fresh() {
    const current = examples[index].subject.toLowerCase();
    const candidates = examples.filter(item => item.subject.toLowerCase() !== current);
    setIndex(examples.indexOf(candidates[Math.floor(Math.random() * candidates.length)]));
    move(2);
  }
  return <>
    <nav aria-label="Lesson steps" className="ls-steps">{stages.map((title,i)=>
      <button key={title} aria-current={step===i?"step":undefined} onClick={()=>move(i)}><span>0{i+1}</span>{title}</button>)}</nav>
    <div hidden={step!==0}><Example project={project} next={()=>move(1)} /></div>
    <div hidden={step!==1}><SpanPractice item={foundation.guided} transfer={false} project={project} next={fresh}/></div>
    <div hidden={step!==2}><SpanPractice key={index} item={examples[index]} transfer project={project} next={fresh}/></div>
    <footer>{project ? "Shared display · Invite spoken or paper responses." : "Self-study · Choices stay on this page until you leave, reload or replace a sentence."} Listen uses your device voice.</footer>
  </>;
}

export function SubjectStation({ staff }: { staff: boolean }) {
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const [project,setProject]=useState(false);
  return <div className="ls-visit">
    <div className="ls-row"><p className="eyebrow">Learning Station &nbsp; / &nbsp; {foundation.station}</p>
      {staff && <button className="button button-quiet" onClick={()=>{window.speechSynthesis?.cancel();setProject(!project)}}>{project?"Exit class view":"Start class view"}</button>}
    </div>
    <h1>{foundation.unit}</h1>
    <p className="ls-goal">{foundation.title} in a sentence.</p>
    {staff && <small>Switching views clears the current choices.</small>}
    <Visit key={String(project)} project={project}/>
  </div>;
}
