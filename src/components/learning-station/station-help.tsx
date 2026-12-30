"use client";

import { useState } from "react";

// The v1 report stores the example, observation and next cue in that order.
export function SavedReflection({ lines }: { lines: readonly string[] }) {
  return (
    <dl className="studio-reflection">
      <dt>What we did in a saved example</dt>
      <dd>{lines[0]}</dd>
      <dd>{lines[1]}</dd>
      <dt>What we’ll practise next</dt>
      <dd>{lines[2]}</dd>
    </dl>
  );
}

export function StationHelp({stage,context,report=false}:{stage:"explore"|"guided"|"practice";context?:{runId:string;instanceId:string};report?:boolean}) {
  const [message,setMessage]=useState("");
  const [result,setResult]=useState<{lines:string[];source:string}|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function ask(text:string) {
    if (busy) return;
    setBusy(true);setError("");setResult(null);
    try {
      const response=await fetch("/api/learning-station/ask-miko",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(report ? {kind:"report",runId:context?.runId} : {kind:"ask",stage,context,message:text})});
      if (!response.ok) {
        setError(response.status===403 ? "Ask your teacher to check your Learning Station access." : response.status===429 ? "Let’s pause for a minute, then try again." : "We couldn’t open this yet. Let’s try again.");
        return;
      }
      const data=await response.json();
      setResult({lines:report?data.lines:[data.text],source:data.source});
    } catch {setError("We couldn’t connect. Your practice is still here. Please try again.");}
    finally {setBusy(false);}
  }
  const output=<div aria-live="polite">
    {busy && <p>One moment…</p>}{error && <p>{error}</p>}
    {result && <div className="ls-clue">{report ? (
        <SavedReflection lines={result.lines} />
      ) : <p>{result.lines[0]}</p>}
      {result.source==="local" && <small>{report?"Based on our saved practice":"From our lesson guide"} · No live AI response</small>}</div>}
  </div>;
  if (report) return <div><button className="button button-quiet" disabled={busy} onClick={()=>void ask("")}>Review our progress</button>{output}</div>;
  return <details className="station-miko">
    <summary>Still wondering about something? <strong>Ask Miko</strong></summary>
    <p>Let’s work through it together, one sentence at a time.</p>
    <div className="ls-row">{["Can we try a simpler example?","How do we find the verb?"].map(text=>
      <button className="button button-quiet" key={text} disabled={busy} onClick={()=>{setMessage(text);void ask(text);}}>{text}</button>)}</div>
    <form onSubmit={e=>{e.preventDefault();void ask(message.trim());}}>
      <label>What feels confusing?
        <textarea rows={2} maxLength={500} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Ask about this lesson…" />
      </label>
      <small>Keep personal details out of your question. We may use AI to choose a lesson hint.</small>
      <button className="button button-primary" disabled={busy||!message.trim()}>Ask Miko</button>
    </form>{output}
  </details>;
}
