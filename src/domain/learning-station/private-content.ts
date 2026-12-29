import { createHash } from "node:crypto";

export type LearningSignal = "correct" | "incorrect" | "uncertain";

export type QuestionSnapshot = {
  questionId: string;
  contentVersion: string;
  generatorVersion: string | null;
  kind: "authored" | "generated";
  prompt: string;
  sentence: string;
  tokens: Array<{ id: string; text: string }>;
  answerTokenIds: string[];
  answerText: string;
  answerBasis: string;
  supportLevel: "guided" | "transfer";
  generationBasis: { signal: LearningSignal | null; family: string };
};

function snapshot(input: Omit<QuestionSnapshot, "tokens" | "contentVersion">): QuestionSnapshot {
  return {
    ...input,
    contentVersion: "sentence-foundations.01.01.v2",
    tokens: input.sentence.split(/\s+/).map((text, index) => ({ id: `word-${index + 1}`, text })),
  };
}

export const authoredQuestions: QuestionSnapshot[] = [
  snapshot({
    questionId: "seed-complete-subject-01",
    generatorVersion: null,
    kind: "authored",
    prompt: "Which words name who or what the sentence is about? Select the complete subject.",
    sentence: "The small black dog runs to the gate.",
    answerTokenIds: ["word-1", "word-2", "word-3", "word-4"],
    answerText: "The small black dog",
    answerBasis: "The complete subject includes the article, describing words and noun. It ends before the action, runs.",
    supportLevel: "guided",
    generationBasis: { signal: null, family: "authored-seed-01" },
  }),
  snapshot({
    questionId: "seed-complete-subject-02",
    generatorVersion: null,
    kind: "authored",
    prompt: "Which words form the complete subject in this sentence?",
    sentence: "My neighbors on the corner grow tomatoes.",
    answerTokenIds: ["word-1", "word-2", "word-3", "word-4", "word-5"],
    answerText: "My neighbors on the corner",
    answerBasis: "The complete subject is the whole group naming who grows tomatoes, including the phrase that identifies which neighbors.",
    supportLevel: "guided",
    generationBasis: { signal: null, family: "authored-seed-02" },
  }),
  snapshot({
    questionId: "seed-complete-subject-03",
    generatorVersion: null,
    kind: "authored",
    prompt: "Which words name who or what the sentence is about?",
    sentence: "After school, the red bicycle near the steps waits.",
    answerTokenIds: ["word-3", "word-4", "word-5", "word-6", "word-7", "word-8"],
    answerText: "the red bicycle near the steps",
    answerBasis: "After school tells when. The complete subject begins with the and includes the phrase near the steps; waits tells what happens.",
    supportLevel: "guided",
    generationBasis: { signal: null, family: "authored-seed-03" },
  }),
];

const supportedFamilies = [
  { id: "short-singular", supportLevel: "guided" as const, subjects: ["The young gardener", "A quiet neighbor", "My older cousin"], actions: ["checks the gate", "waters the plants", "carries a basket"] },
  { id: "short-plural", supportLevel: "guided" as const, subjects: ["Two small birds", "The new students", "Our friendly neighbors"], actions: ["rest in the shade", "walk to the garden", "wait by the door"] },
  { id: "expanded-singular", supportLevel: "transfer" as const, subjects: ["The child with the yellow boots", "A young gardener near the gate", "Our neighbor by the hedge"], actions: ["waits near the fountain", "checks the garden", "carries a basket"] },
  { id: "expanded-plural", supportLevel: "transfer" as const, subjects: ["The students near the library", "Our neighbors across the street", "The gardeners by the pond"], actions: ["choose a book", "share a meal", "tend the flowers"] },
];

function stableIndex(value: string, max: number) {
  return createHash("sha256").update(value).digest().readUInt32BE(0) % max;
}

export function makeAdaptiveQuestion(runId: string, ordinal: number, signal: LearningSignal): QuestionSnapshot {
  const families = signal === "correct"
    ? supportedFamilies.filter((family) => family.supportLevel === "transfer")
    : supportedFamilies.filter((family) => family.supportLevel === "guided");
  const family = families[stableIndex(`${runId}:${ordinal}:${signal}:family`, families.length)];
  const subject = family.subjects[stableIndex(`${runId}:${ordinal}:${signal}:subject`, family.subjects.length)];
  const action = family.actions[stableIndex(`${runId}:${ordinal}:${signal}:action`, family.actions.length)];
  const answerTokenIds = subject.split(/\s+/).map((_, index) => `word-${index + 1}`);
  return snapshot({
    questionId: `generated-${ordinal}`,
    generatorVersion: "subject-span-grammar.v1",
    kind: "generated",
    prompt: signal === "correct"
      ? "Try a fresh sentence with more words around the subject. Which words form the complete subject?"
      : "Try another sentence. Which complete group names who or what the sentence is about?",
    sentence: `${subject} ${action}.`,
    answerTokenIds,
    answerText: subject,
    answerBasis: "The complete subject is the full noun group at the start of this sentence. It ends before the action.",
    supportLevel: family.supportLevel,
    generationBasis: { signal, family: family.id },
  });
}

export function evaluateSelection(question: QuestionSnapshot, selectedTokenIds: string[]) {
  const selected = [...new Set(selectedTokenIds)].sort();
  const expected = [...question.answerTokenIds].sort();
  return selected.length === expected.length && selected.every((id, index) => id === expected[index]);
}

export function clueForSelection(question: QuestionSnapshot, selectedTokenIds: string[]) {
  const selected = new Set(selectedTokenIds);
  const indices = question.tokens.map((token, index) => selected.has(token.id) ? index : -1).filter((index) => index >= 0);
  const expectedIndices = question.answerTokenIds.map((id) => question.tokens.findIndex((token) => token.id === id));
  const start = Math.min(...expectedIndices);
  const end = Math.max(...expectedIndices);
  if (!indices.length) return "Read the sentence once more. Who or what does it name before you reach what happens?";
  if (indices.some((index) => index < start)) return "The first words you selected set the scene. Find the group that names who or what the sentence is about.";
  if (indices.some((index) => index > end)) return "You selected words from what happens too. Stop where the complete subject ends.";
  return "Keep the whole noun group together. Check whether any article, describing words or identifying phrase belongs with the noun.";
}
