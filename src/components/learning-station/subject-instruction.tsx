import { useRef, useState } from "react";
import { SleepingCat } from "./cat";
import { GuidedDog } from "./guided-dog";
import { readStation } from "./station-sound";
import { useStationCues } from "./station-cue";

const pages = [
  ["Who is sleeping?", "The little orange cat", "sleeps.", "Complete subject",
    "The subject tells us who or what the sentence is about. Ask “Who sleeps?” The word “cat” names the animal. “The little orange cat” gives us the complete subject."],
  ["What’s missing?", "____", "sleeps on the books.", "Who sleeps?",
    "With a picture, we can guess. In writing, “Sleeps on the books” leaves us wondering who. Add “The cat” to make a complete statement."],
  ["Which word names the animal?", "The little orange cat", "sleeps.", "Complete subject",
    "A noun names someone or something. “Cat” is our main noun, or head noun. “The little orange” tells us which cat. Keep those details when the question asks for the complete subject."],
  ["What does the dog do?", "The dog", "barks.", "Subject",
    "Barks is the verb. It tells us what happens. A verb can also describe a state, as in “The dog is quiet.” Here the verb is “is”."],
  ["How do we find the whole group?", "The little orange cat", "sleeps on the books.", "Complete subject",
    "Find the verb “sleeps”. Ask “Who sleeps?” Start with “cat”, then bring back its details. “On the books” tells us where it sleeps."],
  ["Does the subject always come first?", "the little orange cat", "sleeps.", "Complete subject",
    "“After lunch” tells us when. Ask “Who sleeps?” The answer still starts with “the”. Leave the opening time phrase outside the subject."],
  ["Which animal is sleeping?", "The cat beside the dog", "sleeps.", "Complete subject",
    "Dog is closer to the verb, but the cat sleeps. “Beside the dog” tells us which cat, so it belongs inside the complete subject."],
] as const;

export function SubjectInstruction({ next }: { next: () => void }) {
  const [page, setPage] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const cues = useStationCues(root);
  const [title, subject, predicate, label, explanation] = pages[page];
  const opening = page === 5 ? "After lunch," : "";
  const last = page === pages.length - 1;
  return <div className="ls-paper ls-example subject-guide" ref={root}>
    <div className="ls-art">
      {page === 3 ? <GuidedDog compare={false} complete={false} /> : <SleepingCat />}
      {last && <div className="guide-neighbour"><GuidedDog compare={false} complete={false} /></div>}
    </div>
    <div className="ls-copy">
      <div className="ls-row">
        <span className="eyebrow">The subject · {page + 1} of {pages.length}</span>
        <button className="ls-listen" type="button" onClick={() => readStation([title, opening, page === 1 ? "Blank" : subject, predicate, explanation].join(" "))}>Listen</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h2>{title}</h2>
        <div className="guide-example">
          {opening && <span>{opening}<small>Time</small></span>}
          <span className="guide-subject">{page === 2 ? <>The little orange <u>cat</u></> : subject}<small>{label}</small></span>
          <span>{predicate}{page === 3 && <small>Verb</small>}</span>
        </div>
        <p>{explanation}</p>
      </div>
      <div className="ls-actions">
        <button type="button" className="button button-quiet" disabled={!page} onClick={() => setPage(page - 1)}>Back</button>
        <button type="button" className="button button-primary" data-station-cue="silent"
          onClick={() => { if (last) return next(); cues.next(); setPage(page + 1); }}>
          {last ? "Find the subject" : "Next example"} →</button>
      </div>
    </div>
  </div>;
}
