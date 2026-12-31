import { expect, it } from "vitest";
import { cueSession } from "./station-cue";

it("uses one fresh result, then recovery on the same item only", () => {
  const session = cueSession();
  const first = session.begin("one", false);
  first("partial", false);
  first("incorrect", false);
  expect(session.take()).toBe("partial");
  expect(session.take()).toBeUndefined();
  session.begin("one", false)("incorrect", false);
  expect(session.take()).toBe("incorrect");
  session.begin("two", false)("correct", false);
  expect(session.take()).toBe("correct");
  session.begin("one", false)("correct", false);
  expect(session.take()).toBe("recovered");
  session.begin("one", false)("correct", false);
  expect(session.take()).toBe("correct");
});

it("drops late replies, transport replay and a result interrupted before paint", () => {
  const session = cueSession();
  const late = session.begin("dog", false);
  session.cancel();
  expect(late("correct", true)).toBe(false);
  session.begin("dog", true)("incorrect", false);
  expect(session.take()).toBeUndefined();
  session.begin("dog", false)("partial", false);
  session.cancel();
  expect(session.take()).toBeUndefined();
  session.begin("dog", false)("correct", false);
  expect(session.take()).toBe("correct");
});

it("reserves completion for a correct final answer and never stacks outcomes", () => {
  const session = cueSession();
  for (const result of ["incorrect", "partial", "correct"] as const) {
    session.begin("last", false)(result, true);
    expect(session.take()).toBe(result === "correct" ? "complete" : result);
    expect(session.take()).toBeUndefined();
  }
  session.next();
  expect(session.take()).toBe("next");
  expect(session.take()).toBeUndefined();
});

it("allows forward navigation after a fresh neutral closure without a reward", () => {
  const session = cueSession();
  expect(session.begin("last", false)(null, true)).toBe(true);
  expect(session.take()).toBeUndefined();
  expect(session.begin("last", true)(null, true)).toBe(false);
});
