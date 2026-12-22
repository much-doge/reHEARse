import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { diagnosticPackage, diagnosticPackageCodes, diagnosticPackagePath } from "./diagnostic-package";
import { listeningTimelineV1 } from "./listening-landmarks";
import { advancePlayback, initialPlayback, PLAYBACK_CONTRACT, type PlaybackConfig, type PlaybackItem } from "./listening-session";
import { listeningDisplay, listeningPart, playbackClips, promptStart } from "./listening-timeline";

function exercise(config: PlaybackConfig) {
  let now = 0;
  let state = initialPlayback(config, now);
  function send(type: "claim" | "play" | "tick" | "segment", delta = 0, question?: number, withContext = false) {
    now += delta;
    state = advancePlayback(state, { type, owner: "fixture", contract: PLAYBACK_CONTRACT,
      requestId: String(state.revision), revision: state.revision, question, withContext,
      positionMs: state.positionMs + delta }, config, now);
  }
  send("claim");
  const seen = new Set<string>();
  const selected = config.selected!;
  for (const number of selected) {
    const item = config.items.find(entry => entry.question === number)!;
    const lead = config.items.find(entry => entry.groupId === item.groupId)!;
    const context = !seen.has(item.groupId) && item.groupType !== "question";
    seen.add(item.groupId);
    if (config.mode === "question_click") send("segment", 0, number, context);
    send("play");
    expect(state.question).toBe(number);
    const expected = context ? [{startMs: lead.contextStartMs, endMs: lead.sharedEndMs}] : [];
    expected.push({startMs: promptStart(item), endMs: item.questionAudioEndMs});
    const actual = state.clips!;
    // Joining touching intervals does not change the audible sequence.
    if (context && expected[0].endMs === expected[1].startMs)
      expected.splice(0, 2, { startMs: lead.contextStartMs, endMs: item.questionAudioEndMs });
    expect(actual).toEqual(expected);
    for (const clip of actual) {
      expect(state.positionMs).toBe(clip.startMs);
      expect(state.endMs).toBe(clip.endMs);
      const span = clip.endMs - clip.startMs;
      expect(span).toBeGreaterThan(0);
      for (let elapsed = 0; elapsed < span; elapsed += 3000)
        send("tick", Math.min(3000, span - elapsed));
    }
    if (config.mode === "autoplay") {
      expect(state.phase).toBe("answer");
      const duration = item.answerWindowEndMs - item.answerWindowStartMs;
      expect(state.remainingMs).toBe(duration);
      for (let elapsed = 0; elapsed < duration; elapsed += 3000)
        send("tick", Math.min(3000, duration - elapsed));
    } else expect(state.phase).toBe("ready");
    expect(state.playing).toBe(false);
  }
  expect(state.heard).toEqual(selected);
  if (config.mode === "autoplay") expect(state.closed).toEqual(selected);
}

for (const code of diagnosticPackageCodes()) describe(code, () => {
  const descriptor = diagnosticPackage(code)!;
  const path = diagnosticPackagePath(code)!;
  const raw = readFileSync(join(path, descriptor.files.listeningQuestionMap));
  const source: PlaybackItem[] = JSON.parse(raw.toString()).questions;
  const items = listeningTimelineV1(source, createHash("sha256").update(raw).digest("hex"));
  const durationMs = JSON.parse(readFileSync(join(path, descriptor.files.listeningPauses), "utf8")).audioDurationMs;
  const grouped = items.filter(item => item.groupType !== "question");
  const leads = grouped.filter(item => item.sharedEndMs !== undefined);
  it("keeps original bytes, gates non-question screens and derives the actual Part C start", () => {
    expect(source).toEqual(JSON.parse(raw.toString()).questions);
    expect(items.length).toBe(descriptor.questionCounts.listening);
    expect(leads.length).toBe(5);
    const startC = grouped.find(item => listeningPart(item) === "C")!;
    expect(startC.question).toBe(["ets-volume1-practice-test-a", "ets-toefl-pbt-2005-05-listening"].includes(code) ? 39 : 38);
    for (const item of items) {
      if (item.instructions) {
        const span = item.instructions;
        expect(listeningDisplay(items, span.startMs)).toMatchObject({ kind: "directions", question: null, part: listeningPart(item) });
        if (span.exampleStartMs) expect(listeningDisplay(items, span.exampleStartMs)).toMatchObject({ kind: "example", question: null });
      }
      if (item.groupType === "question") {
        expect(playbackClips(items, item, false)).toEqual([{startMs: item.questionAudioStartMs, endMs: item.questionAudioEndMs}]);
      } else {
        expect(promptStart(item)).toBeGreaterThan(item.contextStartMs);
        expect(playbackClips(items, item, false)).toEqual([{startMs: promptStart(item), endMs: item.questionAudioEndMs}]);
      }
      expect(listeningDisplay(items, promptStart(item))).toMatchObject({kind:"question", question:item.question});
      if (item.sharedEndMs) expect(listeningDisplay(items, item.contextStartMs).kind).toBe("context");
    }
    for (const number of [1, 32, startC.question + 1]) {
      const final = items[number - 1];
      expect(listeningDisplay(items, final.answerWindowStartMs, number)).toEqual({
        kind: "closing", part: listeningPart(final), question: null,
      });
      expect(listeningDisplay(items, final.answerWindowStartMs).kind).toBe("question");
    }
    expect(listeningDisplay(items, durationMs - 1)).toMatchObject({ kind:"closing", question:null });
  });
  for (const mode of ["autoplay", "question_click"] as const) {
    it(mode + " traverses all within-group subsets, then crosses groups", () => {
      expect(() => initialPlayback({items, durationMs, mode, selected:[]}, 0)).toThrow();
      for (const lead of leads) {
        const group = grouped.filter(item => item.groupId === lead.groupId);
        for (let mask = 1; mask < 2 ** group.length; mask++) {
          const selected = group.filter((_, i) => mask & (1 << i)).map(item => item.question);
          exercise({items, durationMs, mode, selected});
        }
      }
      exercise({items, durationMs, mode, selected:[1, 30, ...leads.map(lead => lead.question + 1)]});
    });
  }
});
