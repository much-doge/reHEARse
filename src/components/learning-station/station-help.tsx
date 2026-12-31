"use client";

import { useState } from "react";
import { AskMikoChatTimeline, type AskMikoChatMessage } from "../ask-miko-chat-timeline";
import "./station-help.css";

const questions = {
  explore: ["What is a complete subject?", "How do we find the verb?"],
  guided: ["Which words describe the dog?", "Why do we start with the verb?"],
  practice: ["Can we get a clue?", "How do we know where the subject ends?"],
};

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
  const [turns, setTurns] = useState<AskMikoChatMessage[]>([]);
  async function ask(text:string) {
    if (busy || (!report && !text)) return;
    if (!report) {
      const last = turns.at(-1);
      if (last?.messageRole !== "learner" || last.messageText !== text) {
        setTurns([...turns, { messageId: String(turns.length), messageRole: "learner", messageText: text }]);
      }
      setMessage(text);
    }
    setBusy(true);setError("");setResult(null);
    try {
      const response=await fetch("/api/learning-station/ask-miko",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(report ? {kind:"report",runId:context?.runId} : {kind:"ask",stage,context,message:text,previousQuestion:turns.slice(0,-1).reverse().find(t=>t.messageRole==="learner")?.messageText})});
      if (!response.ok) {
        setError(response.status===403 ? "Ask your teacher to check your Learning Station access." : response.status===429 ? "Let’s pause for a minute, then try again." : "We couldn’t open this yet. Let’s try again.");
        return;
      }
      const data=await response.json();
      if (report) {
        setResult({lines:data.lines,source:data.source});
        return;
      }
      if (typeof data.text !== "string" || !data.text.trim()) {
        setError("We couldn’t load a hint. Please try again.");
        return;
      }
      const notice = data.source === "local" ? "\n\nFrom our lesson guide · No live AI response" : "";
      setTurns(previous => [...previous, {
        messageId: String(previous.length), messageRole: "ask_miko", messageText: data.text + notice,
      }]);
      setMessage("");
    } catch {setError("We couldn’t connect. Your practice is still here. Please try again.");}
    finally {setBusy(false);}
  }
  if (report) return <div>
    <button type="button" className="button button-quiet" disabled={busy} onClick={()=>void ask("")}>Review our progress</button>
    <div aria-live="polite">
      {busy && <p>One moment…</p>}{error && <p>{error}</p>}
      {result && <div className="ls-clue">
        <SavedReflection lines={result.lines} />
        {result.source==="local" && <small>Based on our saved practice · No live AI response</small>}
      </div>}
    </div>
  </div>;

  return <section className="station-miko" aria-label="Ask Miko">
    <h2>Ask Miko</h2>
    <p>Choose a question below or type your own. We can explain a word, try another example or work through this sentence.</p>
    <div className="station-help-examples">
      {questions[stage].map(text => <button type="button" key={text} disabled={busy}
        onClick={() => void ask(text)}>{text}</button>)}
    </div>
    {turns.length > 0 && <AskMikoChatTimeline messages={turns} locale="en"
      labels={{ learner: "You", ask_miko: "Miko", teacher: "Teacher", visitor: "You" }}
      pendingKind={busy ? "miko" : undefined} ariaLabel="Questions about this lesson" />}
    {error && <p role="alert">{error}</p>}
    <form onSubmit={event => { event.preventDefault(); void ask(message.trim()); }}>
      <label>Your question
        <textarea rows={2} maxLength={500} disabled={busy} value={message}
          onChange={event => { setMessage(event.target.value); setError(""); }}
          placeholder="Ask about this sentence…" />
      </label>
      <small>Keep personal details out of your question. We may use AI to choose a lesson hint.</small>
      <button type="submit" className="button button-primary" disabled={busy || !message.trim()}>
        {busy ? "Asking…" : error ? "Try again" : "Ask Miko"}
      </button>
    </form>
  </section>;
}
