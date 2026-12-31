import { expect, it } from "vitest";
import { subjectPages } from "./subject-pages";

it("keeps the artist and sentence constant while the focus moves", () => {
  const steps = subjectPages.filter(page => page.topic === "At the studio");
  expect(steps.map(step => step.example[0].split("[")[1].split("]")[0])).toEqual([
    "checks", "artist", "blue", "artist", "in the blue shirt", "shirt", "The artist in the blue shirt",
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
  expect(page?.demo?.[1][0]).toContain("[the new leaves on the tree]");
  expect(subjectPages.at(-1)?.topic).toBe("Finish");
});

it("gives each topic step a unique name and a single clear focus", () => {
  expect(new Set(subjectPages.map(page => page.title)).size).toBe(subjectPages.length);
  for (const page of subjectPages) {
    if (!page.check) expect(page.example[0]).toMatch(/^[^[]*\[[^\]]+\][^[]*$/);
    if (page.demo) expect(page.demo[1][0]).toContain("[");
  }
});
