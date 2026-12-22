/** Half-open intervals on the original media clock. No inferred speech durations. */
export type ListeningCue = {
  question: number;
  groupId: string;
  groupType: string;
  contextStartMs: number;
  questionAudioStartMs: number;
  spokenQuestionClipStartMs?: number;
  questionAudioEndMs?: number;
  answerWindowEndMs: number;
  sharedEndMs?: number;
  instructions?: { startMs: number; exampleStartMs?: number; exampleEndMs?: number };
};

export function listeningPart(item: Pick<ListeningCue, "groupType">) {
  return item.groupType === "question" ? "A" : item.groupType === "conversation" ? "B" : "C";
}

export function promptStart(item: Pick<ListeningCue, "groupType" | "contextStartMs" | "spokenQuestionClipStartMs" | "questionAudioStartMs">) {
  // An A exchange is itself the item. Skipping to the narrator drops the dialogue.
  return item.groupType === "question" ? item.questionAudioStartMs : item.spokenQuestionClipStartMs ?? item.questionAudioStartMs;
}

export function playbackClips(items: readonly ListeningCue[], item: ListeningCue, withContext: boolean) {
  const startMs = promptStart(item);
  const endMs = item.questionAudioEndMs;
  if (endMs === undefined || startMs >= endMs || startMs < item.contextStartMs) throw new Error("playback_invalid");
  const prompt = { startMs, endMs };
  if (item.groupType === "question" || !withContext) return [prompt];
  const lead = items.find(candidate => candidate.groupId === item.groupId);
  if (!lead) throw new Error("playback_invalid");
  const boundary = lead.sharedEndMs ?? promptStart(lead);
  if (boundary > startMs || boundary < lead.contextStartMs) throw new Error("playback_invalid");
  if (boundary === lead.contextStartMs && lead.question !== item.question) throw new Error("playback_missing_context_boundary");
  // A contiguous first prompt needs no seek. All other prompts jump over skipped material.
  if (boundary === startMs) return [{ startMs: lead.contextStartMs, endMs }];
  return [{ startMs: lead.contextStartMs, endMs: boundary }, prompt];
}

type Display = {
  kind: "directions" | "example" | "transition" | "closing" | "context" | "question";
  part: "A" | "B" | "C";
  question: number | null;
};

export function listeningDisplay(items: readonly ListeningCue[], positionMs: number, completedQuestion?: number): Display {
  // A focused attempt ends on its own response window, often before the
  // recording's closing announcement. Never seek through the remaining items.
  if (completedQuestion !== undefined) {
    const last = items.find(item => item.question === completedQuestion);
    if (!last) throw new Error("playback_invalid");
    return { kind: "closing", part: listeningPart(last), question: null };
  }
  const item = items.find(candidate => positionMs < candidate.answerWindowEndMs);
  if (!item) return { kind: "closing", part: items.length ? listeningPart(items[items.length - 1]) : "A", question: null };
  const part = listeningPart(item);
  if (positionMs < item.contextStartMs) {
    const span = item.instructions;
    const example = span?.exampleStartMs !== undefined && positionMs >= span.exampleStartMs &&
      positionMs < (span.exampleEndMs ?? item.contextStartMs);
    const directions = span ? positionMs >= span.startMs : item === items[0] ||
      listeningPart(items[items.indexOf(item) - 1]) !== part;
    return { kind: example ? "example" : directions ? "directions" : "transition", part, question: null };
  }
  if (positionMs < promptStart(item)) {
    const lead = items.find(candidate => candidate.groupId === item.groupId)!;
    if (positionMs < (lead.sharedEndMs ?? promptStart(lead))) return { kind: "context", part, question: lead.question };
    // A recorded number cue belongs to the following prompt.
  }
  return { kind: "question", part, question: item.question };
}
