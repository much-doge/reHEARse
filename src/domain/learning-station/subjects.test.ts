import { it, expect } from "vitest";
import { examples, words, subjectClue, foundation } from "./subjects";

it("keeps complete subject spans distinct from openers and actions across the generated bank", () => {
  expect(new Set(examples.map(item => words(item).join(" "))).size).toBe(126);
  for (const item of examples.concat(foundation.guided)) {
    const tokens = words(item);
    const start = item.opener ? 2 : 0;
    const span = item.subject.split(" ").map((_,i)=>start+i);
    expect(span.map(i=>tokens[i]).join(" ")).toBe(item.subject);
    expect(subjectClue(item,span)).toContain("explain");
    expect(subjectClue(item,span.slice(1))).toContain("around");
    expect(subjectClue(item,[tokens.length-1])).toContain("what happens");
    expect(subjectClue(item,[])).toContain("action first");
    if (start) expect(subjectClue(item,[0])).toContain("when");
  }
});
