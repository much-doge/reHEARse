"use client";

import { useState } from "react";
import { blocks, unit, type LessonBlock } from "@/domain/learning-station/subjects";
import { SleepingCat } from "./cat";
import { FocusedLesson, SubjectExample } from "./focused-lesson";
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
          {questions.map((item, index) => <button key={item.questionId} type="button" className="button button-quiet" aria-pressed={questionIndex === index} onClick={() => setQuestionIndex(index)}>Sentence {index + 1}</button>)}
        </div>
        <p className="eyebrow">Class discussion</p>
        <h3>{question.prompt}</h3>
        <p className="ls-projection-sentence">{question.sentence}</p>
        {revealed[question.questionId] && <div className="ls-reveal" role="status"><p><strong>Complete subject:</strong> {question.answerText}</p><p>{question.answerBasis}</p></div>}
        <button type="button" className="button button-primary" onClick={() => setRevealed((current) => ({ ...current, [question.questionId]: !current[question.questionId] }))}>{revealed[question.questionId] ? "Hide answer" : "Reveal to the class"}</button>
        <p className="ls-teacher-private">Invite spoken or paper responses. Nothing is recorded.</p>
      </div>;
      case "transfer": return <div className="ls-copy"><p>{block.summary} Invite a learner to make a new sentence aloud, or return to a fixed example. No learner answer is submitted from this screen.</p></div>;
      case "connections": return <div className="ls-copy"><p>{block.summary}</p><p>Keep subject heads, agreement and finite verbs for their own stations. This page stays with the complete subject.</p></div>;
    }
  }

  return <div className="ls-visit ls-teacher-view">
    <p className="eyebrow">Teacher projection / {unit.station}</p>
    <h1>{unit.title}</h1>
    <p className="ls-goal">{unit.target} in a sentence.</p>

    <FocusedLesson active={false} example={next => <SubjectExample project next={next} />}
      practice={renderBlock(blocks.find(block => block.kind === "practice")!)}
      fresh={<><h2>Make a new sentence</h2><p>Choose something in the room. Add two details to its name, then say what it does.</p><p>Ask a partner to name the complete subject.</p></>}>
      {open => <StationCanvas renderBlock={block => block.kind === "practice" ? <button className="button button-primary" onClick={open}>Open guided practice</button> : renderBlock(block)} />}
    </FocusedLesson>
  </div>;
}
