import { expect, it } from "vitest";
import { challenges, evaluatePrediction, predictions } from "./subject-predictions";
import { subjectPages } from "./subject-pages";

it("prompts before revealing a model answer", () => {
  const prompts = subjectPages.filter(page => page.predict);
  expect(prompts.map(page => page.predict)).toEqual(["reading", "head", "boundary", "leaves"]);
  for (const page of prompts) {
    expect(page.example[0]).toBe(predictions[page.predict!].sentence);
    expect(page.demo).toBeUndefined();
  }
});

it("checks every authored key, proper subset and extra word independently", () => {
  const answers = ["artist", "The artist in the blue shirt", "the new leaves on the tree",
    "My older sister", "assistants", "The captain of the players", "The young musicians",
    "The visiting authors", "The paintings in the hall", "the museum guides"];
  const items = [...Object.values(predictions), ...challenges];
  expect(items).toHaveLength(answers.length);
  items.forEach((item, index) => {
    const words = item.sentence.split(" ");
    expect(evaluatePrediction(item, words.map((_, i) => i)).marked).toHaveLength(1);
    expect(item.roles.split("|")).toHaveLength(words.length);
    expect(item.target.map(i => words[i]).join(" ")).toBe(answers[index]);
    expect(evaluatePrediction(item, [...item.target].reverse()).kind).toBe("correct");
    words.forEach((_, i) => {
      if (!item.target.includes(i)) {
        expect(evaluatePrediction(item, [...item.target, i])).toMatchObject({kind:"incorrect", marked:[i]});
      } else if (item.target.length > 1) {
        expect(evaluatePrediction(item, item.target.filter(n => n !== i)).kind).toBe("partial");
      }
    });
  });
});

it("explains the specific trap before retry", () => {
  expect(evaluatePrediction(predictions.reading, [0,1,2,3]).detail).toContain("helping verb");
  expect(evaluatePrediction(predictions.leaves, [0,1]).detail).toContain("when");
  expect(evaluatePrediction(challenges[3], [6,7]).detail).toContain("by");
  expect(evaluatePrediction(challenges[5], [1,2]).detail).toContain("time clause");
});
