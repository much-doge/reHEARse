import { expect, it } from "vitest";
import { subjectPages } from "./subject-pages";

it("keeps the studio model constant and separates it from transfer", () => {
  const steps = subjectPages.filter(page => page.topic === "At the studio" && !page.predict);
  expect(steps.map(step => step.example[0].split("[")[1]?.split("]")[0])).toEqual([
    "checks", "artist", "blue", "in the blue shirt", "The artist in the blue shirt",
  ]);
  for (const step of steps) {
    expect(step.scene).toBe("studio");
    expect(step.example[0].replaceAll("[", "").replaceAll("]", "")).toBe("The artist in the blue shirt checks the time.");
  }
});

it("leaves the independent sentence unmarked until comparison and offers a finish", () => {
  const page = subjectPages.find(item => item.check);
  expect(page?.example[0]).not.toContain("[");
  expect(page?.example[1]).toBe("");
  expect(page?.predict).toBe("leaves");
  expect(subjectPages.at(-1)?.topic).toBe("Finish");
});

it("gives each topic step a unique name and a single clear focus", () => {
  expect(new Set(subjectPages.map(page => page.title)).size).toBe(subjectPages.length);
  for (const page of subjectPages) {
    if (!page.predict) expect(page.example[0]).toMatch(/^[^[]*\[[^\]]+\][^[]*$/);
    if (page.demo) expect(page.demo[1][0]).toContain("[");
  }
});

it("pairs each prediction with the appropriate scene and a fresh, unmarked sentence", () => {
  const steps = subjectPages.filter(page => page.predict);
  expect(steps.map(page => [page.predict, page.scene, page.focus])).toEqual([
    ["reading", "comic", undefined], ["head", "studio", "amber"], ["boundary", "cat", undefined],
    ["pronoun", "studio", undefined], ["leaves", "study", undefined],
  ]);
  for (const step of steps) {
    const previous = JSON.stringify(subjectPages.slice(0, subjectPages.indexOf(step))).replaceAll(/[\[\]]/g, "");
    expect(previous).not.toContain(step.example[0]);
    expect(step.example[0]).not.toContain("[");
    expect(step.example[1]).toBe("");
  }
});
