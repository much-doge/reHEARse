import { playbackClips, type ListeningCue } from "./listening-timeline";

/** LFL-125: framework-free controlled playback contract. All times are milliseconds. */
export const PLAYBACK_CONTRACT = "diagnostic-listening-playback.v1" as const;
export const PLAYBACK_LEASE_MS = 3_500;
export type PlaybackItem = ListeningCue & { questionAudioEndMs: number; answerWindowStartMs: number };
export type PlaybackClip = { startMs: number; endMs: number };
export type PlaybackConfig = { durationMs: number; pauseEnabled?: boolean; items: PlaybackItem[]; selected: number[] | null; mode: "autoplay" | "question_click" };
export type PlaybackSession = {
  contract: typeof PLAYBACK_CONTRACT; revision: number; owner: string; positionMs: number;
  question: number; index: number; phase: "audio" | "answer" | "ready" | "completed";
  playing: boolean; remainingMs: number; endMs: number; updatedAt: number;
  heard: number[]; closed: number[];
  /** Optional for pre-clip sessions. New sessions persist the exact discontiguous clip plan. */
  clips?: PlaybackClip[]; clipIndex?: number;
};
export type PlaybackCommand = { contract: typeof PLAYBACK_CONTRACT; requestId: string; owner: string; revision: number; type: "claim" | "takeover" | "play" | "pause" | "tick" | "segment"; positionMs?: number; question?: number; withContext?: boolean; reason?: "user" | "interruption" };
export function playbackSequence(config: PlaybackConfig) { return config.selected === null ? config.items.map(x => x.question) : [...config.selected]; }
export function segmentedPlayback(config: PlaybackConfig) { return config.mode === "question_click" || config.selected !== null; }
function itemFor(config: PlaybackConfig, question: number) {
  const item = config.items.find(x => x.question === question);
  if (!item) throw new Error("playback_invalid");
  return item;
}
function clipFor(state: PlaybackSession): PlaybackClip {
  return state.clips?.[state.clipIndex ?? 0] ?? { startMs: state.positionMs, endMs: state.endMs };
}
function setClips(state: PlaybackSession, clips: PlaybackClip[]) {
  if (!clips.length) throw new Error("playback_invalid");
  state.clips = clips.map(clip => ({ ...clip }));
  state.clipIndex = 0;
  state.positionMs = clips[0].startMs;
  state.endMs = clips[0].endMs;
  state.phase = "audio";
}
export function initialPlayback(config: PlaybackConfig, now: number, positionMs = 0, heard: number[] = []): PlaybackSession {
  const sequence = playbackSequence(config);
  if (!sequence.length) throw new Error("playback_invalid");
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
function finishQuestionAudio(state: PlaybackSession, config: PlaybackConfig) {
  mark(state.heard, state.question);
  if (config.mode === "question_click") {
    state.phase = "ready"; state.playing = false; state.remainingMs = 0;
    return;
  }
  const item = itemFor(config, state.question);
  state.phase = "answer";
  state.positionMs = item.answerWindowStartMs;
  state.endMs = item.answerWindowEndMs;
  state.remainingMs = item.answerWindowEndMs - item.answerWindowStartMs;
  state.playing = true;
}
export function advancePlayback(previous: PlaybackSession, command: PlaybackCommand, config: PlaybackConfig, now: number): PlaybackSession {
  // Never mutate a saved acknowledgement when restoring its clip cursor.
  const state: PlaybackSession = { ...previous, heard: [...(previous.heard ?? [])], closed: [...(previous.closed ?? [])], clips: previous.clips?.map(clip => ({ ...clip })), clipIndex: previous.clipIndex ?? 0 };
  if (command.type === "claim" || command.type === "takeover") {
    if (command.type === "claim" && state.owner && state.owner !== command.owner && state.playing && now - state.updatedAt <= PLAYBACK_LEASE_MS) throw new Error("playback_owned");
    state.owner = command.owner; state.playing = false;
    if (segmentedPlayback(config) && state.phase === "audio" && !state.clips) {
      // Old contiguous cursors can sit inside a prompt excluded by this retake.
      // Preserve progress inside eligible speech and skip forward across any gap.
      const item = itemFor(config, playbackSequence(config)[state.index]);
      state.question = item.question;
      const clips = playbackClips(config.items, item, true);
      const index = clips.findIndex(clip => state.positionMs < clip.endMs);
      if (index < 0) {
        finishQuestionAudio(state, config);
        state.playing = false;
      } else {
        state.clips = clips;
        state.clipIndex = index;
        state.positionMs = Math.max(state.positionMs, clips[index].startMs);
        state.endMs = clips[index].endMs;
      }
    }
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
      setClips(state, playbackClips(config.items, item, !!command.withContext));
      state.remainingMs = 0; state.playing = false;
    } else if (command.type === "play") {
      if (segmentedPlayback(config) && state.phase === "ready") {
        const sequence = playbackSequence(config), number = sequence[state.index];
        if (config.mode === "question_click") {
          // Legacy records have no clip plan; a user resume may safely play only the saved prompt.
          if (state.clips) throw new Error("playback_invalid");
          const item = itemFor(config, number);
          state.question = number;
          setClips(state, playbackClips(config.items, item, false));
          state.playing = true;
          state.updatedAt = now; state.revision++;
          return state;
        }
        const item = itemFor(config, number), prior = state.index ? itemFor(config, sequence[state.index - 1]) : null;
        const withContext = !prior || prior.groupId !== item.groupId;
        state.question = number;
        setClips(state, playbackClips(config.items, item, withContext));
      } else if (!segmentedPlayback(config)) continuousPhase(state, config);
      state.playing = segmentedPlayback(config) || state.positionMs < config.durationMs;
    } else if (state.playing) {
      if (state.phase === "answer" && segmentedPlayback(config)) {
        state.remainingMs = Math.max(0, state.remainingMs - elapsed);
        if (!state.remainingMs) {
          mark(state.closed, state.question); state.index++;
          state.phase = state.index >= playbackSequence(config).length ? "completed" : "ready";
          state.playing = false;
        }
      } else {
        const activeClip = clipFor(state);
        const position = command.positionMs ?? state.positionMs;
        if (!Number.isInteger(position) || position < state.positionMs || position > Math.min(config.durationMs, state.positionMs + elapsed + 500)) throw new Error("playback_invalid");
        state.positionMs = Math.min(position, activeClip.endMs);
        if (segmentedPlayback(config)) {
          if (state.positionMs >= activeClip.endMs) {
            const nextClip = (state.clipIndex ?? 0) + 1;
            if (state.clips && nextClip < state.clips.length) {
              state.clipIndex = nextClip;
              state.positionMs = state.clips[nextClip].startMs;
              state.endMs = state.clips[nextClip].endMs;
              state.phase = "audio";
            } else finishQuestionAudio(state, config);
          }
        } else continuousPhase(state, config);
      }
    }
    if (command.type === "pause") state.playing = false;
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
