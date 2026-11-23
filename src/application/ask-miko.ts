export type AskMikoContextKind = "homepage_teaser" | "test_center_question_review";
export type CourseProfileId = "toefl_itp_level_1";
export type AskMikoMessageRole = "visitor" | "learner" | "teacher" | "ask_miko";
export type AskMikoProviderTurnRole = AskMikoMessageRole | "context_summary";
export type AskMikoProviderTurn = { messageRole: AskMikoProviderTurnRole; messageText: string };
export type AskMikoQuestionContext = {
  section: "listening" | "structure" | "reading";
  questionNumber: number;
  responseOutcome: "incorrect" | "omitted";
  questionText: string;
  underlinedTextByOption?: Partial<Record<"A" | "B" | "C" | "D", string>>;
  sourceContext: string | null;
  options: Record<"A" | "B" | "C" | "D", string>;
  selectedOptionLetter: "A" | "B" | "C" | "D" | null;
  selectedOptionText: string | null;
  correctOptionLetter: "A" | "B" | "C" | "D";
  correctOptionText: string;
};
type AskMikoProviderRequestBase = {
  contractVersion: "ask-miko-provider-request.v1";
  courseProfileId: CourseProfileId;
  messageText: string;
  conversationHistory: AskMikoProviderTurn[];
};
export type AskMikoProviderRequest = AskMikoProviderRequestBase & ({
  contextKind: "test_center_question_review";
  promptVersion: "ask-miko-test-center.2026-11-23.v7";
  questionContext: AskMikoQuestionContext;
} | {
  contextKind: "homepage_teaser";
  promptVersion: "ask-miko-homepage.2026-11-23.v4";
});
export type AskMikoProviderReply = {
  contractVersion: "ask-miko-provider-reply.v1";
  replyText: string;
};
export type AskMikoTeaserRequest = {
  contractVersion: "ask-miko-teaser-request.v1";
  messageText: string;
  retryMessageId?: string;
};
export interface AskMikoProvider {
  answer(request: AskMikoProviderRequest): Promise<AskMikoProviderReply>;
}

export class AskMikoProviderError extends Error {
  constructor(message: string, readonly safeCode: string) {
    super(message);
    this.name = "AskMikoProviderError";
  }
}

export function validateAskMikoReply(value: unknown): AskMikoProviderReply {
  if (!value || typeof value !== "object") throw new AskMikoProviderError("Invalid Ask Miko reply", "provider_schema_invalid");
  const object = value as Record<string, unknown>;
  if (object.contractVersion !== "ask-miko-provider-reply.v1" || typeof object.replyText !== "string")
    throw new AskMikoProviderError("Invalid Ask Miko reply", "provider_schema_invalid");
  const replyText = object.replyText.trim();
  if (!replyText) throw new AskMikoProviderError("Empty Ask Miko reply", "provider_schema_invalid");
  return { contractVersion: "ask-miko-provider-reply.v1", replyText };
}

export function replyGivesKey(replyText: string, questionContext: AskMikoQuestionContext) {
  const normalizedReply = normalizeAnswerText(replyText);
  const letter = questionContext.correctOptionLetter;
  const directLetterPatterns = [
    new RegExp(`(?:jawaban(?: yang benar)?|jawabannya|pilihan|opsi|huruf|correct answer|answer|choice|option)\\s*(?:adalah|is|:)?\\s*${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:pilihan|opsi)\\s+yang\\s+benar\\s+(?:adalah|is)\\s+${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:the\\s+)?correct\\s+(?:choice|option)\\s+(?:is|:)?\\s*${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:choose|select|pick|mark|go with|pilih|tandai)\\s+(?:(?:option|choice|opsi|pilihan)\\s+)?${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:the\\s+)?(?:right|correct)\\s+(?:one|option|choice)\\s+(?:is|:)?\\s*${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:yang\\s+benar|jawaban\\s+yang\\s+tepat)\\s+(?:adalah|itu)?\\s*${letter}(?:\\b|$)`, "i"),
    new RegExp(`(?:^|[.!?]\\s*)${letter}\\s*(?:adalah|is)\\s*(?:jawaban|the answer|correct)`, "i"),
    new RegExp(`(?:^|[.!?]\\s*)${letter}\\s+(?:is|adalah)\\s+(?:the\\s+)?(?:correct\\s+)?(?:answer|option|choice)`, "i"),
  ];
  if (directLetterPatterns.some((pattern) => pattern.test(replyText))) return true;
  const option = normalizeAnswerText(questionContext.correctOptionText);
  if (!option) return false;
  const directOptionStatements = [
    `jawaban yang benar adalah ${option}`,
    `jawaban yang tepat adalah ${option}`,
    `jawabannya adalah ${option}`,
    `jawabannya ${option}`,
    `pilihan yang benar adalah ${option}`,
    `opsi yang benar adalah ${option}`,
    `the correct answer is ${option}`,
    `the answer is ${option}`,
    `the correct option is ${option}`,
    `the correct choice is ${option}`,
    `${option} adalah jawaban yang benar`,
    `${option} adalah pilihan yang benar`,
    `${option} is the correct answer`,
    `${option} is the correct option`,
  ];
  if (directOptionStatements.some((statement) => normalizedReply.includes(statement))) return true;
  const directSelectionPrefixes = ["pilih", "pilih opsi", "pilih pilihan", "tandai", "choose", "choose option", "choose choice", "select", "select option", "select choice", "pick", "pick option", "mark", "mark option", "go with"];
  return directSelectionPrefixes.some((prefix) => normalizedReply.includes(`${prefix} ${option}`));
}

function normalizeAnswerText(value: string) {
  return value.normalize("NFKC").toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
