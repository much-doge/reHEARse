/** LFL-125: framework-free controlled playback contract. All times are milliseconds. */
export const PLAYBACK_CONTRACT = "diagnostic-listening-playback.v1" as const;
export const PLAYBACK_LEASE_MS = 3_500;
export type PlaybackItem = { question: number; groupId: string; groupType: string; contextStartMs: number; questionAudioStartMs: number; spokenQuestionClipStartMs?: number; questionAudioEndMs: number; answerWindowStartMs: number; answerWindowEndMs: number };
export type PlaybackConfig = { durationMs: number; pauseEnabled?: boolean; items: PlaybackItem[]; selected: number[] | null; mode: "autoplay" | "question_click" };
export type PlaybackSession = {
  contract: typeof PLAYBACK_CONTRACT; revision: number; owner: string; positionMs: number;
  question: number; index: number; phase: "audio" | "answer" | "ready" | "completed";
  playing: boolean; remainingMs: number; endMs: number; updatedAt: number;
  heard: number[]; closed: number[];
};
export type PlaybackCommand = { contract: typeof PLAYBACK_CONTRACT; requestId: string; owner: string; revision: number; type: "claim" | "takeover" | "play" | "pause" | "tick" | "segment"; positionMs?: number; question?: number; withContext?: boolean; reason?: "user" | "interruption" };
export function playbackSequence(config: PlaybackConfig) { return config.selected?.length ? config.selected : config.items.map(x => x.question); }
export function segmentedPlayback(config: PlaybackConfig) { return config.mode === "question_click" || !!config.selected?.length; }
function itemFor(config: PlaybackConfig, question: number) {
  const item = config.items.find(x => x.question === question);
  if (!item) throw new Error("playback_invalid");
  return item;
}
/** Prompt-only start. Group items may map questionAudioStartMs to the conversation/talk lead-in. */
function questionStartMs(item: PlaybackItem) {
  return item.spokenQuestionClipStartMs ?? item.questionAudioStartMs;
}
export function initialPlayback(config: PlaybackConfig, now: number, positionMs = 0, heard: number[] = []): PlaybackSession {
  const sequence = playbackSequence(config);
  const eligible = config.items.filter(x => sequence.includes(x.question));
  const item = eligible.find(x => positionMs >= x.contextStartMs && positionMs < x.answerWindowEndMs)
    ?? itemFor(config, positionMs >= eligible.at(-1)!.answerWindowEndMs ? sequence.at(-1)! : sequence[0]);
  return { contract: PLAYBACK_CONTRACT, revision: 0, owner: "", positionMs, question: item.question, index: Math.max(0, sequence.indexOf(item.question)), phase: !segmentedPlayback(config) && positionMs >= config.durationMs ? "completed" : "ready", playing: false, remainingMs: 0, endMs: config.durationMs, updatedAt: now, heard, closed: config.items.filter(x => x.answerWindowEndMs <= positionMs).map(x => x.question) };
}
function mark(list: number[], value: number) { if (!list.includes(value)) list.push(value); }
function continuousPhase(state: PlaybackSession, config: PlaybackConfig) {
  const p = state.positionMs;
  for (const item of config.items) {
    if (p >= item.answerWindowStartMs) mark(state.heard, item.question);
    if (p >= item.answerWindowEndMs) mark(state.closed, item.question);
  }
  const item = config.items.find(x => p >= x.contextStartMs && p < x.answerWindowEndMs) ?? config.items.find(x => p < x.answerWindowEndMs) ?? config.items.at(-1)!;
  state.question = item.question;
  state.index = config.items.indexOf(item);
  state.phase = p >= config.durationMs ? "completed" : p >= item.answerWindowStartMs && p < item.answerWindowEndMs ? "answer" : "audio";
  state.remainingMs = state.phase === "answer" ? item.answerWindowEndMs - p : 0;
  if (state.phase === "completed") state.playing = false;
}
export function advancePlayback(previous: PlaybackSession, command: PlaybackCommand, config: PlaybackConfig, now: number): PlaybackSession {
  const state: PlaybackSession = { ...previous, heard: [...previous.heard], closed: [...previous.closed] };
  if (command.type === "claim" || command.type === "takeover") {
    if (command.type === "claim" && state.owner && state.owner !== command.owner && state.playing && now - state.updatedAt <= PLAYBACK_LEASE_MS) throw new Error("playback_owned");
    state.owner = command.owner; state.playing = false;
  } else {
    if (state.owner !== command.owner) throw new Error("playback_owned");
    if (command.revision !== state.revision) throw new Error("playback_conflict");
    if (state.phase === "completed") return state;
    if (command.type === "pause" && config.pauseEnabled === false && command.reason !== "interruption") throw new Error("playback_pause_disabled");
    const elapsed = Math.max(0, now - state.updatedAt);
    // A long disconnect is not evidence that audio played. Reclaim the saved cursor.
    if (elapsed > PLAYBACK_LEASE_MS && state.playing) throw new Error("playback_expired");
    if (command.type === "segment") {
      if (config.mode !== "question_click" || !playbackSequence(config).includes(command.question ?? 0)) throw new Error("playback_invalid");
      const item = itemFor(config, command.question!);
      state.question = item.question; state.index = playbackSequence(config).indexOf(item.question);
      state.positionMs = command.withContext ? item.contextStartMs : questionStartMs(item);
      state.endMs = item.questionAudioEndMs; state.phase = "audio"; state.remainingMs = 0; state.playing = false;
    } else if (command.type === "play") {
      if (segmentedPlayback(config) && state.phase === "ready") {
        const sequence = playbackSequence(config), number = sequence[state.index];
        const item = itemFor(config, number), prior = state.index ? itemFor(config, sequence[state.index - 1]) : null;
        state.question = number; state.positionMs = !prior || prior.groupId !== item.groupId ? item.contextStartMs : questionStartMs(item);
        state.endMs = item.questionAudioEndMs; state.phase = "audio";
      } else if (!segmentedPlayback(config)) continuousPhase(state, config);
      state.playing = segmentedPlayback(config) || state.positionMs < config.durationMs;
    } else {
      if (state.playing) {
        if (state.phase === "answer" && segmentedPlayback(config)) {
          state.remainingMs = Math.max(0, state.remainingMs - elapsed);
          if (!state.remainingMs) {
            mark(state.closed, state.question); state.index++;
            state.phase = state.index >= playbackSequence(config).length ? "completed" : "ready";
            state.playing = false;
          }
        } else {
          const position = command.positionMs ?? state.positionMs;
          if (!Number.isInteger(position) || position < state.positionMs || position > Math.min(config.durationMs, state.positionMs + elapsed + 500)) throw new Error("playback_invalid");
          state.positionMs = Math.min(position, state.endMs);
          if (segmentedPlayback(config)) {
            if (state.positionMs >= state.endMs) {
              mark(state.heard, state.question);
              state.phase = config.mode === "question_click" ? "ready" : "answer";
              state.remainingMs = config.mode === "question_click" ? 0 : 12_000;
              state.playing = config.mode !== "question_click";
            }
          } else continuousPhase(state, config);
        }
      }
      if (command.type === "pause") state.playing = false;
    }
  }
  state.updatedAt = now; state.revision++;
  return state;
}
export function playbackAnswerAllowed(state: PlaybackSession, config: PlaybackConfig, question: number, now: number) {
  if (config.mode === "question_click") return state.heard.includes(question);
  if (!state.playing || now - state.updatedAt > PLAYBACK_LEASE_MS || state.closed.includes(question)) return false;
  if (segmentedPlayback(config)) return state.question === question && state.phase === "answer" && state.remainingMs > now - state.updatedAt;
  const position = state.positionMs + Math.max(0, now - state.updatedAt);
  const item = itemFor(config, question);
  return position >= item.answerWindowStartMs && position < item.answerWindowEndMs && state.heard.includes(question);
}
