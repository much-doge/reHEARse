"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "./station-sound.css";

const key = "rehearse.station.sound.v1";
const preferencesChanged = "station-sound-change";
let memory: boolean | undefined;
function enabled() {
  if (memory !== undefined) return memory;
  try { return localStorage.getItem(key) !== "off"; } catch { return true; }
}
function subscribe(refresh: () => void) {
  window.addEventListener(preferencesChanged, refresh);
  return () => window.removeEventListener(preferencesChanged, refresh);
}

// Short interface sounds. Each pulse has a soft attack and a fast decay.
const pulses = {
  select: [[0, 540, 830, .105]],
  remove: [[0, 520, 345, .095]],
  tap: [[0, 365, 455, .085]],
  correct: [[0, 460, 690, .15], [.09, 795, 990, .24]],
  incorrect: [[0, 360, 220, .19], [.17, 295, 470, .21]],
  partial: [[0, 420, 460, .085], [.12, 420, 530, .12]],
  complete: [[0, 450, 860, .16], [.14, 700, 1120, .28]],
} as const;
export type StationCue = keyof typeof pulses;

export function playCue(kind: StationCue) {
  window.dispatchEvent(new CustomEvent("station-cue", { detail: kind }));
}
export function readStation(text: string) {
  window.dispatchEvent(new CustomEvent("station-read", { detail: text }));
}

export function StationSound({ narrationOnly = false }: { narrationOnly?: boolean }) {
  const on = useSyncExternalStore(subscribe, enabled, () => true);
  const audio = useRef<AudioContext | null>(null);
  const [notice, setNotice] = useState("");
  const [prompt, setPrompt] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const speech = window.speechSynthesis;
    let current: SpeechSynthesisUtterance | null = null;
    function unlock() {
      if (narrationOnly || !enabled() || !window.AudioContext) return;
      try {
        const ctx = audio.current ??= new AudioContext();
        if (ctx.state === "suspended") void ctx.resume().catch(() => {});
      } catch { /* Outcome symbols remain available. */ }
    }
    let timer: number | undefined;
    function dismiss() {
      window.clearTimeout(timer);
      setPrompt("");
    }
    function tone(event: Event) {
      const kind: StationCue = (event as CustomEvent).detail;
      if (narrationOnly || document.hidden) return;
      dismiss();
      if (kind === "incorrect" || kind === "partial") {
        setPrompt(kind === "partial" ? "Keep the checked words. You’re close!" : "Use the hint to make your next choice.");
        timer = window.setTimeout(dismiss, 2600);
      }
      if (!enabled() || !Object.hasOwn(pulses, kind)) return;
      unlock();
      const ctx = audio.current;
      if (!ctx || ctx.state === "closed") return;
      for (const [delay, start, end, duration] of pulses[kind]) {
        const at = ctx.currentTime + delay;
        const wave = ctx.createOscillator();
        const volume = ctx.createGain();
        wave.frequency.setValueAtTime(start, at);
        wave.frequency.exponentialRampToValueAtTime(end, at + duration);
        volume.gain.setValueAtTime(.0001, at);
        volume.gain.exponentialRampToValueAtTime(.075, at + .012);
        volume.gain.exponentialRampToValueAtTime(.0001, at + duration);
        wave.connect(volume).connect(ctx.destination);
        wave.start(at);
        wave.stop(at + duration + .01);
      }
    }
    function stop() {
      if (!current) return;
      current = null;
      speech?.cancel();
      setReading(false);
    }
    function speak(event: Event) {
      stop();
      const voice = speech?.getVoices().find(v => v.localService && /^en(-|$)/i.test(v.lang));
      const unavailable = "No English voice available. Check your device’s speech settings.";
      if (!voice || !window.SpeechSynthesisUtterance) return setNotice(unavailable);
      const utterance = new SpeechSynthesisUtterance((event as CustomEvent<string>).detail);
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = .86;
      current = utterance;
      utterance.onend = () => { if (current === utterance) { current = null; setReading(false); } };
      utterance.onerror = () => { if (current === utterance) { stop(); setNotice(unavailable); } };
      setNotice("");
      setReading(true);
      speech.cancel();
      speech.speak(utterance);
    }
    function interact(event: Event) {
      if (!(event.target instanceof Element) || !event.target.closest("button, summary")) return;
      stop();
      setNotice("");
      dismiss();
      unlock();
      const button = event.target.closest("button, summary");
      if (!button?.closest(".studio-lesson") || narrationOnly || button.matches(".station-read, .ls-listen")) return;
      if (button.matches(".ls-token-row button")) playCue(button.getAttribute("aria-pressed") === "true" ? "remove" : "select");
      else playCue("tap");
    }
    document.addEventListener("click", interact, true);
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("station-cue", tone);
    window.addEventListener("station-read", speak);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", interact, true);
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("station-cue", tone);
      window.removeEventListener("station-read", speak);
      stop();
      void audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, [narrationOnly]);
  function toggle() {
    memory = !on;
    try { localStorage.setItem(key, memory ? "on" : "off"); } catch { /* Use this tab only. */ }
    window.dispatchEvent(new Event(preferencesChanged));
    if (memory && !window.AudioContext) setNotice("Sound effects are unavailable on this device.");
    else if (memory) playCue("correct");
    else { void audio.current?.close().catch(() => {}); audio.current = null; }
  }
  return <div className="station-sound">
    {!narrationOnly && <button type="button" aria-pressed={on} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round">
        <path d="M3 9h4l5-5v16l-5-5H3Z" />
        <path d={on ? "M16 8q4 4 0 8M19 5q7 7 0 14" : "m16 9 6 6m0-6-6 6"} />
      </svg>Sound {on ? "on" : "off"}
    </button>}
    {prompt && <dialog open className="station-retry" aria-label="Try again" aria-live="polite">
      <strong>↻ Try again</strong><span>{prompt}</span>
    </dialog>}
    {reading && <button type="button" onClick={()=>window.speechSynthesis.cancel()}>■ Stop reading</button>}
    {notice && <span role="status">{notice}</span>}
  </div>;
}
