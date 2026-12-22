import { describe, expect, it } from "vitest";
import { advancePlayback, initialPlayback, playbackAnswerAllowed, PLAYBACK_CONTRACT, type PlaybackCommand, type PlaybackConfig } from "./listening-session";
import { playbackClips } from "./listening-timeline";
const config: PlaybackConfig = { durationMs: 40_000, mode: "autoplay", selected: null, items: [
  { question: 1, groupId: "conversation", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 4000, questionAudioEndMs: 5000, answerWindowStartMs: 5000, answerWindowEndMs: 17000 },
  { question: 2, groupId: "conversation", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 17000, questionAudioEndMs: 20000, answerWindowStartMs: 20000, answerWindowEndMs: 32000 },
] };
function harness(c = config) {
  let state = initialPlayback(c, 0), now = 0;
  const send = (type: PlaybackCommand["type"], extras: Partial<PlaybackCommand> = {}, elapsed = 0) => {
    now += elapsed;
    state = advancePlayback(state, { contract: PLAYBACK_CONTRACT, requestId: "request", owner: "tab-a", revision: state.revision, type, ...extras }, c, now);
    return state;
  };
  send("claim");
  return { send, get state() { return state; }, get now() { return now; } };
}
describe("Listening recovery policy", () => {
  it("saves actual playback; time away never advances it", () => {
    const h = harness(); h.send("play"); h.send("tick", { positionMs: 1500 }, 1500);
    expect(() => h.send("tick", { positionMs: 9000 }, 8000)).toThrow("playback_expired");
    expect(h.send("claim").positionMs).toBe(1500);
    expect(h.state.playing).toBe(false);
  });
  it("rejects forward jumps, backward movement, stale revisions and a competing tab", () => {
    const h = harness(); h.send("play");
    expect(() => h.send("tick", { positionMs: 15000 }, 500)).toThrow("playback_invalid");
    h.send("tick", { positionMs: 1000 }, 500);
    expect(() => h.send("tick", { positionMs: 900 }, 100)).toThrow("playback_invalid");
    expect(() => h.send("tick", { revision: 0 })).toThrow("playback_conflict");
    expect(() => h.send("claim", { owner: "tab-b" })).toThrow("playback_owned");
    expect(h.send("takeover", { owner: "tab-b" }).owner).toBe("tab-b");
    expect(() => h.send("tick")).toThrow("playback_owned");
  });
  it("restores the current question and preserves remaining window across pause/reclaim", () => {
    const h = harness(); h.send("play");
    for (let ms = 2000; ms <= 8000; ms += 2000) h.send("tick", { positionMs: ms }, 2000);
    expect(h.state.phase).toBe("answer"); expect(h.state.remainingMs).toBe(9000);
    expect(playbackAnswerAllowed(h.state, config, 1, h.now)).toBe(true);
    h.send("pause", { positionMs: 8000 });
    h.send("claim", {}, 90_000);
    expect(h.state.remainingMs).toBe(9000);
    expect(playbackAnswerAllowed(h.state, config, 1, h.now)).toBe(false);
    h.send("play");
    for (let ms = 10_000; ms <= 18_000; ms += 2000) h.send("tick", { positionMs: ms }, 2000);
    expect(h.state.question).toBe(2); expect(h.state.closed).toContain(1);
    h.send("claim", {}, 90_000); h.send("play");
    expect(playbackAnswerAllowed(h.state, config, 1, h.now)).toBe(false);
  });
  it("expires answer eligibility when a heartbeat lease is lost", () => {
    const h = harness(); h.send("play");
    h.send("tick", { positionMs: 3000 }, 3000); h.send("tick", { positionMs: 5000 }, 2000);
    expect(playbackAnswerAllowed(h.state, config, 1, h.now + 4000)).toBe(false);
  });
  it("keeps focused retry cursor, shared context and response time together", () => {
    const c = { ...config, selected: [1, 2] }; const h = harness(c);
    h.send("play"); h.send("tick", { positionMs: 3000 }, 3000); h.send("tick", { positionMs: 5000 }, 2000);
    expect(h.state.phase).toBe("answer");
    h.send("tick", {}, 2000); h.send("pause");
    expect(h.state.remainingMs).toBe(10_000);
    h.send("claim", {}, 99_000); h.send("play");
    for (let i = 0; i < 5; i++) h.send("tick", {}, 2000);
    expect(h.state.phase).toBe("ready"); expect(h.state.closed).toEqual([1]);
    h.send("play"); expect(h.state.positionMs).toBe(17000); expect(h.state.question).toBe(2);
    expect(playbackAnswerAllowed(h.state, c, 1, h.now)).toBe(false);
  });
  it("permits only server-mapped question-click jumps and authorized replays", () => {
    const c = { ...config, mode: "question_click" as const, selected: [2] }; const h = harness(c);
    expect(() => h.send("segment", { question: 1 })).toThrow("playback_invalid");
    h.send("segment", { question: 2, withContext: true }); expect(h.state.positionMs).toBe(0);
    h.send("play");
    h.send("tick", { positionMs: 2000 }, 2000); h.send("tick", { positionMs: 4000 }, 2000);
    h.send("tick", { positionMs: 19000 }, 2000); h.send("tick", { positionMs: 20000 }, 1000);
    expect(h.state.heard).toContain(2); expect(playbackAnswerAllowed(h.state, c, 2, h.now)).toBe(true);
    h.send("segment", { question: 2 }); expect(h.state.positionMs).toBe(17000);
  });
  it("plays only the spoken prompt for a later group item", () => {
    const grouped = { ...config, mode: "question_click" as const, selected: [1, 2], items: [
      { question: 1, groupId: "group", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 4000, questionAudioEndMs: 5000, answerWindowStartMs: 5000, answerWindowEndMs: 17000 },
      { question: 2, groupId: "group", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 17000, questionAudioEndMs: 20000, answerWindowStartMs: 20000, answerWindowEndMs: 32000 },
    ] };
    const h = harness(grouped);
    h.send("segment", { question: 1, withContext: true }); expect(h.state.positionMs).toBe(0);
    h.send("segment", { question: 2, withContext: true }); expect(h.state.positionMs).toBe(0);
    h.send("segment", { question: 2 }); expect(h.state.positionMs).toBe(17000);
  });
  it("splits selected shared context and prompt while skipping unselected prompts", () => {
    const grouped: PlaybackConfig = { ...config, mode: "question_click", selected: [2], items: [
      { question: 1, groupId: "group", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 4000, questionAudioEndMs: 5000, answerWindowStartMs: 5000, answerWindowEndMs: 17000 },
      { question: 2, groupId: "group", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 17000, questionAudioEndMs: 20000, answerWindowStartMs: 20000, answerWindowEndMs: 32000 },
      { question: 3, groupId: "group", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, spokenQuestionClipStartMs: 32000, questionAudioEndMs: 35000, answerWindowStartMs: 35000, answerWindowEndMs: 40000 },
    ] };
    expect(playbackClips(grouped.items, grouped.items[1], true)).toEqual([{ startMs: 0, endMs: 4000 }, { startMs: 17000, endMs: 20000 }]);
    const h = harness(grouped);
    h.send("segment", { question: 2, withContext: true });
    expect(h.state.clips).toEqual([{ startMs: 0, endMs: 4000 }, { startMs: 17000, endMs: 20000 }]);
    h.send("play");
    h.send("tick", { positionMs: 2000 }, 2000);
    h.send("tick", { positionMs: 4000 }, 2000);
    expect(h.state.phase).toBe("audio"); expect(h.state.positionMs).toBe(17000); expect(h.state.endMs).toBe(20000);
    h.send("tick", { positionMs: 18500 }, 1500);
    h.send("tick", { positionMs: 20000 }, 1500);
    expect(h.state.phase).toBe("ready"); expect(h.state.playing).toBe(false);
    expect(h.state.heard).toEqual([2]); expect(h.state.closed).toEqual([]);
    expect(h.state.clips).not.toContainEqual({ startMs: 4000, endMs: 17000 });
  });
  it("does not continue a question-click session after the clicked prompt finishes", () => {
    const c = { ...config, mode: "question_click" as const, selected: [1, 2] };
    const h = harness(c);
    h.send("segment", { question: 1 }); h.send("play");
    h.send("tick", { positionMs: 4500 }, 500);
    h.send("tick", { positionMs: 5000 }, 500);
    expect(h.state.phase).toBe("ready"); expect(h.state.playing).toBe(false);
    expect(() => h.send("play")).toThrow("playback_invalid");
    h.send("segment", { question: 2 });
    expect(h.state.question).toBe(2); expect(h.state.positionMs).toBe(17000);
  });
  it("does not widen an explicitly empty selection", () => {
    const c = { ...config, selected: [] };
    expect(() => initialPlayback(c, 0)).toThrow("playback_invalid");
  });
  it("resumes a legacy question-click session from its saved prompt without shared context", () => {
    const c = { ...config, mode: "question_click" as const, selected: [1, 2] };
    const h = harness(c);
    const legacy = { ...h.state, question: 2, index: 1, clips: undefined, clipIndex: undefined };
    const running = advancePlayback(legacy, { contract: PLAYBACK_CONTRACT, requestId: "resume", owner: "tab-a", revision: legacy.revision, type: "play" }, c, h.now);
    expect(running.positionMs).toBe(17000); expect(running.endMs).toBe(20000); expect(running.clips).toEqual([{ startMs: 17000, endMs: 20000 }]);
  });
  it("requires natural progression to completion and preserves its read-only cursor", () => {
    const h = harness(); h.send("play");
    for (let ms = 2000; ms <= 40000; ms += 2000) h.send("tick", { positionMs: ms }, 2000);
    expect(h.state.phase).toBe("completed"); expect(h.state.playing).toBe(false);
    expect(h.send("play").positionMs).toBe(40000);
  });
});

describe("admin playback preference", () => {
  it("defaults to pause enabled and permits interruption recovery with pause disabled", () => {
    const h = harness(); h.send("play"); expect(h.send("pause", {reason:"user"}).playing).toBe(false);
    const restricted = harness({...config,pauseEnabled:false}); restricted.send("play");
    expect(()=>restricted.send("pause",{reason:"user"})).toThrow("playback_pause_disabled");
    expect(restricted.send("pause",{reason:"interruption"}).playing).toBe(false);
    expect(restricted.send("play").playing).toBe(true);
  });
});

 it("recovers a final legacy media marker without restarting completed audio", () => {
   const seed=initialPlayback(config,0,config.durationMs,[1,2]);
   expect(seed.question).toBe(2); expect(seed.phase).toBe("completed");
   const claimed=advancePlayback(seed,{contract:PLAYBACK_CONTRACT,requestId:"claim",owner:"tab-a",revision:0,type:"claim"},config,0);
   const done=advancePlayback(claimed,{contract:PLAYBACK_CONTRACT,requestId:"play",owner:"tab-a",revision:claimed.revision,type:"play"},config,0);
   expect(done.phase).toBe("completed");expect(done.playing).toBe(false);
 });

it("reclaims an old contiguous retake without replaying a skipped prompt", () => {
  const focused = { ...config, selected: [2] };
  for (const [cursor, expected] of [[2000, 2000], [4500, 17000], [18500, 18500]]) {
    const saved = { ...initialPlayback(focused, 0), phase: "audio" as const,
      positionMs: cursor, endMs: 20000, owner: "old" };
    const next = advancePlayback(saved, { type: "takeover", contract: PLAYBACK_CONTRACT,
      requestId: "restore", owner: "new", revision: 0 }, focused, 100);
    expect(next.positionMs).toBe(expected);
    expect(next.endMs).toBe(expected < 4000 ? 4000 : 20000);
    expect(next.playing).toBe(false);
    expect(next.heard).toEqual([]);
    expect(saved.positionMs).toBe(cursor);
  }
});
