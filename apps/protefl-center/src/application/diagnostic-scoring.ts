export type ConvertedRange = [number, number] | null;
export type ScoreRangeRow = {
  raw: [number, number];
  section1: ConvertedRange;
  section2: ConvertedRange;
  section3: ConvertedRange;
};
export type DiagnosticSections = "listening" | "structure" | "reading";
export type SectionScoreRanges = Record<DiagnosticSections, Record<string, string | null>>;
export type ScoreConversionTable = {
  source?: string;
  ranges?: ScoreRangeRow[];
  sections?: SectionScoreRanges;
};
export type ScoreConversionEvidence = {
  basis: "source" | "estimated";
  source: string;
};
export type ResolvedSectionScore = {
  range: [number, number];
  conversion: ScoreConversionEvidence;
};
type ScoreSummaryShape = {
  correct: number;
  converted: [number, number] | null;
  conversion?: ScoreConversionEvidence | null;
};

export function convertedSectionRange(rows: ScoreRangeRow[], section: DiagnosticSections, raw: number): ConvertedRange {
  const field = section === "listening" ? "section1" : section === "structure" ? "section2" : "section3";
  return rows.find((row) => raw >= row.raw[0] && raw <= row.raw[1])?.[field] ?? null;
}

function parseInclusiveRange(value: string): [number, number] | null {
  const match = /^(\d+)-(\d+)$/.exec(value);
  if (!match) return null;
  const lower = Number(match[1]);
  const upper = Number(match[2]);
  return Number.isInteger(lower) && Number.isInteger(upper) && lower <= upper ? [lower, upper] : null;
}

/**
 * Published packages use either the normalized cross-section rows or the
 * source-faithful section maps retained by Volume 1. Validate both shapes at
 * the adapter boundary; never guess a conversion that is absent from source.
 */
export function convertedSectionRangeFromTable(table: ScoreConversionTable, section: DiagnosticSections, raw: number): ConvertedRange {
  if (Array.isArray(table.ranges)) return convertedSectionRange(table.ranges, section, raw);
  const ranges = table.sections?.[section];
  if (!ranges || typeof ranges !== "object") throw new Error("score_table_invalid");
  for (const [rawLabel, convertedLabel] of Object.entries(ranges)) {
    const rawRange = parseInclusiveRange(rawLabel);
    if (!rawRange) throw new Error("score_table_invalid");
    if (raw < rawRange[0] || raw > rawRange[1]) continue;
    if (convertedLabel === null) return null;
    const converted = parseInclusiveRange(convertedLabel);
    if (!converted) throw new Error("score_table_invalid");
    return converted;
  }
  return null;
}

export function resolvedSectionScore(
  sourceTable: ScoreConversionTable,
  fallback: { table: ScoreConversionTable; label: string } | null,
  section: DiagnosticSections,
  raw: number,
): ResolvedSectionScore | null {
  const sourceRange = convertedSectionRangeFromTable(sourceTable, section, raw);
  if (sourceRange) return {
    range: sourceRange,
    conversion: { basis: "source", source: sourceTable.source ?? "Package source table" },
  };
  if (!fallback) return null;
  const estimatedRange = convertedSectionRangeFromTable(fallback.table, section, raw);
  return estimatedRange ? {
    range: estimatedRange,
    conversion: { basis: "estimated", source: fallback.label },
  } : null;
}

function projectSectionScore(
  summary: ScoreSummaryShape,
  section: DiagnosticSections,
  sourceTable: ScoreConversionTable,
  fallback: { table: ScoreConversionTable; label: string } | null,
) {
  if (summary.converted) return {
    ...summary,
    conversion: summary.conversion ?? { basis: "source" as const, source: sourceTable.source ?? "Package source table" },
  };
  const resolved = resolvedSectionScore(sourceTable, fallback, section, summary.correct);
  return resolved ? { ...summary, converted: resolved.range, conversion: resolved.conversion } : summary;
}

export function projectMissingScoreConversions(
  value: unknown,
  supportedSections: readonly DiagnosticSections[],
  sourceTable: ScoreConversionTable,
  fallback: { table: ScoreConversionTable; label: string } | null,
) {
  if (!value || typeof value !== "object") return value;
  const result = value as Record<string, unknown>;
  if (result.summary && result.section && typeof result.section === "string") {
    return { ...result, summary: projectSectionScore(result.summary as ScoreSummaryShape, result.section as DiagnosticSections, sourceTable, fallback) };
  }
  if (!result.sections || typeof result.sections !== "object") return value;
  const currentSections = result.sections as Record<DiagnosticSections, ScoreSummaryShape>;
  const sections = { ...currentSections };
  for (const section of supportedSections) {
    if (sections[section]) sections[section] = projectSectionScore(sections[section], section, sourceTable, fallback);
  }
  const convertedTotal = sections.listening && sections.structure && sections.reading
    ? convertedTotalRange([sections.listening.converted, sections.structure.converted, sections.reading.converted])
    : null;
  const estimated = Object.values(sections).some((section) => section.conversion?.basis === "estimated");
  const convertedTotalConversion = convertedTotal ? (result.convertedTotalConversion ?? {
    basis: estimated ? "estimated" : "source",
    source: estimated ? fallback?.label ?? "Approved score crosswalk" : sourceTable.source ?? "Package source table",
  }) : null;
  return { ...result, sections, convertedTotal, convertedTotalConversion };
}

export function convertedTotalRange(ranges: ConvertedRange[]): ConvertedRange {
  if (ranges.length !== 3 || ranges.some((range) => range === null)) return null;
  const complete = ranges as Array<[number, number]>;
  const lower = complete.reduce((sum, range) => sum + range[0], 0);
  const upper = complete.reduce((sum, range) => sum + range[1], 0);
  return [Math.round(lower * 10 / 3), Math.round(upper * 10 / 3)];
}
