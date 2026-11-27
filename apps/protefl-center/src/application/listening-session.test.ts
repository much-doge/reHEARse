import { describe, expect, it } from "vitest";
import { advancePlayback, initialPlayback, playbackAnswerAllowed, PLAYBACK_CONTRACT, type PlaybackCommand, type PlaybackConfig } from "./listening-session";
const config: PlaybackConfig = { durationMs: 40_000, mode: "autoplay", selected: null, items: [
  { question: 1, groupId: "conversation", groupType: "conversation", contextStartMs: 0, questionAudioStartMs: 0, questionAudioEndMs: 5000, answerWindowStartMs: 5000, answerWindowEndMs: 17000 },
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
    for (let ms = 2000; ms <= 20000; ms += 2000) h.send("tick", { positionMs: ms }, 2000);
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
