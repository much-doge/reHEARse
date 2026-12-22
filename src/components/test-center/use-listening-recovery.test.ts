import { describe, expect, it } from "vitest";
import { PLAYBACK_CONTRACT, type PlaybackSession } from "@protefl/application/listening-session";
import { shouldContinueListeningClips } from "./use-listening-recovery";

const session = (overrides: Partial<PlaybackSession> = {}): PlaybackSession => ({
  contract: PLAYBACK_CONTRACT, revision: 1, owner: "tab", positionMs: 4_000,
  question: 2, index: 0, phase: "audio", playing: true, remainingMs: 0,
  endMs: 4_000, updatedAt: 1, heard: [], closed: [], clips: [
    { startMs: 0, endMs: 4_000 }, { startMs: 17_000, endMs: 20_000 },
  ], clipIndex: 0, ...overrides,
});

describe("Listening recovery clip transitions", () => {
  it("continues playback when the server advances from shared context to the selected prompt", () => {
    expect(shouldContinueListeningClips(session(), session({ positionMs: 17_000, endMs: 20_000, clipIndex: 1 }))).toBe(true);
  });

  it("stops after the selected question ends and does not auto-advance a question-click session", () => {
    expect(shouldContinueListeningClips(session(), session({ positionMs: 17_000, endMs: 20_000, phase: "ready", playing: false, clipIndex: 1 }))).toBe(false);
  });

  it("does not treat paused or unchanged clips as an automatic context transition", () => {
    expect(shouldContinueListeningClips(session(), session({ positionMs: 2_000 }))).toBe(false);
    expect(shouldContinueListeningClips(session({ playing: false }), session({ positionMs: 17_000, endMs: 20_000, clipIndex: 1 }))).toBe(false);
  });
});

import { vi } from "vitest";
import { useListeningRecovery } from "./use-listening-recovery";

const controller = vi.hoisted(() => ({ cleanup: undefined as undefined | (() => void) }));
vi.mock("react", () => ({
  useRef: (current: unknown) => ({ current }),
  useState: (value: unknown) => [value, () => undefined],
  useEffect: (effect: () => void | (() => void)) => {
    const cleanup = effect();
    if (cleanup) controller.cleanup = cleanup;
  },
}));

it("stops locally during a pending checkpoint, then seeks once and stops until another click", async () => {
  vi.useFakeTimers();
  try {
    const browser = Object.assign(new EventTarget(), { setInterval, clearInterval, setTimeout, clearTimeout });
    vi.stubGlobal("window", browser);
    vi.stubGlobal("document", new EventTarget());
    vi.stubGlobal("navigator", {});
    const media = Object.assign(new EventTarget(), {
      duration: 30, currentTime: 0, readyState: 1, buffered: { length: 0 }, paused: true,
      pause() { media.paused = true; },
      async play() {
        media.paused = false;
        // A native seek can need another byte range before decoding starts.
        media.dispatchEvent(new Event("waiting"));
        await Promise.resolve();
        media.dispatchEvent(new Event("playing"));
      },
    });
    const commands: string[] = [];
    let expired = false;
    const samples: number[] = [];
    const checkpoint = Promise.withResolvers<void>();
    vi.stubGlobal("fetch", async (_url: string, options: RequestInit) => {
      const { type, positionMs } = JSON.parse(String(options.body));
      commands.push(type);
      if (type === "tick") samples.push(positionMs);
      if (expired && type === "tick") return { ok: false, json: async () => ({ error: "playback_expired" }) };
      if (type === "takeover") return { ok: true, json: async () => ({ playback: session({ positionMs: 18000, endMs: 20000, playing: false, clipIndex: 1 }) }) };
      if (type === "tick" && positionMs === 1500) await checkpoint.promise;
      const playback = session({ positionMs: positionMs ?? 0, playing: type !== "claim",
        ...(positionMs === 4000 ? { clipIndex: 1, positionMs: 17000, endMs: 20000 } : {}),
        ...(positionMs >= 17000 ? { clipIndex: 1, endMs: 20000 } : {}),
        ...(positionMs === 20000 ? { clipIndex: 1, endMs: 20000, phase: "ready", playing: false } : {}),
      });
      return { ok: true, json: async () => ({ playback }) };
    });
    const player = useListeningRecovery({ attemptId: "fixture", enabled: true,
      audioRef: { current: media as unknown as HTMLAudioElement }, durationMs: 30000,
      segmented: true, boundaries: [], onSession() {}, onFinish: async () => undefined });
    await vi.advanceTimersByTimeAsync(0);
    await player.send("segment", { question: 2, withContext: true });
    await player.send("play");
    expect(media.paused).toBe(false);
    expect(commands).toEqual(["claim", "segment", "play"]);
    for (let i = 1; i <= 16; i++) {
      media.currentTime = Math.min(i / 5, 1.5);
      await vi.advanceTimersByTimeAsync(200);
      if (commands.includes("tick")) break;
    }
    expect(commands.at(-1)).toBe("tick");
    media.currentTime = 4;
    media.dispatchEvent(new Event("timeupdate"));
    expect(media.paused).toBe(true);
    checkpoint.resolve();
    await vi.advanceTimersByTimeAsync(250);
    expect(samples[1]).toBeLessThanOrEqual(2200);
    expect(media.paused).toBe(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(media.currentTime).toBe(17);
    expect(media.paused).toBe(false);
    media.currentTime = 20;
    await vi.advanceTimersByTimeAsync(2500);
    expect(media.paused).toBe(true);
    expect(commands.filter(c => c === "play")).toHaveLength(1);
    // A timed-out replay must restore its accepted prompt, never restart context.
    await player.send("segment", { question: 2, positionMs: 17000 });
    await player.send("play", { positionMs: 17000 });
    media.currentTime = 19;
    expired = true;
    await player.sync();
    expect(media.paused).toBe(true);
    await player.recover();
    expect(media.currentTime).toBe(18);
    expect(media.paused).toBe(true);
    expect(commands.at(-1)).toBe("takeover");
  } finally {
    controller.cleanup?.();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
