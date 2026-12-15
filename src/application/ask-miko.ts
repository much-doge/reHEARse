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
  promptVersion: "ask-miko-test-center.2026-12-15.v10";
  questionContext: AskMikoQuestionContext;
} | {
  contextKind: "homepage_teaser";
  promptVersion: "ask-miko-homepage.2026-12-15.v5";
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
