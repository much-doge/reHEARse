import { unit } from "./subjects";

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
  generationBasis: { signal: LearningSignal | null; family: string; focus?: string; batch?: number; source?: "local" | "model" };
};

export function snapshot(input: Omit<QuestionSnapshot, "tokens" | "contentVersion">): QuestionSnapshot {
  return {
    ...input,
    contentVersion: unit.version,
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
  ...[
    ["After lunch,", "the students near the window", "read quietly.", "After lunch tells us when. Near the window identifies which students."],
    ["", "The girl with two dogs", "walks to school.", "With two dogs describes the girl. The dogs are inside that description."],
    ["", "The cook", "slices the apples.", "The cook does the slicing. The apples receive the action."],
    ["", "My younger brother", "is reading a comic.", "Is reading belongs together. The subject ends before is."],
  ].map(([opening, subject, predicate, basis], i) => buildSentence(opening, subject, predicate, basis, i + 3)),
];

export function buildSentence(opening: string, subject: string, predicate: string, basis: string, ordinal: number) {
  const offset = opening ? opening.split(" ").length : 0;
  return snapshot({
    questionId: `subject-03-${ordinal}`, generatorVersion: null, kind: "authored",
    sentence: [opening, subject, predicate].filter(Boolean).join(" "),
    prompt: "Which words form the complete subject?",
    answerTokenIds: subject.split(" ").map((_, i) => `word-${offset + i + 1}`),
    answerText: subject, answerBasis: basis, supportLevel: "guided",
    generationBasis: { signal: null, family: "anchor" },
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
