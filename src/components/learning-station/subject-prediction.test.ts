import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PredictionBox } from "./subject-prediction";
import { predictions, type Prediction } from "./subject-predictions";

function render(item: Prediction, history: number[][], checked = false) {
  return renderToStaticMarkup(createElement(PredictionBox, {
    item,
    state: { history, picked: checked ? history.at(-1)! : [], checked },
    change: () => {},
  }));
}

it("keeps identical words distinct in the controls and the original sentence", () => {
  const html = render(predictions.leaves, [[2], [6]]);
  for (const position of [3, 7]) {
    expect(html).toContain('aria-label="the, word ' + position + '"');
    expect(html).toContain('Selected word ' + position + ', ');
  }
  expect(html).toContain('spring,</span><span> <mark>');
  expect(html).toContain('on</span><span> <mark>');
  const mixed = render(predictions.boundary, []);
  expect(mixed).toContain('aria-label="The, word 1"');
  expect(mixed).toContain('aria-label="the, word 5"');
});

it("identifies only the word the hint discusses even when every word was selected", () => {
  const html = render(predictions.reading, [[0, 1, 2, 3, 4, 5, 6]], true);
  expect(html.match(/class="choice-flag"/g)).toHaveLength(1);
  expect(html).toContain('Selected word 4, check this word, </span>is');
  expect(html).not.toContain('class="word-role');
});

it("renders a new attempt without an open answer, prior marks or active role labels", () => {
  const html = render(predictions.pronoun, [[0]]);
  expect(html).toContain('<details class="choice-review">');
  expect(html).not.toContain('data-mark=');
  expect(html).not.toContain('class="word-role');
  expect(html).toContain('Check choice');
});
