import type { StationCue } from "./station-cue";

// Exact frame offsets and lengths in the approved 48 kHz mono audition.
// The gaps isolate resampling at clip boundaries.
export const clips = {
  hover: [0, 2304],
  select: [3264, 5040],
  select2: [9264, 5904],
  select3: [16128, 4416],
  remove: [21504, 4992],
  check: [27456, 3408],
  incorrect: [31824, 16224],
  retry: [49008, 7536],
  partial: [57504, 10608],
  correct: [69072, 11424],
  recovered: [81456, 16656],
  next: [99072, 8256],
  complete: [108288, 48000],
} as const;

const variants = ["select", "select2", "select3"] as const;
export function selectionVariant(previous: number, random: number) {
  return previous < 0 ? 0 : (previous + 1 + Math.floor(random * 2)) % variants.length;
}

export function stationPlayer() {
  let context: AudioContext | undefined;
  let buffer: AudioBuffer | undefined;
  let loading = false;
  let previous = -1;
  const controller = new AbortController();
  const voices = new Map<AudioBufferSourceNode, GainNode>();

  function prepare(activate: boolean) {
    if (controller.signal.aborted || !window.AudioContext) return;
    try {
      const ctx = context ??= new AudioContext({ latencyHint: "interactive" });
      if (activate && ctx.state === "suspended") void ctx.resume().catch(() => {});
      if (loading || buffer) return;
      loading = true;
      void fetch("/gado-gado-v1.wav", {signal: controller.signal})
        .then(response => {
          if (!response.ok) throw Error();
          return response.arrayBuffer();
        })
        .then(bytes => ctx.decodeAudioData(bytes))
        .then(decoded => { if (!controller.signal.aborted) buffer = decoded; })
        .catch(() => { /* Missing audio never blocks a response. */ })
        .finally(() => { loading = false; });
    } catch { /* Device unavailable. */ }
  }

  function fade(source: AudioBufferSourceNode, gain: GainNode) {
    const now = gain.context.currentTime;
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + .005);
    source.stop(now + .005);
    voices.delete(source);
  }

  function stop() {
    voices.forEach((gain, source) => fade(source, gain));
  }

  function play(cue: StationCue) {
    const ctx = context;
    if (!ctx || !buffer || ctx.state !== "running") return;
    if (cue === "hover" && voices.size) return;
    if (cue === "select") previous = selectionVariant(previous, Math.random());
    const key = cue === "select" ? variants[previous] : cue === "tap" ? "hover" : cue;
    if (!Object.hasOwn(clips, key)) return;
    const [offset, length] = clips[key];
    if (cue === "select" || cue === "remove") {
      const oldest = voices.entries().next().value;
      if (oldest && voices.size >= 2) fade(...oldest);
    } else stop();
    const source = ctx.createBufferSource();
    const volume = ctx.createGain();
    volume.gain.value = cue === "tap" ? .85 : 1;
    source.buffer = buffer;
    source.connect(volume).connect(ctx.destination);
    source.onended = () => { voices.delete(source); };
    voices.set(source, volume);
    source.start(0, offset / 48000, length / 48000);
  }

  return { prepare, play, stop, dispose() {
    controller.abort();
    stop();
    void context?.close().catch(() => {});
  }};
}
