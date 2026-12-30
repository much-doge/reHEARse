import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { StudioLesson } from "./studio-lesson";
import { SavedReflection } from "./station-help";

function lesson(project: boolean) {
  return renderToStaticMarkup(createElement(StudioLesson, {
    project, practice: null, help: null,
    progress: { started: false, done: 0, total: 0 },
  }));
}

it("explains the example locally without sending learners to an unrelated deck", () => {
  const html = lesson(false);
  expect(html).toContain("<strong>verb</strong> “sleeps”");
  expect(html).toContain("<strong>noun</strong> “cat”");
  expect(html).not.toContain("/vocabulary");
});

it("keeps the learner reference and explanations off the covered projection", () => {
  const html = lesson(true);
  expect(html).toContain("Reveal clues");
  expect(html).not.toContain("Subject, verb and noun");
  expect(html).not.toContain("names the animal that sleeps");
});

it("separates saved evidence from the next cue without modifying the report", () => {
  const lines = Object.freeze(["The dog runs.", "We revised our choice.", "Let’s find the verb."]);
  const html = renderToStaticMarkup(createElement(SavedReflection, { lines }));
  expect(html).toContain("<dt>What we did in a saved example</dt><dd>The dog runs.</dd><dd>We revised our choice.</dd>");
  expect(html).toContain("<dt>What we’ll practise next</dt><dd>Let’s find the verb.</dd>");
});
