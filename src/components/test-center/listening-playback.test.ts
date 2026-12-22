import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { listeningContextQuestionsAtPosition, listeningDisplay, listeningPart, listeningPlaybackStartMs, listeningQuestionAtPosition, listeningQuestionCueMs, listeningRecoveryPosition, playbackClips, type ListeningTimingQuestion } from "./listening-playback";
import { listeningTimelineV1 } from "@protefl/application/listening-landmarks";

const timing = [
  { question: 30, groupId: "part-a", groupType: "question", questionAudioStartMs: 900, contextStartMs: 900, answerWindowStartMs: 1_000, answerWindowEndMs: 1_100 },
  { question: 31, groupId: "part-b-1", groupType: "conversation", questionAudioStartMs: 1_200, contextStartMs: 1_200, sharedEndMs: 8_500, answerWindowStartMs: 8_500, answerWindowEndMs: 8_620 },
  { question: 32, groupId: "part-b-1", groupType: "conversation", questionAudioStartMs: 8_700, contextStartMs: 1_200, answerWindowStartMs: 9_000, answerWindowEndMs: 9_120 },
  { question: 33, groupId: "part-b-1", groupType: "conversation", questionAudioStartMs: 9_120, contextStartMs: 1_200, answerWindowStartMs: 9_500, answerWindowEndMs: 9_620 },
];

describe("Listening timing transitions", () => {
  it("shows the complete mapped group during its context lead-in, then returns to one question at its cue", () => {
    expect(listeningContextQuestionsAtPosition(timing, 1_250)).toEqual([31, 32, 33]);
    expect(listeningQuestionAtPosition(timing, 1_250)).toBeNull();
    expect(listeningQuestionAtPosition(timing, listeningQuestionCueMs(timing[1]))).toBe(31);
    expect(listeningContextQuestionsAtPosition(timing, 8_700)).toEqual([]);
    expect(listeningQuestionAtPosition(timing, 8_800)).toBe(32);
  });

  it("keeps only selected questions for a focused group", () => {
    expect(listeningContextQuestionsAtPosition(timing, 1_250, [32, 33])).toEqual([32, 33]);
    expect(listeningQuestionAtPosition(timing, 8_800, [32, 33])).toBe(32);
  });

  it("uses mapped prompt cues instead of an estimated seven second lead-in", () => {
    expect(listeningQuestionCueMs(timing[1])).toBe(8_500);
    const mapped = { ...timing[1], spokenQuestionClipStartMs: 7_000 };
    expect(listeningQuestionCueMs(mapped)).toBe(7_000);
  });

  it("rewinds only within the current mapped question or group context", () => {
    expect(listeningRecoveryPosition(timing, 8_800)).toBe(8_700);
    expect(listeningRecoveryPosition(timing, 8_800, 5_000)).toBe(8_700);
    expect(listeningRecoveryPosition(timing, 1_250)).toBe(1_200);
    expect(listeningRecoveryPosition(timing, 1_500)).toBe(1_200);
    expect(listeningRecoveryPosition(timing, 9_050)).toBe(8_700);
  });

  it("starts a later group item at its spoken prompt, not the group lead-in", () => {
    const groupTiming = [
      { question: 31, groupId: "part-b-1", groupType: "conversation", questionAudioStartMs: 1_200, spokenQuestionClipStartMs: 7_000, contextStartMs: 1_200, answerWindowStartMs: 8_500, answerWindowEndMs: 8_620 },
      { question: 32, groupId: "part-b-1", groupType: "conversation", questionAudioStartMs: 1_200, spokenQuestionClipStartMs: 8_700, contextStartMs: 1_200, answerWindowStartMs: 9_000, answerWindowEndMs: 9_120 },
    ];
    expect(listeningPlaybackStartMs(groupTiming[0])).toBe(7_000);
    expect(listeningPlaybackStartMs(groupTiming[0], true)).toBe(1_200);
    expect(listeningPlaybackStartMs(groupTiming[1])).toBe(8_700);
    expect(listeningPlaybackStartMs(groupTiming[1], true)).toBe(1_200);
  });

  it("builds sparse context playback from mapped shared and prompt boundaries", () => {
    const sparse = [
      { question: 31, groupId: "g", groupType: "conversation", questionAudioStartMs: 4_000, spokenQuestionClipStartMs: 4_000, questionAudioEndMs: 5_000, contextStartMs: 1_000, sharedEndMs: 3_000, answerWindowStartMs: 5_000, answerWindowEndMs: 5_200 },
      { question: 32, groupId: "g", groupType: "conversation", questionAudioStartMs: 4_000, spokenQuestionClipStartMs: 6_000, questionAudioEndMs: 7_000, contextStartMs: 1_000, sharedEndMs: 3_000, answerWindowStartMs: 7_000, answerWindowEndMs: 7_200 },
    ];
    expect(playbackClips(sparse, sparse[1], true)).toEqual([{ startMs: 1_000, endMs: 3_000 }, { startMs: 6_000, endMs: 7_000 }]);
    expect(playbackClips(sparse, sparse[1], false)).toEqual([{ startMs: 6_000, endMs: 7_000 }]);
  });

  it("shows dedicated directions, example, transition, and closing states from mapped boundaries", () => {
    const mapped = [
      { question: 31, groupId: "b", groupType: "conversation", questionAudioStartMs: 4_000, spokenQuestionClipStartMs: 4_000, questionAudioEndMs: 5_000, contextStartMs: 3_000, answerWindowStartMs: 5_000, answerWindowEndMs: 5_200, instructions: { startMs: 0, exampleStartMs: 1_000, exampleEndMs: 2_000 } },
      { question: 38, groupId: "c", groupType: "talk", questionAudioStartMs: 9_000, spokenQuestionClipStartMs: 9_000, questionAudioEndMs: 10_000, contextStartMs: 8_000, answerWindowStartMs: 10_000, answerWindowEndMs: 10_200, instructions: { startMs: 6_000 } },
    ];
    expect(listeningDisplay(mapped, 500)).toMatchObject({ kind: "directions", part: "B", question: null });
    expect(listeningDisplay(mapped, 1_500)).toMatchObject({ kind: "example", part: "B", question: null });
    expect(listeningDisplay(mapped, 5_500)).toMatchObject({ kind: "transition", part: "C", question: null });
    expect(listeningDisplay(mapped, 10_300)).toMatchObject({ kind: "closing", part: "C", question: null });
    expect(listeningPart(mapped[0])).toBe("B");
  });

  it("previews every May 2005 group question during its talk and starts replay at the group cue", () => {
    const path = resolve(process.cwd(), "apps/protefl-center/content/ets-toefl-pbt-2005-05-listening-v1/metadata/listening-question-map-v1.json");
    const raw = readFileSync(path);
    const sourceTiming = JSON.parse(raw.toString()).questions as ListeningTimingQuestion[];
    const rawGroupLead = sourceTiming.find(item => item.groupType !== "question")!;
    expect(listeningContextQuestionsAtPosition(sourceTiming, rawGroupLead.contextStartMs + 1)).toEqual([]);
    const packageTiming = listeningTimelineV1(sourceTiming, createHash("sha256").update(raw).digest("hex")) as ListeningTimingQuestion[];
    const grouped = new Map<string, ListeningTimingQuestion[]>();
    for (const item of packageTiming.filter((row) => row.groupType !== "question"))
      grouped.set(item.groupId, [...(grouped.get(item.groupId) ?? []), item]);

    expect(grouped.size).toBe(5);
    for (const items of grouped.values()) {
      const first = items[0];
      expect(listeningPlaybackStartMs(first)).toBe(first.spokenQuestionClipStartMs ?? first.questionAudioStartMs);
      expect(listeningPlaybackStartMs(first, true)).toBe(first.contextStartMs);
      expect(listeningContextQuestionsAtPosition(packageTiming, first.contextStartMs + 1)).toEqual(items.map((item) => item.question));
      expect(listeningQuestionAtPosition(packageTiming, first.contextStartMs + 1)).toBeNull();
    }
  });
});

