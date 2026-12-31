"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import "./station-sound.css";
import { playCue, type StationCue } from "./station-cue";
import { stationPlayer } from "./station-player";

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

export function readStation(text: string) {
  window.dispatchEvent(new CustomEvent("station-read", { detail: text }));
}

export function StationSound({ narrationOnly = false }: { narrationOnly?: boolean }) {
  const on = useSyncExternalStore(subscribe, enabled, () => true);
  const [notice, setNotice] = useState("");
  const [prompt, setPrompt] = useState("");
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const speech = window.speechSynthesis;
    let current: SpeechSynthesisUtterance | null = null;
    const player = stationPlayer();
    function preference() {
      if (!narrationOnly && enabled()) player.prepare(false);
      else player.stop();
    }
    preference();
    window.addEventListener(preferencesChanged, preference);
    function unlock() {
      if (!narrationOnly && enabled()) player.prepare(true);
    }
    let timer: number | undefined;
    function dismiss() {
      window.clearTimeout(timer);
      setPrompt("");
    }
    function tone(event: Event) {
      const kind: StationCue = (event as CustomEvent).detail;
      if (narrationOnly || document.hidden) return;
      if (kind !== "hover") dismiss();
      if (kind === "incorrect" || kind === "partial") {
        setPrompt(kind === "partial" ? "Keep the checked words. You’re close!" : "Use the hint to make your next choice.");
        timer = window.setTimeout(dismiss, 2600);
      }
      if (!enabled() || current || speech?.speaking || !document.hasFocus()) return;
      if (Array.from(document.querySelectorAll<HTMLMediaElement>("audio,video")).some(media => !media.paused && !media.muted)) return;
      player.play(kind);
    }
    function stop() {
      if (!current) return;
      current = null;
      speech?.cancel();
      setReading(false);
    }
    function speak(event: Event) {
      player.stop();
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
    let dwell: number | undefined;
    let lastHover = -Infinity;
    function leave() { window.clearTimeout(dwell); }
    function hover(event: PointerEvent) {
      if (narrationOnly || event.pointerType !== "mouse" || event.buttons || !enabled() ||
          !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const target = event.target instanceof Element && event.target.closest(".studio-lesson .ls-token-row button:enabled");
      if (!target || (event.relatedTarget instanceof Node && target.contains(event.relatedTarget))) return;
      leave();
      dwell = window.setTimeout(() => {
        if (!target.matches(":enabled:hover") || performance.now() - lastHover < 350) return;
        lastHover = performance.now();
        playCue("hover");
      }, 75);
    }
    function interrupt() { leave(); stop(); player.stop(); dismiss(); }
    function switchExample(event: Event) {
      if (event.target instanceof HTMLSelectElement && event.target.closest(".subject-guide")) {
        interrupt();
        setNotice("");
      }
    }
    function interact(event: Event) {
      const button = event.target instanceof Element && event.target.closest("button, summary");
      if (!button || button.matches(":disabled")) return;
      leave();
      if (!button.matches(".ls-token-row button")) stop();
      setNotice("");
      dismiss();
      unlock();
      if (!button.closest(".studio-lesson") || narrationOnly || button.matches(".station-read, .ls-listen")) return;
      const mapped = button.getAttribute("data-station-cue");
      if (mapped === "silent") return;
      if (mapped === "check" || mapped === "retry") playCue(mapped);
      else if (button.matches(".ls-token-row button")) playCue(button.getAttribute("aria-pressed") === "true" ? "remove" : "select");
      else playCue("tap");
    }
    document.addEventListener("change", switchExample, true);
    document.addEventListener("click", interact, true);
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("pointerover", hover);
    document.addEventListener("pointerout", leave);
    document.addEventListener("visibilitychange", interrupt);
    document.addEventListener("play", interrupt, true);
    window.addEventListener("blur", interrupt);
    window.addEventListener("station-cue", tone);
    window.addEventListener("station-read", speak);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("change", switchExample, true);
      document.removeEventListener("click", interact, true);
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
      document.removeEventListener("pointerover", hover);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("visibilitychange", interrupt);
      document.removeEventListener("play", interrupt, true);
      window.removeEventListener("blur", interrupt);
      window.removeEventListener(preferencesChanged, preference);
      leave();
      window.removeEventListener("station-cue", tone);
      window.removeEventListener("station-read", speak);
      stop();
      player.dispose();
    };
  }, [narrationOnly]);
  function toggle() {
    memory = !on;
    try { localStorage.setItem(key, memory ? "on" : "off"); } catch { /* Use this tab only. */ }
    window.dispatchEvent(new Event(preferencesChanged));
    if (memory && !window.AudioContext) setNotice("Sound effects are unavailable on this device.");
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
