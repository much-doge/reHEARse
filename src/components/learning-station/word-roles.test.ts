import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WordTile } from "./subject-labels";
import { expect, it } from "vitest";
import { buildSentence } from "@/domain/learning-station/private-content";
import { subjectLabels } from "@/domain/learning-station/subject-labels";
import { wordRoles } from "./subject-labels";

const artist = buildSentence("", "The artist in the blue shirt", "checks the time.", "", 1);
const words = "The artist in the blue shirt checks the time.".split(" ");

it("distinguishes the head noun from the nouns in the modifier and object", () => {
  expect(wordRoles(subjectLabels(artist), words)).toEqual([
    "Determiner", "Head noun", "Preposition", "Determiner", "Adjective", "Noun",
    "Verb", "Determiner", "Noun",
  ]);
});

it("omits roles for missing labels or mismatched words", () => {
  expect(wordRoles(null, words)).toEqual([]);
  expect(wordRoles(subjectLabels(artist), words.slice(1))).toEqual([]);
  expect(wordRoles(subjectLabels(artist), words.map(word => word === "blue" ? "red" : word))).toEqual([]);
});

it("labels the opening phrase and both words in the verb group", () => {
  const question = buildSentence("After lunch,", "the student", "is reading a book.", "", 1);
  expect(wordRoles(subjectLabels(question), question.sentence.split(" "))).toEqual([
    "Preposition", "Noun", "Determiner", "Head noun", "Auxiliary", "Verb", "Determiner", "Noun",
  ]);
});

it("keeps the visible word class below the button and omits it before success", () => {
  const button = createElement("button", null, "artist");
  const render = (role?: string) => renderToStaticMarkup(createElement(WordTile, { role, index: 1 }, button));
  expect(render()).toBe("<button>artist</button>");
  expect(render("Head noun")).toMatch(/artist<\/button><small[^>]*>Head noun<\/small>/);
});
