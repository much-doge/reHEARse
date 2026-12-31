import type { QuestionSnapshot } from "./private-content";

// Only the reviewed declarative constructions in 01.01. Never parse a learner's
// guess or extrapolate from word order when a pinned template is unfamiliar.
const subject = /^(The|the|My) (?:(small black|younger|young|quiet|friendly|tall|cheerful|kind) )?(dog|neighbors|students|girl|cook|brother|teacher|student|artist|singer|writer|dancer|coach|visitor|doctor|painter|musician|gardener)(?: ((?:by|with|on|near|in) (?:the|two|a) (?:blue |red )?[a-z]+))?$/;
const predicate = /^(is (?:reading|checking|watching|opening)|finds|runs|grow|read|walks|slices|reads|opens|watches|greets|checks) ((?:a |the )?[a-z]+|to the gate|to school)\.$/;

export function subjectLabels(q: QuestionSnapshot) {
  const { tokens, answerTokenIds, answerText } = q;
  const start = tokens.findIndex(t => t.id === answerTokenIds[0]);
  const end = start + answerTokenIds.length;
  const phrase = (from: number, to = tokens.length) => tokens.slice(from, to).map(t => t.text).join(" ");
  if (start < 0 || phrase(0) !== q.sentence || phrase(start, end) !== answerText ||
      answerTokenIds.some((id, i) => tokens[start + i]?.id !== id)) return null;
  const opening = phrase(0, start);
  if (opening && !/^(After lunch|Every morning|On Mondays|Before class|At noon),$/.test(opening)) return null;
  const group = subject.exec(answerText);
  const action = predicate.exec(phrase(end));
  if (!group || !action) return null;
  const [, determiner, adjectives, head, modifier] = group;
  const [, verb, rest] = action;
  const complement = rest.split(" ");
  return {
    version: "subject-labels.v1" as const,
    opening: opening.replace(/,$/, ""),
    whole: answerText,
    determiner, adjectives: adjectives ?? "", head,
    modifier: modifier ?? "",
    preposition: modifier?.split(" ")[0] ?? "",
    inside: modifier?.split(" ").at(-1) ?? "",
    verb, rest,
    role: complement[0] === "to" ? "Destination" : rest === "quietly" ? "How" : "Direct object",
  };
}

export type SubjectLabelMap = NonNullable<ReturnType<typeof subjectLabels>>;
