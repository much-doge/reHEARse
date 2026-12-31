import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { LearningRunView } from "@/domain/learning-station/contracts";
import { PracticeHistory, practiceName } from "./practice-path";

const createdAt = "2026-12-30T12:00:00Z";
const start = { batch: 0, total: 6, saved: 1, targetId: "second" };
const set = { batch: 1, total: 10, saved: 4, targetId: "fifth" };
const runs = [
  { id: "new", createdAt, sets: [start] },
  { id: "old", createdAt, sets: [{ ...start, saved: 6, targetId: "first" }, set] },
];

function fixture(runId: string) {
  return {
    runId, practices: { version: "practice-list.v2", runs },
    instances: [{ id: "first", batch: 0, closed: true }, { id: "second", batch: 0, closed: runId === "old" },
      ...(runId === "old" ? [{ id: "fifth", batch: 1, closed: false }] : [])],
  } as unknown as LearningRunView;
}

function render(runId: string, viewedId: string, busy = false) {
  return renderToStaticMarkup(createElement(PracticeHistory, {
    run: fixture(runId), viewedId, busy, onView: () => {}, onBegin: () => {},
  }));
}

it("puts a direct resume link outside collapsed history and lists every saved set", () => {
  const html = render("new", "second");
  expect(practiceName(fixture("new"))).toBe("Practice 2");
  expect(html.split("<dialog>")[0]).toContain("Resume Practice 1 · Set 1");
  expect(html).toContain("4 of 10 finished · Sentence 5");
  expect(html).toContain("?runId=old&amp;instanceId=fifth");
  expect(html).toContain("?runId=old&amp;instanceId=first");
  expect(html).not.toContain("Practice set 2");
});

it("uses buttons within the practice and keeps pending writes in place", () => {
  const html = render("old", "first");
  expect(html).toContain('class="history-resume" type="button"');
  expect(html).not.toContain("?runId=old");
  expect(html).toContain("?runId=new&amp;instanceId=second");
  expect(render("old","fifth")).not.toContain("history-resume");
  expect(render("new","second",true)).not.toContain("href=");
});
