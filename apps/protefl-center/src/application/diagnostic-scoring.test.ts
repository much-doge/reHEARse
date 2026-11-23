import { describe, expect, it } from "vitest";

import { convertedSectionRange, convertedSectionRangeFromTable, convertedTotalRange, projectMissingScoreConversions, resolvedSectionScore, type ScoreRangeRow } from "./diagnostic-scoring";

const rows: ScoreRangeRow[] = [
  { raw: [36, 38], section1: [52, 54], section2: [63, 68], section3: [55, 56] },
  { raw: [33, 35], section1: [51, 52], section2: [59, 61], section3: [53, 54] },
  { raw: [30, 32], section1: [49, 50], section2: [56, 58], section3: [51, 52] },
  { raw: [27, 29], section1: [48, 49], section2: [53, 55], section3: [49, 50] },
  { raw: [39, 41], section1: [54, 56], section2: null, section3: [57, 58] },
];

describe("Practice Test A score conversion", () => {
  it("matches the book's worked example and rounding rule", () => {
    const ranges = [
      convertedSectionRange(rows, "listening", 28),
      convertedSectionRange(rows, "structure", 30),
      convertedSectionRange(rows, "reading", 39),
    ];
    expect(ranges).toEqual([[48, 49], [56, 58], [57, 58]]);
    expect(convertedTotalRange(ranges)).toEqual([537, 550]);
  });

  it("does not invent a Structure conversion omitted by the source table", () => {
    expect(convertedSectionRange(rows, "structure", 39)).toBeNull();
    expect(convertedTotalRange([[54, 56], null, [57, 58]])).toBeNull();
  });

  it("reads the source-faithful section maps used by Volume 1", () => {
    const table = {
      sections: {
        listening: { "48-50": "64-68", "45-47": "59-62" },
        structure: { "36-40": "63-68", "33-35": "59-61" },
        reading: { "48-50": "65-67", "45-47": "62-64" },
      },
    };
    expect(convertedSectionRangeFromTable(table, "listening", 49)).toEqual([64, 68]);
    expect(convertedSectionRangeFromTable(table, "structure", 38)).toEqual([63, 68]);
    expect(convertedSectionRangeFromTable(table, "reading", 46)).toEqual([62, 64]);
  });

  it("fails closed for malformed or missing score-table shapes", () => {
    expect(() => convertedSectionRangeFromTable({}, "reading", 40)).toThrow("score_table_invalid");
    expect(() => convertedSectionRangeFromTable({ sections: {
      listening: { bad: "64-68" }, structure: {}, reading: {},
    } }, "listening", 49)).toThrow("score_table_invalid");
  });

  it("prefers source-backed values and visibly identifies fallback estimates", () => {
    const source = { source: "Current form table", sections: {
      listening: { "24-26": "46-47" }, structure: {}, reading: {},
    } };
    const fallback = { table: { source: "Reference table", sections: {
      listening: { "24-26": "45-46" }, structure: { "18-20": "45-47" }, reading: {},
    } }, label: "Volume 1 Practice Test A crosswalk" };
    expect(resolvedSectionScore(source, fallback, "listening", 24)).toEqual({
      range: [46, 47], conversion: { basis: "source", source: "Current form table" },
    });
    expect(resolvedSectionScore(source, fallback, "structure", 19)).toEqual({
      range: [45, 47], conversion: { basis: "estimated", source: "Volume 1 Practice Test A crosswalk" },
    });
  });

  it("projects missing historical conversions without replacing the stored raw result", () => {
    const source = { source: "No exact conversion", ranges: [] };
    const fallback = { table: { sections: {
      listening: { "24-26": "46-47" }, structure: { "18-20": "45-47" }, reading: { "21-23": "44-46" },
    } }, label: "Volume 1 Practice Test A crosswalk" };
    const stored = {
      sections: {
        listening: { correct: 24, incorrect: 22, omitted: 4, total: 50, converted: null },
        structure: { correct: 19, incorrect: 21, omitted: 0, total: 40, converted: null },
        reading: { correct: 23, incorrect: 27, omitted: 0, total: 50, converted: null },
      },
      total: { correct: 66, incorrect: 70, omitted: 4, questions: 140 },
      convertedTotal: null,
    };
    const projected = projectMissingScoreConversions(stored, ["listening", "structure", "reading"], source, fallback) as typeof stored & {
      convertedTotalConversion: { basis: string; source: string };
      sections: Record<string, { converted: [number, number]; conversion: { basis: string; source: string } }>;
    };
    expect(stored.sections.listening.converted).toBeNull();
    expect(projected.sections.listening.converted).toEqual([46, 47]);
    expect(projected.sections.structure.converted).toEqual([45, 47]);
    expect(projected.sections.reading.converted).toEqual([44, 46]);
    expect(projected.convertedTotal).toEqual([450, 467]);
    expect(projected.convertedTotalConversion).toEqual({ basis: "estimated", source: fallback.label });
  });

  it("projects a standalone Listening estimate without inventing a full-test total", () => {
    const fallback = { table: { sections: {
      listening: { "24-26": "46-47" }, structure: {}, reading: {},
    } }, label: "Volume 1 Practice Test A crosswalk" };
    const projected = projectMissingScoreConversions({
      section: "listening",
      summary: { correct: 24, incorrect: 26, omitted: 0, total: 50, converted: null },
    }, ["listening"], { source: "No exact conversion", ranges: [] }, fallback) as {
      section: string;
      summary: { converted: [number, number]; conversion: { basis: string; source: string } };
      convertedTotal?: unknown;
    };
    expect(projected.summary.converted).toEqual([46, 47]);
    expect(projected.summary.conversion).toEqual({ basis: "estimated", source: fallback.label });
    expect(projected.convertedTotal).toBeUndefined();
  });
});
