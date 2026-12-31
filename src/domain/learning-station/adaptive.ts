import { buildSentence, type QuestionSnapshot } from "./private-content";
import type { LearningAnswerEventView } from "./contracts";

export type Evidence = { question: QuestionSnapshot; events: LearningAnswerEventView[] };
export type Focus = "opening" | "modifier" | "head" | "object" | "verb" | "details" | "support" | "transfer";
export const cues: Record<Focus, string> = {
  opening: "Let’s separate when something happens from who does it.",
  modifier: "Let’s keep the words that tell us which one with the noun.",
  head: "Let’s find the main noun before we collect its details.",
  object: "Let’s look for who acts and what receives the action.",
  verb: "Let’s find where the verb group begins.",
  details: "Let’s keep the little words and descriptions with the noun.",
  support: "Let’s try a shorter sentence together.",
  transfer: "Let’s use the same idea in a new setting.",
};

function omission(q: QuestionSnapshot, ids: string[]): Focus {
  const positions = ids.map(id => q.tokens.findIndex(token => token.id === id));
  const start = q.tokens.findIndex(t => t.id === q.answerTokenIds[0]);
  const end = start + q.answerTokenIds.length;
  if (positions.some(i => i < start)) return "opening";
  // The reviewed templates use a simple verb or be + present participle.
  // Derive the span from pinned tokens so existing snapshots also work.
  const progressive = /^(am|is|are|was|were)$/i.test(q.tokens[end]?.text ?? "")
    && /ing[.!?]?$/i.test(q.tokens[end + 1]?.text ?? "");
  const afterVerb = end + (progressive ? 2 : 1);
  if (positions.some(i => i >= end)) {
    return positions.some(i => i < afterVerb) ? "verb" : "object";
  }
  const prep = q.answerText.split(" ").findIndex(w => /^(with|near|on|in|by)$/i.test(w));
  if (prep > 0) {
    if (!positions.includes(start + prep - 1)) return "head";
    if (q.answerTokenIds.slice(prep).some(id => !ids.includes(id))) return "modifier";
  }
  return "details";
}

// Each item contributes at most once per pattern, even after repeated clicks.
export function priorities(history: Evidence[]): Focus[] {
  const weights = new Map<Focus, number>();
  for (const {question, events} of history) {
    const patterns = new Set<Focus>();
    for (const event of events) {
      if (event.correct === false) patterns.add(omission(question, event.selectedTokenIds));
      if (["uncertainty", "reveal", "clue"].includes(event.type)) patterns.add("support");
    }
    const revised = events.some(e => e.correct);
    for (const focus of patterns) {
      const weight = (revised ? 1 : 2) * (focus === "support" ? 0.5 : 1);
      weights.set(focus, (weights.get(focus) ?? 0) + weight);
    }
    if (!patterns.size && revised && question.generationBasis.focus) {
      const focus = question.generationBasis.focus as Focus;
      weights.set(focus, Math.max(0, (weights.get(focus) ?? 0) - 1));
    }
  }
  const ranked = [...weights].filter(([,weight]) => weight > 0).sort((a,b) => b[1]-a[1]).map(([focus]) => focus);
  return ranked.length ? ranked : ["transfer" as const];
}

const nouns = ["teacher","student","artist","singer","writer","dancer","coach","visitor","doctor","painter","musician","gardener"];
const descriptions = ["young","quiet","friendly","tall","cheerful","kind"];
const tails = ["near the door","with two friends","by the window","in the blue shirt","on the bench","with a red bag"];
const times = ["After lunch,", "Every morning,", "On Mondays,", "Before class,", "At noon,"];
const actions = ["reads a book.", "opens the box.", "watches the birds.", "greets the children.", "finds a key.", "checks the time."];

function candidate(focus: Focus, seed: number, ordinal: number) {
  const noun = nouns[seed % nouns.length];
  const action = actions[Math.floor(seed / nouns.length) % actions.length];
  const detail = Math.floor(seed / (nouns.length * actions.length));
  const opening = focus === "opening" || focus === "transfer" ? times[detail % times.length] : "";
  const tail = ["modifier","head","transfer"].includes(focus) ? " " + tails[(detail + seed) % tails.length] : "";
  const adjective = focus === "details" ? descriptions[detail % descriptions.length] + " " : "";
  const subject = (opening ? "the " : "The ") + adjective + noun + tail;
  const predicate = focus === "verb" ? ["is reading a book.", "is checking the time.", "is watching the birds.", "is opening a box."][Math.floor(seed / nouns.length) % 4] : action;
  const basis = `The main noun is “${noun}”. ${tail ? "Keep the phrase that identifies which person. " : ""}${opening ? "Leave out the opening time phrase. " : ""}The verb begins at “${predicate.split(" ")[0]}”.`;
  return buildSentence(opening, subject, predicate, basis, ordinal);
}

export function planBatch(history: Evidence[], batch: number, seed: number, guided: Focus[] = []) {
  const primary = priorities(history);
  const targets = [...new Set([...primary.filter(f => f !== "transfer"), ...guided])];
  if (!targets.length) targets.push("transfer");
  const used = new Set(history.map(entry => entry.question.sentence));
  const recent = new Set(history.slice(-20).map(entry => entry.question.sentence));
  return Array.from({length: 10}, (_, i) => {
    const focus = i === 9 ? "transfer" : i === 4 ? "details" : i === 7 ? "verb" : targets[i % targets.length];
    const options: QuestionSnapshot[] = [];
    // A finite lexicon may recycle older examples, never this or the preceding set.
    for (const avoid of [used, recent]) {
      for (let n = 0; n < 432 && options.length < 3; n++) {
        const item = candidate(focus, (seed + 37*i + 53*n) % 432, history.length+i+1);
        if (avoid.has(item.sentence) || options.some(o => o.sentence === item.sentence)) continue;
        options.push({...item, kind:"generated", generatorVersion:"subject-batch.v2",
          supportLevel: focus === "transfer" ? "transfer" : "guided",
          generationBasis:{signal:null,family:"declarative",focus,batch,source:"local"}});
      }
    }
    if (!options.length) throw new Error("No distinct practice candidate");
    for (const option of options) { used.add(option.sentence); recent.add(option.sentence); }
    return {focus,options};
  });
}

// Only the latest try on each part of the dog example can suggest support.
// Guided success alone never supplies independent evidence.
export function guidedTargets(rows: {step:number; picked:number[]}[]): Focus[] {
  const keys = [[3], [2], [0,1,2]];
  return rows.flatMap(({ step, picked }): Focus[] => {
    const target = keys[step];
    if (!target || (picked.length === target.length && target.every(i => picked.includes(i)))) return [];
    if (step === 0 || picked.includes(3)) return ["verb"];
    return [step === 1 || !picked.includes(2) ? "head" : "details"];
  });
}

export function checkpoint(seen: Set<string>, seed: number) {
  return (["details","verb","transfer"] as const).map((focus,index) => {
    for (let n=0; n<432; n++) {
      const item = candidate(focus, (seed + 41*index + 53*n)%432, index+1);
      if (seen.has(item.sentence)) continue;
      return {...item, questionId:"check-v1-"+(index+1),
        generationBasis:{...item.generationBasis, family:"subject-check.v1", batch:-2, focus}};
    }
    return null;
  });
}
