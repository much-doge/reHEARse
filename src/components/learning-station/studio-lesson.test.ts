import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { StudioLesson } from "./studio-lesson";
import { SavedReflection, StationHelp } from "./station-help";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

function lesson(project: boolean) {
  return renderToStaticMarkup(createElement(StudioLesson, {
    project, practice: null, help: null,
    progress: { started: false, done: 0, total: 0 },
  }));
}

it("explains the example locally without sending learners to an unrelated deck", () => {
  const html = lesson(false);
  expect(html).toContain("Who is sleeping?");
  expect(html).toContain("The subject tells us");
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

it("offers the checkpoint only when supplied and keeps author tools off the learner page", () => {
  const render = (project: boolean) => renderToStaticMarkup(createElement(StudioLesson, {
    project, practice: "Practice", help: null, finish: "Evidence",
    progress: { started: true, done: 2, total: 6 },
  }, "Layout controls"));
  expect(render(false)).toContain("Open subject checkpoint");
  expect(render(false)).not.toContain("Layout controls");
  expect(render(false)).not.toContain("Evidence");
  expect(render(true)).not.toContain("Subject checkpoint");
  expect(lesson(false)).not.toContain("Subject checkpoint");
});

it("uses the shared saved conversation composer without opening a drawer", () => {
  const html = renderToStaticMarkup(createElement(StationHelp, { stage: "guided" }));
  expect(html).toContain("Ask about this lesson or sentence");
  expect(html).toContain("Shift+Enter to send");
  expect(html).toContain("<textarea");
  expect(html).not.toContain("<details");
});

it("names both modes on resume and keeps the checkpoint question mounted", () => {
  const html = renderToStaticMarkup(createElement(StudioLesson, {
    practice: "Pinned sentence", help: null, checking: true, finish: "Start",
    progress: { started: true, done: 1, total: 3 },
  }));
  expect(html).toContain("Lesson materials");
  expect(html).toContain("adaptive rounds");
  expect(html).toContain("Independent · 3 new sentences");
  expect(html).toContain("Clues and revisions are available");
  expect(html.split("Pinned sentence")).toHaveLength(2);
});
