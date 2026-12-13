import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { diagnosticPackage, diagnosticPackageCodes, diagnosticPackagePath, supportedDiagnosticPackage } from "./diagnostic-package";
import { convertedSectionRangeFromTable, convertedTotalRange, resolvedSectionScore, type ScoreConversionTable } from "./diagnostic-scoring";

describe("diagnostic package catalogue", () => {
  it("exposes the Volume 1 Practice Test A descriptor", () => {
    const descriptor = diagnosticPackage("ets-volume1-practice-test-a");
    expect(descriptor?.supportedSections).toEqual(["listening", "structure", "reading"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 40, reading: 50 });
    expect(descriptor?.privateSourceFiles).toEqual([
      "source/ets-toefl-itp-level1-volume1.pdf",
      "source/ets-toefl-itp-level1-volume1-layout.txt",
    ]);
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/ets-volume1-practice-test-a-v1");
  });

  it("exposes the published Practice Test A descriptor", () => {
    const descriptor = diagnosticPackage("ets-volume3-practice-test-a");
    expect(descriptor?.supportedSections).toEqual(["listening", "structure", "reading"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 40, reading: 50 });
    expect(descriptor?.privateSourceFiles).toEqual([
      "source/ets-toefl-itp-volume-3.pdf",
      "source/ets-toefl-itp-volume-3-layout.txt",
    ]);
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/ets-volume3-practice-test-a-v1");
  });

  it("exposes the Practice Test B full diagnostic descriptor", () => {
    const descriptor = diagnosticPackage("ets-volume3-practice-test-b");
    expect(descriptor?.supportedSections).toEqual(["listening", "structure", "reading"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 40, reading: 50 });
    expect(descriptor?.candidatePath).toBe("/test-center/diagnostic/ets-volume3-practice-test-b");
    expect(descriptor?.files.listeningAudio).toBe("source/practice-test-b-listening.m4a");
    expect(descriptor?.listeningAudioObject?.sha256).toBe("232924d9f6e6f2e3bb2f105f8fb75571eee1ff1704c1e3e8e0296608552266a8");
    expect(descriptor?.scoreConversionFallback?.packageCode).toBe("ets-volume1-practice-test-a");
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/ets-volume3-practice-test-b-v1");
  });

  it("exposes the May 2005 Listening-only package without other sections", () => {
    const descriptor = diagnosticPackage("ets-toefl-pbt-2005-05-listening");
    expect(descriptor?.supportedSections).toEqual(["listening"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 0, reading: 0 });
    expect(descriptor?.files.listeningAudio).toBe("source/listening.mp3");
    expect(descriptor?.resultVersions.sectionAssignment).toContain("section-assignment.v1");
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/ets-toefl-pbt-2005-05-listening-v1");
  });

  it("starts each grouped conversation or talk at its mapped context cue", async () => {
    const directory = diagnosticPackagePath("ets-toefl-pbt-2005-05-listening");
    const map = JSON.parse(await readFile(join(directory!, "metadata/listening-question-map-v1.json"), "utf8")) as {
      questions: Array<{ question: number; groupId: string; groupType: string; questionAudioStartMs: number; contextStartMs: number }>;
    };
    const groups = new Map<string, typeof map.questions>();
    for (const item of map.questions.filter(({ groupType }) => groupType !== "question"))
      groups.set(item.groupId, [...(groups.get(item.groupId) ?? []), item]);

    expect(groups.size).toBe(5);
    for (const items of groups.values()) {
      expect(items[0].questionAudioStartMs).toBe(items[0].contextStartMs);
    }
  });

  it.each(["", "unknown-form", "ets-volume3-practice-test-b-listening"])("denies an unregistered package: %s", (code) => {
    expect(supportedDiagnosticPackage(code)).toBeNull();
  });

  it("keeps the catalogue enumerable for future package registration", () => {
    expect(diagnosticPackageCodes()).toEqual([
      "toefl-exercise-package-2-v3",
      "toefl-exercise-package-2-reviewed",
      "toefl-exercise-package-2",
      "toefl-exercise-package-1",
      "ets-volume1-practice-test-a",
      "ets-volume3-practice-test-a",
      "ets-volume3-practice-test-b",
      "ets-toefl-pbt-2005-05-listening",
    ]);
  });

  it("exposes the immutable reviewed TOEFL Exercise Package 2 edition", () => {
    const descriptor = diagnosticPackage("toefl-exercise-package-2-reviewed");
    expect(descriptor?.supportedSections).toEqual(["listening", "structure", "reading"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 40, reading: 50 });
    expect(descriptor?.candidatePath).toBe("/test-center/diagnostic/toefl-exercise-package-2-reviewed");
    expect(descriptor?.resultVersions.full).toContain("result.v2");
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/toefl-exercise-package-2-reviewed-v2");
  });

  it("keeps the reviewed Part A key distribution bounded and recovered sets pinned", async () => {
    const descriptor = diagnosticPackage("toefl-exercise-package-2-reviewed")!;
    const directory = diagnosticPackagePath(descriptor.code)!;
    const key = JSON.parse(await readFile(join(directory, descriptor.files.answerKey), "utf8")) as {
      sections: { listening: string[] };
    };
    const questions = JSON.parse(await readFile(join(directory, descriptor.files.questions), "utf8")) as {
      listening: Array<{ number: number; options: Record<string, string> }>;
    };
    const counts = new Map<string, number>();
    for (const answer of key.sections.listening.slice(0, 30)) counts.set(answer, (counts.get(answer) ?? 0) + 1);

    expect(Object.fromEntries(counts)).toEqual({ A: 8, B: 8, C: 7, D: 7 });
    expect(key.sections.listening[3]).toBe("A");
    expect(key.sections.listening[5]).toBe("D");
    expect(key.sections.listening[25]).toBe("D");
    expect(key.sections.listening[28]).toBe("A");
    expect(key.sections.listening[29]).toBe("C");
    expect(questions.listening[5].options.D).toBe("Pay for the woman's lunch.");
    expect(questions.listening[29].options.C).toBe("He has not finished preparing for his presentation.");
  });

  it("registers the corrected package 2 v3 under the public title", async () => {
    const descriptor = diagnosticPackage("toefl-exercise-package-2-v3");
    expect(descriptor?.candidatePath).toBe("/test-center/diagnostic/toefl-exercise-package-2-v3");
    const directory = diagnosticPackagePath(descriptor!.code)!;
    const manifest = JSON.parse(await readFile(join(directory, descriptor!.files.manifest), "utf8")) as { version: number; form: string };
    expect(manifest.version).toBe(3);
    expect(manifest.form).toBe("TOEFL Exercise Package 2");
    const questions = JSON.parse(await readFile(join(directory, descriptor!.files.questions), "utf8")) as {
      listening: Array<{ number: number; options: Record<string, string> }>;
    };
    const q27 = questions.listening[26];
    expect(q27.options.B).toBe("He will investigate why the reserve articles are unavailable.");
    expect(q27.options.D).toBe("He will postpone the papers until the articles are returned.");
  });

  it("exposes TOEFL Exercise Package 2 as a complete 50/40/50 package", () => {
    const descriptor = diagnosticPackage("toefl-exercise-package-2");
    expect(descriptor?.supportedSections).toEqual(["listening", "structure", "reading"]);
    expect(descriptor?.questionCounts).toEqual({ listening: 50, structure: 40, reading: 50 });
    expect(descriptor?.candidatePath).toBe("/test-center/diagnostic/toefl-exercise-package-2");
    expect(descriptor?.privateSourceFiles).toEqual([]);
    expect(diagnosticPackagePath(descriptor!.code)).toContain("apps/protefl-center/content/toefl-exercise-package-2-v1");
  });

  it.each(diagnosticPackageCodes())("covers every supported raw score with source data or an approved fallback: %s", async (code) => {
    const descriptor = diagnosticPackage(code)!;
    const scoreTable = JSON.parse(await readFile(join(diagnosticPackagePath(code)!, descriptor.files.scoreConversion), "utf8")) as ScoreConversionTable;
    const fallbackDescriptor = descriptor.scoreConversionFallback ? diagnosticPackage(descriptor.scoreConversionFallback.packageCode)! : null;
    const fallbackTable = fallbackDescriptor ? JSON.parse(await readFile(join(diagnosticPackagePath(fallbackDescriptor.code)!, fallbackDescriptor.files.scoreConversion), "utf8")) as ScoreConversionTable : null;
    for (const section of descriptor.supportedSections) {
      for (let raw = 0; raw <= descriptor.questionCounts[section]; raw += 1) {
        expect(resolvedSectionScore(scoreTable, fallbackTable && descriptor.scoreConversionFallback ? {
          table: fallbackTable, label: descriptor.scoreConversionFallback.label,
        } : null, section, raw), `${code} ${section} raw ${raw}`).not.toBeNull();
      }
    }
  });

  it("converts Volume 1's source-faithful section maps at both score boundaries", async () => {
    const descriptor = diagnosticPackage("ets-volume1-practice-test-a")!;
    const scoreTable = JSON.parse(await readFile(join(diagnosticPackagePath(descriptor.code)!, descriptor.files.scoreConversion), "utf8")) as ScoreConversionTable;
    expect(convertedSectionRangeFromTable(scoreTable, "listening", 0)).toEqual([24, 26]);
    expect(convertedSectionRangeFromTable(scoreTable, "listening", 50)).toEqual([64, 68]);
    expect(convertedSectionRangeFromTable(scoreTable, "structure", 0)).toEqual([20, 22]);
    expect(convertedSectionRangeFromTable(scoreTable, "structure", 40)).toEqual([63, 68]);
    expect(convertedSectionRangeFromTable(scoreTable, "reading", 0)).toEqual([20, 22]);
    expect(convertedSectionRangeFromTable(scoreTable, "reading", 50)).toEqual([65, 67]);
  });

  it("estimates the Exercise Package 1 result shown in the reported missing-score journey", async () => {
    const descriptor = diagnosticPackage("toefl-exercise-package-1")!;
    const fallbackDescriptor = diagnosticPackage(descriptor.scoreConversionFallback!.packageCode)!;
    const sourceTable = JSON.parse(await readFile(join(diagnosticPackagePath(descriptor.code)!, descriptor.files.scoreConversion), "utf8")) as ScoreConversionTable;
    const fallbackTable = JSON.parse(await readFile(join(diagnosticPackagePath(fallbackDescriptor.code)!, fallbackDescriptor.files.scoreConversion), "utf8")) as ScoreConversionTable;
    const fallback = { table: fallbackTable, label: descriptor.scoreConversionFallback!.label };
    const scores = [
      resolvedSectionScore(sourceTable, fallback, "listening", 24),
      resolvedSectionScore(sourceTable, fallback, "structure", 19),
      resolvedSectionScore(sourceTable, fallback, "reading", 23),
    ];
    expect(scores).toEqual([
      { range: [46, 47], conversion: { basis: "estimated", source: fallback.label } },
      { range: [45, 47], conversion: { basis: "estimated", source: fallback.label } },
      { range: [44, 46], conversion: { basis: "estimated", source: fallback.label } },
    ]);
    expect(convertedTotalRange(scores.map((score) => score?.range ?? null))).toEqual([450, 467]);
  });

  it.each(diagnosticPackageCodes())("covers every Listening question and complete grouped context with a teacher transcript: %s", async (code) => {
    const descriptor = diagnosticPackage(code)!;
    const directory = diagnosticPackagePath(code)!;
    const transcript = JSON.parse(await readFile(join(directory, descriptor.files.teacherTranscript), "utf8")) as {
      source: { kind: string; label: string; note: string };
      groups: Array<{ id: string; type: string; questions: [number, number]; segments: Array<{ speaker: string; text: string }> }>;
      questions: Array<{ question: number; groupId: string; questionCue: string }>;
    };
    const timing = JSON.parse(await readFile(join(directory, descriptor.files.listeningQuestionMap), "utf8")) as {
      questions: Array<{ question: number; groupId: string; groupType: string }>;
    };
    expect(transcript.source.label).not.toBe("");
    expect(transcript.source.note).not.toBe("");
    expect(transcript.questions.map((item) => item.question)).toEqual(Array.from({ length: descriptor.questionCounts.listening }, (_, index) => index + 1));
    for (const item of transcript.questions) {
      expect(item.questionCue).not.toBe("");
      const group = transcript.groups.find((candidate) => candidate.id === item.groupId);
      expect(group, `missing transcript group for Q${item.question}`).toBeDefined();
      expect(group!.segments.length, `empty transcript group for Q${item.question}`).toBeGreaterThan(0);
      expect(group!.segments.every((segment) => segment.speaker.length > 0 && segment.text.length > 0)).toBe(true);
    }
    const timingGroups = new Map<string, typeof timing.questions>();
    for (const item of timing.questions.filter((entry) => entry.groupType !== "question"))
      timingGroups.set(item.groupId, [...(timingGroups.get(item.groupId) ?? []), item]);
    for (const [groupId, items] of timingGroups) {
      const group = transcript.groups.find((candidate) => candidate.id === groupId);
      expect(group, `missing complete ${items[0].groupType} transcript ${groupId}`).toBeDefined();
      expect(group!.type).toBe(items[0].groupType);
      expect(group!.questions).toEqual([items[0].question, items.at(-1)!.question]);
    }
  });
});
