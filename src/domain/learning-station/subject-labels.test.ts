import { expect, it } from "vitest";
import { checkpoint, guidedTargets, planBatch } from "./adaptive";
import { authoredQuestions, buildSentence } from "./private-content";
import { subjectLabels } from "./subject-labels";

it("maps the head separately from its attached phrase and the prepositional object", () => {
  const q = buildSentence("On Mondays,", "the coach by the window", "finds a key.", "", 1);
  expect(subjectLabels(q)).toMatchObject({head:"coach",preposition:"by",inside:"window",modifier:"by the window",verb:"finds",rest:"a key"});
  expect(subjectLabels({...q,answerTokenIds:["word-2"]})).toBeNull();
  for (const item of authoredQuestions) expect(subjectLabels(item)).not.toBeNull();
});
it("reserves unseen checkpoint examples and retains the approved grammar", () => {
  const seen = new Set<string>();
  for (let n=0;n<8;n++) {
    const items=checkpoint(seen,0);
    expect(items).toHaveLength(3);
    for(const item of items) {
      if (!item) throw Error("unexpected exhaustion");
      expect(seen.has(item.sentence)).toBe(false);
      expect(subjectLabels(item)).not.toBeNull();
      seen.add(item.sentence);
    }
  }
});
it("uses the guided objective to target support and varies the round", () => {
  const focus=guidedTargets([{step:0,picked:[3]},{step:2,picked:[2]}]);
  expect(focus).toEqual(["details"]);
  const batch=planBatch([],1,42,focus);
  expect(batch[0].focus).toBe("details");
  expect(batch.at(-1)?.focus).toBe("transfer");
  for (const row of batch) for(const q of row.options) expect(subjectLabels(q)).not.toBeNull();
});

import { subjectMilestone } from "./subject-milestones";

it("celebrates a later demonstration separately from a revision", () => {
  const first = {run:"one",firstTry:true,completed:"2026-01-01T12:00:00Z"};
  const later = {run:"two",firstTry:true,completed:"2026-01-02T12:00:00Z"};
  expect(subjectMilestone([])).toBeNull();
  expect(subjectMilestone([{...first,firstTry:false}])).toBe("revisit");
  expect(subjectMilestone([first,{...later,firstTry:false}])).toBe("independent");
  expect(subjectMilestone([first,later])).toBe("return");
});
