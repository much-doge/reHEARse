export const unit = {
  id: "sentence-foundations-01-01",
  version: "sentence-foundations.01.01.v2",
  title: "Sentence foundations",
  station: "01.01",
  target: "Find the complete subject",
} as const;

export type LessonBlock = {
  id: string;
  kind: "purpose" | "illustration" | "example" | "materials" | "practice" | "transfer" | "connections";
  title: string;
  summary: string;
  relationIds: string[];
};

export const blocks: LessonBlock[] = [
  { id: "purpose", kind: "purpose", title: "One thing to notice", summary: "Find the whole group of words that names who or what the sentence is about.", relationIds: ["example", "practice"] },
  { id: "illustration", kind: "illustration", title: "A quiet example", summary: "A small orange cat sleeps on a sunny chair.", relationIds: ["example", "purpose"] },
  { id: "example", kind: "example", title: "A sentence to open", summary: "The little orange cat sleeps.", relationIds: ["purpose", "practice"] },
  { id: "materials", kind: "materials", title: "What you need", summary: "A sentence, a way to mark words, and time to reread.", relationIds: ["practice"] },
  { id: "practice", kind: "practice", title: "Try the question", summary: "Select the complete subject in each sentence.", relationIds: ["purpose", "example", "transfer"] },
  { id: "transfer", kind: "transfer", title: "Take the idea elsewhere", summary: "Try a new sentence. Keep the same question in view.", relationIds: ["practice", "connections"] },
  { id: "connections", kind: "connections", title: "Follow a relation", summary: "Return to a clue or example whenever it helps.", relationIds: ["purpose", "example", "practice", "transfer"] },
];

export const compositions = {
  open: ["purpose", "illustration", "example", "materials", "practice", "transfer", "connections"],
  questionFirst: ["practice", "example", "purpose", "materials", "illustration", "transfer", "connections"],
} as const;

export function validComposition(ids: string[]) {
  const known = new Set(blocks.map((block) => block.id));
  return ids.length > 0 && new Set(ids).size === ids.length && ids.every((id) => known.has(id));
}
