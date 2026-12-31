import type { LearningQuestionView, LearningRunView } from "@/domain/learning-station/contracts";

export function RoundReflection({items, currentId}:{items:LearningQuestionView[]; currentId?: string}) {
  const check = items[0].batch === -2;
  const independent = items.every(item=>item.events[0]?.correct);
  const revision = items.find(item=>item.events.some(e=>e.type==="revision" && e.correct));
  const revisit = items.find(item=>!item.answeredCorrectly) ?? items.find(item=>!item.events[0]?.correct);
  const badge = check && independent ? "The Whole Picture" : revision ? "Look Again" :
    independent ? "On My Own" : "One step further";
  return <section className="unit-reflection">
    <span className="eyebrow">✦ {check ? "Checkpoint" : "Round"} complete</span>
    <h3>{badge}</h3>
    <p>{check && independent ? "We found the whole subject in three new sentences on our first try. We kept the details and left the verbs out." :
      independent ? "We found the complete subjects on our first try here. Let’s try a fresh subject checkpoint." :
      revision ? "We changed a choice and found the whole subject. Let’s try that pattern again without help." :
      "We’ve finished these sentences. Let’s take another look before trying a fresh example."}</p>
    {revisit && <p><strong>Worth another look</strong> · {revisit.id === currentId ? "The sentence above" : revisit.sentence}<br/>{revisit.cue ?? revisit.clue ?? "Start with the main noun. Which words tell us which one?"}</p>}
    {check && independent && <p>Next challenge · Can we still find the subject when we come back another day?</p>}
  </section>;
}

export function SubjectFinish({run,start,busy}:{run:LearningRunView|null;start:()=>void;busy:boolean}) {
  const checks = run?.practices.runs.filter(entry=>entry.sets[0]?.batch===-2) ?? [];
  const open = checks.find(entry=>entry.sets[0].saved<entry.sets[0].total);
  return <section className="ls-paper ls-task">
    <span className="eyebrow">Finding the complete subject · Checkpoint</span>
    {run?.milestone && <p className="ls-clue">{run.milestone==="return" ?
      "✦ Back for More · We found all three subjects on our first try in checks at least a day apart." :
      run.milestone==="independent" ? "✦ The Whole Picture · We’ve found three new subjects on our first try. Let’s revisit them another day." :
      "We’ve completed a check. Let’s revisit a tricky sentence, then try a fresh one."}</p>}
    <h2>Can we find the whole group on our own?</h2>
    <p>Try three fresh sentences independently. Your first choice matters here. You can still ask for a clue or revise an answer. A clue or revision makes that attempt supported.</p>
    <p>After the third sentence, review your choices and revisit any tricky examples in Practice history.</p>
    <div className="ls-question-actions">
      {open ? <a className="button button-primary" href={"?runId="+open.id+"&instanceId="+open.sets[0].targetId}>Continue checkpoint →</a> :
        <button type="button" className="button button-primary" disabled={busy} onClick={start}>Try three new sentences →</button>}
      {checks.filter(e=>e.sets[0].saved===e.sets[0].total).slice(0,1).map(e=>
        <a className="button button-quiet" key={e.id} href={"?runId="+e.id+"&instanceId="+e.sets[0].targetId}>Review our last checkpoint</a>)}
    </div>
  </section>;
}
