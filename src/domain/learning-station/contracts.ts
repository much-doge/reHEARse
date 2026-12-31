export type LearningAnswerEventView = {
  type: "answer" | "revision" | "uncertainty" | "clue" | "reveal";
  selectedTokenIds: string[];
  correct: boolean | null;
  createdAt: string;
};

export type LearningQuestionView = {
  labels?: import("./subject-labels").SubjectLabelMap | null;
  signal: SelectionSignal | null;
  id: string;
  ordinal: number;
  batch: number;
  cue: string | null;
  kind: "authored" | "generated";
  contentVersion: string;
  generatorVersion: string | null;
  supportLevel: "guided" | "transfer";
  prompt: string;
  sentence: string;
  tokens: Array<{ id: string; text: string }>;
  events: LearningAnswerEventView[];
  currentSelection: string[];
  currentOutcome: "correct" | "incorrect" | "uncertain" | null;
  clue: string | null;
  revealed: boolean;
  solution: { tokenIds: string[]; text: string; basis: string } | null;
  answeredCorrectly: boolean;
  closed: boolean;
};

export type PracticeSetSummary = { topic?: string; batch: number; total: number; saved: number; targetId: string };
export type PracticeList = {
  version: "practice-list.v2";
  runs: { id: string; createdAt: string; sets: PracticeSetSummary[] }[];
};

export type LearningRunView = {
  milestone?: "independent" | "return" | "revisit" | null;
  practices: PracticeList;
  runId: string;
  unitId: string;
  templateVersion: string;
  createdAt: string;
  instances: LearningQuestionView[];
  activeInstanceId: string | null;
  canAdvance: boolean;
};

export type LearningEventAction = "answer" | "uncertainty" | "clue" | "reveal";
export type LearningActionReply = { run: LearningRunView; feedback: string | null };

export type SelectionSignal = {
  version: "selection.v1";
  kind: "correct" | "incorrect" | "partial";
  marked: string[];
};
