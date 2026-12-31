import { expect, it } from "vitest";
import { challenges, evaluatePrediction, predictions } from "./subject-predictions";
import { subjectPages } from "./subject-pages";

it("prompts before revealing a model answer", () => {
  const prompts = subjectPages.filter(page => page.predict);
  expect(prompts.map(page => page.predict)).toEqual(["reading", "head", "boundary", "pronoun", "leaves"]);
  for (const page of prompts) {
    expect(page.example[0]).toBe(predictions[page.predict!].sentence);
    expect(page.demo).toBeUndefined();
  }
});

it("checks every authored key, proper subset and extra word independently", () => {
  const answers = ["painter", "The little cat on the books", "They", "the new leaves on the tree",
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

it("explains the chosen distractor instead of giving a clue that fits it", () => {
  const hint = (index: number, ...picked: number[]) => evaluatePrediction(challenges[index], picked).detail;
  expect(hint(0, 6)).toContain("receive help");
  expect(hint(0, 4)).toContain("plural noun before the verb");
  expect(hint(1, 3, 4)).toContain("singular verb");
  expect(hint(1, 6, 7)).toContain("being greeted");
  expect(hint(2, 4, 5)).toContain("receive the invitation");
  expect(hint(3, 0, 1)).toContain("receive the welcome");
  expect(hint(3, 0, 1)).not.toMatch(/authors/i);
  expect(hint(4, 3, 4)).toContain("things sold");
  expect(hint(5, 5, 6)).toContain("little word");
  expect(hint(5, 4, 6)).toContain("where");
  expect(hint(5, 8, 9)).toContain("gets opened");
  expect(evaluatePrediction(predictions.head, [5]).detail).toContain("clothing");
  expect(evaluatePrediction(predictions.head, [8]).detail).toContain("held");
  expect(evaluatePrediction(predictions.pronoun, [2]).detail).toContain("job");
  expect(evaluatePrediction(predictions.boundary, [6]).detail).toContain("state verb");
  expect(evaluatePrediction(predictions.leaves, [3,4,5,6,7]).detail).toContain("start");
  expect(evaluatePrediction(predictions.leaves, [2,3,4,5,7]).detail).toContain("inside");
});

it("keeps feedback stable for every nonempty subset in either order without printing the key", () => {
  for (const item of [...Object.values(predictions), ...challenges]) {
    const words = item.sentence.split(" ");
    const key = item.target.map(i => words[i]).join(" ").toLowerCase();
    const indices = words.map((_, i) => i);
    for (let bits = 1; bits < 2 ** words.length; bits++) {
      const picked = indices.filter(i => bits & (1 << i));
      const wrong = picked.filter(i => !item.target.includes(i));
      const result = evaluatePrediction(item, picked);
      expect(result.kind).toBe(wrong.length ? "incorrect" : picked.length === item.target.length ? "correct" : "partial");
      if (result.kind === "correct") continue;
      expect(result.detail).not.toBe(item.prompt);
      expect(result.detail.toLowerCase()).not.toContain(key);
      expect(evaluatePrediction(item, [...picked].reverse()).detail).toBe(result.detail);
      if (wrong.length) {
        expect(result.marked).toHaveLength(1);
        expect(wrong).toContain(result.marked[0]);
        expect(evaluatePrediction(item, [...picked].reverse()).marked).toEqual(result.marked);
      }
    }
  }
});

it("locates a single selected determiner while still guiding the learner toward the head", () => {
  for (const [item, outer, inner, cue] of [
    [predictions.leaves, 2, 6, "plural noun"],
    [predictions.boundary, 0, 4, "animal"],
    [challenges[1], 0, 3, "singular verb"],
    [challenges[4], 0, 3, "things sold"],
  ] as const) {
    const main = evaluatePrediction(item, [outer]);
    const embedded = evaluatePrediction(item, [inner]);
    expect(main.detail).toContain("starts the whole subject");
    expect(embedded.detail).toContain("inside the describing phrase");
    expect(main.detail).toContain(cue);
    expect(embedded.detail).toContain(cue);
    expect(evaluatePrediction(item, [inner, outer]).detail).toBe(evaluatePrediction(item, [outer, inner]).detail);
  }
  expect(evaluatePrediction(challenges[1], [6]).kind).toBe("incorrect");
});
