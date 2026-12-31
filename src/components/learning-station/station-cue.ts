import { useLayoutEffect, useMemo, useState, type RefObject } from "react";

export type StationCue = "select" | "remove" | "tap" | "check" | "incorrect" | "retry" |
  "partial" | "correct" | "recovered" | "next" | "complete" | "hover";

export function playCue(kind: StationCue) {
  window.dispatchEvent(new CustomEvent("station-cue", { detail: kind }));
}

type Result = "incorrect" | "partial" | "correct";
export function outcomeCue(result: Result, final: boolean, misses: number): StationCue {
  if (result !== "correct") return result;
  return final ? "complete" : misses >= 2 ? "recovered" : "correct";
}

// A response belongs to one foreground visit. Consume its ticket at most once.
export function cueSession() {
  let epoch = 0;
  let queued: StationCue | undefined;
  const misses = new Map<string, number>();
  function cancel() {
    epoch++;
    queued = undefined;
  }
  function begin(item: string, replay: boolean) {
    cancel();
    const ticket = epoch;
    return (result: Result | null, final: boolean) => {
      if (replay || ticket !== epoch) return false;
      epoch++;
      if (result === null) return true;
      const count = misses.get(item) ?? 0;
      queued = outcomeCue(result, final, count);
      if (result === "correct") misses.delete(item);
      else misses.set(item, count + 1);
      return true;
    };
  }
  return {
    begin, cancel,
    next() { cancel(); queued = "next"; },
    take() { const cue = queued; queued = undefined; return cue; },
  };
}

export function useStationCues(root: RefObject<HTMLDivElement | null>, active = true) {
  const [session] = useState(cueSession);
  const { cancel } = session;
  useLayoutEffect(() => {
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      cancel();
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [active, cancel]);
  useLayoutEffect(() => {
    const cue = session.take();
    const element = root.current;
    if (!cue || !active || !element || element.closest("[hidden]") || document.hidden || !document.hasFocus()) return;
    playCue(cue);
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    if (cue === "incorrect" || cue === "partial") {
      element.querySelectorAll('[data-mark="incorrect"]').forEach(word =>
        word.animate?.({ translate: ["0", "2px", "-1px", "0"], offset: [0,.15,.52,1] }, 125));
    }
    if (cue === "next") {
      (element.querySelector(".station-track") ?? element.querySelector(".ls-token-row"))?.animate?.({ opacity: [.65, 1] }, 125);
      return;
    }
    const badge = element.querySelector('[data-feedback="' + (cue === "recovered" ? "correct" : cue) + '"] .station-badge');
    if (cue === "complete") badge?.animate?.({ scale: ["1", "1.16", "1"] }, 285);
    else if (cue !== "incorrect") badge?.animate?.({ scale: ["1.1", "1"] }, cue === "recovered" ? 240 : 165);
  });
  return useMemo(() => ({ cancel,
    begin: (item: string, replay: boolean) => session.begin(item, replay || document.hidden || !document.hasFocus()),
    next: () => session.next(),
  }), [cancel, session]);
}
