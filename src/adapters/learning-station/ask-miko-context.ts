import type { AskMikoLearningStationContext } from "@/application/ask-miko";
import type { LearningQuestionView } from "@/domain/learning-station/contracts";
import { blocks, unit } from "@/domain/learning-station/subjects";

const stageMaterialIds = {
  explore: ["purpose", "illustration", "example", "materials"],
  guided: ["purpose", "example", "practice"],
  practice: ["purpose", "practice", "transfer"],
} as const;
const unrevealedPracticeMaterialIds = new Set(["purpose", "transfer"]);
const answerStopWords = new Set(["a", "an", "and", "as", "at", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
const unrevealedPracticePrompt = "Unreleased practice. Use the saved response state and lesson objective to offer one general clue; do not guess the hidden item or keyed answer.";

export function isExplicitAnswerRequest(messageText: string, history: Array<{ messageRole: string; messageText: string }> = []) {
  const normalizedMessage = messageText.replace(/[\u2018\u2019]/g, "'");
  const text = normalizedMessage.trim().toLocaleLowerCase("en");
  if (/\b(?:do not|don't|dont|never|no need to)\b.{0,80}\b(?:answer|solution|complete subject|full subject|whole subject|correct response)\b/.test(text)) return false;
  if (/\b(clue|hint|tip|petunjuk)\b/.test(text)) return false;
  if (/\b(?:what(?:'s| is)|tell|show|give|reveal|state|share|need)\b.{0,48}\b(?:answer|solution|jawaban)\b/.test(text)) return true;
  if (/\b(?:can|could|would)\s+i\s+(?:please\s+)?(?:have|get)\b.{0,36}\b(?:answer|solution|jawaban)\b/.test(text)) return true;
  if (/\b(?:answer|solution|jawaban)\b\s*(?:please|now|langsung)?[?.!]*$/.test(text)) return true;
  if (/\b(?:show|tell|give|reveal|state|share)\s+me\b.{0,48}\b(?:the\s+)?(?:complete|full|whole|correct)\s+(?:subject|noun group|group|answer|solution|response)\b/.test(text)) return true;
  if (/^(?:so\s+)?(?:what|which)\s+(?:words?|part|group|choice|option)\b.{0,56}\b(?:form|make|is|are|belongs?|goes|should|would|do|choose|select|pick)\b/.test(text)) return true;
  if (/^(?:so\s+)?what\s+(?:should|would|do)\s+i\s+(?:choose|select|pick|write|put|enter)\b/.test(text)) return true;
  if (/\b(?:show|tell|give|reveal|state|share)\s+me\b.{0,32}\b(?:which|what)\s+(?:words?|part|group|choice|option)\b/.test(text)) return true;
  const lastMiko = [...history].reverse().find((turn) => turn.messageRole === "ask_miko");
  return Boolean(lastMiko && /\b(?:i can|would you like me to|do you want me to)\b.{0,64}\b(?:show|give|explain|reveal)\b.{0,36}\b(?:answer|solution)\b/i.test(lastMiko.messageText)
    && /^(?:yes|yeah|please|okay|ok|sure|do it)(?:,\s*(?:please|sure))?[!. ]*$/i.test(messageText.trim()));
}

export function containsUnreleasedAnswer(replyText: string, answerText: string) {
  const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const answer = normalize(answerText);
  if (!answer) return false;
  const answerWithoutArticle = answer.replace(/^(?:the|a|an)\s+/, "");
  const replyWords = normalize(replyText).split(/\s+/).filter(Boolean);
  const reply = " " + replyWords.join(" ") + " ";
  if ([answer, answerWithoutArticle].some((candidate) => candidate && reply.includes(" " + candidate + " "))) return true;

  const answerWords = answerWithoutArticle.split(/\s+/).filter(Boolean);
  const contentWords = answerWords.filter((word) => !answerStopWords.has(word));
  return contentWords.length > 1 && contentWords.every((word) => replyWords.includes(word));
}

export function buildLearningStationAskMikoContext(input: {
  stage: "explore" | "guided" | "practice";
  messageText: string;
  history?: Array<{ messageRole: string; messageText: string }>;
  question?: LearningQuestionView;
  privateAnswer?: { text: string; basis: string };
}): AskMikoLearningStationContext {
  const unrevealedPractice = input.stage === "practice" && Boolean(input.question && !input.question.revealed);
  const materialIds = unrevealedPractice
    ? unrevealedPracticeMaterialIds
    : new Set<string>(stageMaterialIds[input.stage]);
  const materials = blocks
    .filter((block) => materialIds.has(block.id))
    .map((block) => ({ title: block.title, text: block.summary }));
  const context: AskMikoLearningStationContext = {
    stage: input.stage,
    lessonRevision: input.stage === "practice" && input.question ? input.question.contentVersion : unit.version,
    unitTitle: unit.title,
    objective: unit.target,
    materials,
  };
  if (input.stage !== "practice" || !input.question) return context;

  const question = input.question;
  if (question.contentVersion !== unit.version) context.materials = [];
  const savedAnswer = [...question.events].reverse().find((event) => event.type === "answer" || event.type === "revision");
  const state = question.revealed ? "revealed" : question.currentOutcome ?? "not_submitted";
  const selectedWords = question.revealed && savedAnswer
    ? savedAnswer.selectedTokenIds.map((id) => question.tokens.find((token) => token.id === id)?.text).filter((text): text is string => Boolean(text))
    : [];
  const practice: NonNullable<AskMikoLearningStationContext["practice"]> = {
    prompt: unrevealedPractice ? unrevealedPracticePrompt : question.prompt,
    savedResponse: { state, selectedWords, feedback: question.revealed ? question.clue : null },
  };
  const directAnswer = isExplicitAnswerRequest(input.messageText, input.history);
  if (question.revealed && directAnswer && input.privateAnswer) {
    const answer = question.solution ?? input.privateAnswer;
    practice.sentence = question.sentence;
    practice.answerRelease = { text: answer.text, basis: answer.basis };
  }
  context.practice = practice;
  return context;
}
