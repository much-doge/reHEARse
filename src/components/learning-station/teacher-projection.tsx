"use client";

import { useState } from "react";
import { blocks, type LessonBlock } from "@/domain/learning-station/subjects";
import { Feedback, StationIcon } from "./feedback";
import { readStation } from "./station-sound";
import { SleepingCat } from "./cat";
import { StudioLesson } from "./studio-lesson";
import { StationCanvas } from "./station-canvas";

type TeacherQuestion = { questionId: string; prompt: string; sentence: string; answerText: string; answerBasis: string };

export function TeacherProjection({ questions }: { questions: TeacherQuestion[] }) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const question = questions[questionIndex];

  function renderBlock(block: LessonBlock) {
    switch (block.kind) {
      case "purpose": return <p className="ls-copy">{block.summary} Invite learners to point, speak or mark words privately before anyone explains.</p>;
      case "illustration": return <div className="ls-illustration"><SleepingCat /><p>{block.summary}</p></div>;
      case "example": return <div className="ls-example-block"><p>“The little orange cat sleeps.”</p><p>Invite the class to notice which words belong together. Keep the explanation covered until someone has offered a reason.</p></div>;
      case "materials": return <ul className="ls-materials"><li>Projected sentence or shared page.</li><li>Optional paper for private marking.</li><li>Time to think before discussion.</li></ul>;
      case "practice": return <div className="ls-teacher-question">
        <div className="ls-question-shelf" aria-label="Authored questions for the teacher">
          {questions.map((item, index) => <button key={item.questionId} type="button" className="button button-quiet" aria-pressed={questionIndex === index} onClick={() => { setRevealed({}); setQuestionIndex(index); }}>Sentence {index + 1}</button>)}
        </div>
        <p className="eyebrow">Class discussion</p>
        <h3>{question.prompt}</h3>
        <p className="ls-projection-sentence">{question.sentence}</p>
        {revealed[question.questionId] && <Feedback kind="revealed" detail={question.answerText + ". " + question.answerBasis} />}
        <button type="button" className="button button-primary" onClick={() => setRevealed((current) => ({ ...current, [question.questionId]: !current[question.questionId] }))}>{revealed[question.questionId] ? "Hide answer" : "Reveal to the class"}</button>
        <button type="button" className="station-read" onClick={()=>readStation([question.prompt,question.sentence,revealed[question.questionId] ? question.answerBasis : ""].join(" "))}><StationIcon kind="listen"/> Listen</button>
        <p className="ls-teacher-private">Invite spoken or paper responses. Nothing is recorded.</p>
      </div>;
      case "transfer": return <div className="ls-copy"><p>{block.summary} Invite a learner to make a new sentence aloud, or return to a fixed example. No learner answer is submitted from this screen.</p></div>;
      case "connections": return <div className="ls-copy"><p>{block.summary}</p><p>Keep subject heads, agreement and finite verbs for their own stations. This page stays with the complete subject.</p></div>;
    }
  }

  return <div className="ls-visit ls-teacher-view">
    <StudioLesson project onMove={() => setRevealed({})} progress={{started:false,done:0,total:0}} help={null}
      practice={renderBlock(blocks.find(block=>block.kind==="practice")!)}>
      <StationCanvas renderBlock={block=>block.kind==="practice"?<p>Choose Sentence practice above to present a sentence.</p>:renderBlock(block)}/>
    </StudioLesson>
  </div>;
}
