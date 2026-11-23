import { describe, expect, it } from "vitest";

import { askMikoProgressPhrase } from "./ask-miko-chat-timeline";

describe("Ask Miko chat progress phrases", () => {
  it("moves through playful Miko stages in both interface languages", () => {
    expect([0, 1, 2, 3].map((phase) => askMikoProgressPhrase("id", "miko", phase))).toEqual([
      "Miko lagi memanaskan neuron tata bahasa…",
      "Miko membiarkan petunjuknya berdebat dulu…",
      "Miko lagi masak—tidak ada kunci jawaban yang disakiti…",
      "Miko sedang menambahkan sejumput kejelasan…",
    ]);
    expect(askMikoProgressPhrase("en", "miko", 0)).toBe("Miko is warming up the grammar neurons…");
  });

  it("makes at least fifteen bilingual Miko lines reachable across successive turns", () => {
    const english = new Set<string>();
    const indonesian = new Set<string>();
    for (let turnIndex = 0; turnIndex < 5; turnIndex += 1) {
      for (let phase = 0; phase < 4; phase += 1) {
        english.add(askMikoProgressPhrase("en", "miko", phase, turnIndex));
        indonesian.add(askMikoProgressPhrase("id", "miko", phase, turnIndex));
      }
    }
    expect(english.size).toBeGreaterThanOrEqual(15);
    expect(indonesian.size).toBeGreaterThanOrEqual(15);
    expect(askMikoProgressPhrase("en", "miko", 0, 0)).not.toBe(askMikoProgressPhrase("en", "miko", 0, 1));
  });

  it("uses teacher-action progress language and cycles later wait phases", () => {
    expect(askMikoProgressPhrase("en", "teacher", 1)).toBe("Your guidance is joining the conversation…");
    expect(askMikoProgressPhrase("en", "teacher", 99)).toBe("Your note is taking the scenic route…");
    expect(askMikoProgressPhrase("en", "teacher", 0, 99)).toBe("Your note is finding its place…");
  });
});
