import {describe,it,expect} from "vitest";
import {priorities,planBatch,type Evidence} from "./adaptive";
import {authoredQuestions} from "./private-content";
import type {LearningAnswerEventView} from "./contracts";

const event = (correct: boolean|null, words:number[]=[],type:LearningAnswerEventView["type"]="answer"):LearningAnswerEventView =>
  ({type, correct,selectedTokenIds:words.map(i=>"word-"+i),createdAt:"2026-12-30"});
const example = (index:number,...events:LearningAnswerEventView[]):Evidence=>({question:authoredQuestions[index],events});

describe("adaptive practice",()=>{
  it("retains earlier omissions after successful revision and a different final answer",()=>{
    const run=[example(1,event(false,[1,2]),event(true,[],"revision")),example(2,event(false,[3,4])),example(5,event(true))];
    expect(priorities(run)[0]).toBe("modifier");
    expect(planBatch(run,1,17)[0].options.every(q=>/ near | with | by | in | on /.test(q.answerText))).toBe(true);
  });
  it("separates opening, embedded noun, verb and object evidence",()=>{
    expect(priorities([example(2,event(false,[1,2]))])).toEqual(["opening"]);
    expect(priorities([example(3,event(false,[5]))])).toEqual(["head"]);
    expect(priorities([example(4,event(false,[4,5]))])).toEqual(["object"]);
    expect(priorities([example(5,event(false,[1,2,3,4]))])).toEqual(["verb"]);
    expect(priorities([example(0,event(null,[],"uncertainty"))])).toEqual(["support"]);
  });
  it("produces repeatable batches with correct token offsets and no adjacent repeats",()=>{
    const history=[example(2,event(false,[1,2]))];
    for(let i=1;i<=20;i++){
      const plan=planBatch(history,i,123);
      expect(plan).toHaveLength(10);
      const used=new Set(history.slice(-10).map(h=>h.question.sentence));
      for(const {options} of plan){
        for(const q of options) {
          expect(q.tokens.filter(t=>q.answerTokenIds.includes(t.id)).map(t=>t.text).join(" ")).toBe(q.answerText);
          expect(used.has(q.sentence)).toBe(false);
        }
        history.push({question:options[0],events:[]});
        used.add(options[0].sentence);
      }
    }
  });
});

describe("verb groups in saved and generated sentences", () => {
  it("keeps both parts of is reading distinct from the object", () => {
    for (const ids of [[4], [5], [4,5], [1,2,3,4,5]]) {
      const history = [example(5,event(false,ids))];
      expect(priorities(history)).toEqual(["verb"]);
      expect(planBatch(history,1,0)[0].focus).toBe("verb");
    }
    expect(priorities([example(5,event(false,[7]))])).toEqual(["object"]);
  });

  it("preserves the distinction in subsequent generated batches", () => {
    for (const batch of [1,2]) {
      const plan = planBatch([example(5,event(false,[5]))],batch,82);
      for (const question of plan[0].options) {
        const start = question.answerTokenIds.length + 1;
        for (const ids of [[start], [start+1], [start,start+1]]) {
          expect(priorities([{question,events:[event(false,ids)]}])).toEqual(["verb"]);
        }
        expect(priorities([{question,events:[event(false,[question.tokens.length])]}])).toEqual(["object"]);
      }
    }
  });
});
