import { describe, expect, it } from "vitest";

import { askMikoProgressPhrase } from "./ask-miko-chat-timeline";

describe("Ask Miko chat progress phrases", () => {
  it("moves through warm, accurate Miko stages in both interface languages", () => {
    expect([0, 1, 2, 3].map((phase) => askMikoProgressPhrase("id", "miko", phase))).toEqual([
      "Miko lagi membolak-balik petunjuknya…",
      "Miko lagi merangkai petunjuknya…",
      "Miko sedang merapikan penjelasannya…",
      "Miko butuh sedikit waktu lagi untuk menemukan kata yang pas…",
    ]);
    expect(askMikoProgressPhrase("en", "miko", 0)).toBe("Miko is turning the clues over…");
  });

  it("uses teacher-action progress language and clamps later wait phases", () => {
    expect(askMikoProgressPhrase("en", "teacher", 1)).toBe("Your guidance is joining the conversation…");
    expect(askMikoProgressPhrase("en", "teacher", 99)).toBe("Your note is taking the scenic route…");
  });
});
