import { describe, expect, it } from "vitest";

import { askMikoProgressPhase, askMikoProgressPhrase } from "./ask-miko-chat-timeline";

describe("Ask Miko chat progress phrases", () => {
  it("restores the elapsed phase after reattachment without replaying earlier notices", () => {
    expect([0, 9999, 10000, 30000, 60000, 90000, 101000].map(askMikoProgressPhase)).toEqual([0,0,1,2,3,4,4]);
  });
  it("does not promise background work until acknowledged", () => {
    for (let turn = 0; turn < 5; turn++) {
      expect(askMikoProgressPhrase("id", "miko", 3, turn)).toContain("kirim ulang");
      expect(askMikoProgressPhrase("id", "miko", 4, turn)).not.toContain("tersimpan");
      expect(askMikoProgressPhrase("id", "miko", 4, turn, true)).toContain("tersimpan");
      expect(askMikoProgressPhrase("en", "miko", 4, turn, true)).toContain("saved");
    }
  });
  it("moves through playful Miko stages in both interface languages", () => {
    expect([0, 1, 2, 3].map((phase) => askMikoProgressPhrase("id", "miko", phase))).toEqual([
      "Miko baca dulu, ya. Kali ini nggak pakai skimming…",
      "Sebentar, ya. Miko usahakan anak kalimatnya nggak sampai punya cucu…",
      "Sudah 30 detik. Jawabannya belum muncul. Ini latihan sabar, bukan bagian baru TOEFL.",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
    ]);
    expect(askMikoProgressPhrase("en", "miko", 0)).toBe("Miko is reading your question. No skimming this time…");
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
