export type DiagnosticSectionName = "listening" | "structure" | "reading";
export type ResultCategoryCounts = {
  correct: number | null;
  incorrect: number | null;
  unanswered: number | null;
  total: number | null;
};
export type ResultQuestionOutcome = "correct" | "incorrect" | "unanswered";
export type PinnedQuestionGroup = {
  id: string;
  label: string;
  questions: number[];
};
export type QuestionGroupBreakdown = PinnedQuestionGroup & {
  counts: ResultCategoryCounts | null;
  questionOutcomes: Array<{ number: number; outcome: ResultQuestionOutcome }> | null;
};
export type SectionResultBreakdown = {
  section: DiagnosticSectionName;
  counts: ResultCategoryCounts | null;
  groups: QuestionGroupBreakdown[];
};
export type AttemptResultBreakdown = {
  packageCode: string;
  packageVersion: number;
  basis: "original" | "current";
  basisLabel: string;
  rootAttemptId: string;
  resultAttemptIds: string[];
  status: "available" | "partial" | "unavailable" | "in_progress";
  overall: ResultCategoryCounts | null;
  sections: SectionResultBreakdown[];
  unavailableReason?: "not_submitted" | "result_missing" | "revision_unavailable" | "breakdown_unavailable";
};

type RecordValue = Record<string, unknown>;
type ReviewValue = { section: DiagnosticSectionName; question: number; selected?: string | null; correct?: boolean };
type SummaryValue = { correct?: unknown; incorrect?: unknown; omitted?: unknown; total?: unknown; questions?: unknown };

const sectionNames: DiagnosticSectionName[] = ["listening", "structure", "reading"];
const integer = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;
const object = (value: unknown): RecordValue | null => typeof value === "object" && value !== null && !Array.isArray(value) ? value as RecordValue : null;

function normalizeCounts(raw: unknown): ResultCategoryCounts | null {
  const value = object(raw) as SummaryValue | null;
  if (!value) return null;
  const totalValue = "questions" in value ? value.questions : value.total;
  const total = integer(totalValue) ? totalValue : null;
  const correct = integer(value.correct) ? value.correct : null;
  const incorrect = integer(value.incorrect) ? value.incorrect : null;
  const unanswered = integer(value.omitted) ? value.omitted : null;
  if (correct === null && total === null) return null;
  if (correct !== null && total !== null && correct > total) return null;
  if (incorrect !== null && total !== null && incorrect > total) return null;
  if (unanswered !== null && total !== null && unanswered > total) return null;
  if (correct !== null && incorrect !== null && unanswered !== null && total !== null && correct + incorrect + unanswered !== total) return null;
  return { correct, incorrect, unanswered, total };
}

function countsFromReview(items: ReviewValue[], section: DiagnosticSectionName, questions: number[]): ResultCategoryCounts | null {
  if (!questions.length) return { correct: 0, incorrect: 0, unanswered: 0, total: 0 };
  const selected = new Map<number, ReviewValue>();
  for (const item of items) {
    if (item.section !== section || !Number.isInteger(item.question) || !questions.includes(item.question)) continue;
    if (selected.has(item.question)) return null;
    selected.set(item.question, item);
  }
  if (selected.size !== questions.length) return null;
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  for (const number of questions) {
    const item = selected.get(number)!;
    if (item.selected === undefined || (item.selected === null && item.correct)) return null;
    if (item.selected === null) unanswered += 1;
    else if (item.correct === true) correct += 1;
    else if (item.correct === false) incorrect += 1;
    else return null;
  }
  return { correct, incorrect, unanswered, total: questions.length };
}

function reviewArray(raw: unknown): ReviewValue[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value) => {
    const item = object(value);
    if (!item || !sectionNames.includes(item.section as DiagnosticSectionName) || !integer(item.question)) return [];
    return [{ section: item.section as DiagnosticSectionName, question: item.question, selected: typeof item.selected === "string" ? item.selected : item.selected === null ? null : undefined, correct: typeof item.correct === "boolean" ? item.correct : undefined }];
  });
}

export function buildAttemptResultBreakdown(input: {
  packageCode: string;
  packageVersion: number;
  basis: "original" | "current";
  basisLabel: string;
  rootAttemptId: string;
  resultAttemptIds: string[];
  result: unknown | null;
  groups: Partial<Record<DiagnosticSectionName, PinnedQuestionGroup[]>>;
  selectedQuestions?: number[] | null;
  inProgress?: boolean;
  unavailableReason?: "result_missing" | "revision_unavailable" | "breakdown_unavailable";
}): AttemptResultBreakdown {
  const base = {
    packageCode: input.packageCode,
    packageVersion: input.packageVersion,
    basis: input.basis,
    basisLabel: input.basisLabel,
    rootAttemptId: input.rootAttemptId,
    resultAttemptIds: input.resultAttemptIds,
  } as const;
  if (!input.result) return { ...base, status: input.inProgress ? "in_progress" : "unavailable", overall: null, sections: [], unavailableReason: input.inProgress ? "not_submitted" : input.unavailableReason ?? "result_missing" };
  const result = object(input.result);
  if (!result) return { ...base, status: "unavailable", overall: null, sections: [], unavailableReason: "breakdown_unavailable" };
  const rawSections = object(result.sections) ?? {};
  const resultSection = sectionNames.includes(result.section as DiagnosticSectionName) ? result.section as DiagnosticSectionName : null;
  const review = reviewArray(result.review);
  const sections = sectionNames.flatMap((section): SectionResultBreakdown[] => {
    if (resultSection && resultSection !== section) return [];
    const availableGroups = input.groups[section] ?? [];
    if (!availableGroups.length && !rawSections[section] && resultSection !== section) return [];
    const allowed = input.selectedQuestions ? new Set(input.selectedQuestions) : null;
    const groups = availableGroups.map((group) => {
      const questions = group.questions.filter((number) => !allowed || allowed.has(number));
      return { ...group, questions, counts: countsFromReview(review, section, questions), questionOutcomes: (() => {
        const counts = countsFromReview(review, section, questions);
        if (!counts) return null;
        const byNumber = new Map(review.filter((item) => item.section === section).map((item) => [item.question, item]));
        return questions.map((number) => {
          const item = byNumber.get(number)!;
          return { number, outcome: item.selected === null ? "unanswered" as const : item.correct ? "correct" as const : "incorrect" as const };
        });
      })() };
    });
    const sectionSummary = normalizeCounts(rawSections[section] ?? (resultSection === section ? result.summary : null));
    const groupedQuestions = availableGroups.flatMap((group) => group.questions).filter((number) => !allowed || allowed.has(number));
    const reviewSummary = groupedQuestions.length ? countsFromReview(review, section, groupedQuestions) : null;
    if (sectionSummary && reviewSummary && (["total", "correct", "incorrect", "unanswered"] as const).some(key =>
      sectionSummary[key] !== null && sectionSummary[key] !== reviewSummary[key])) {
      return [{ section, counts: sectionSummary, groups: [] }];
    }
    const counts = sectionSummary ?? reviewSummary;
    return [{ section, counts, groups }];
  });
  const overall = normalizeCounts(result.total ?? result.summary) ?? (() => {
    if (!sections.length || sections.some((section) => !section.counts || section.counts.correct === null || section.counts.total === null)) return null;
    const values = sections.map((section) => section.counts!);
    const allKnown = values.every((value) => value.incorrect !== null && value.unanswered !== null);
    return {
      correct: values.reduce((sum, value) => sum + value.correct!, 0),
      incorrect: allKnown ? values.reduce((sum, value) => sum + value.incorrect!, 0) : null,
      unanswered: allKnown ? values.reduce((sum, value) => sum + value.unanswered!, 0) : null,
      total: values.reduce((sum, value) => sum + value.total!, 0),
    };
  })();
  const status = overall ? (overall.incorrect === null || overall.unanswered === null ? "partial" : "available") : "unavailable";
  return { ...base, status, overall, sections };
}
