"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { PLAYBACK_CONTRACT, type PlaybackCommand, type PlaybackSession } from "@protefl/application/listening-session";

type Inputs = { attemptId: string | undefined; enabled: boolean; audioRef: RefObject<HTMLAudioElement | null>; durationMs: number; segmented: boolean; boundaries: number[]; onSession: (session: PlaybackSession, previous: PlaybackSession | null) => void; onFinish: () => Promise<unknown> };
export function shouldContinueListeningClips(before: PlaybackSession | null, after: PlaybackSession) {
  return !!before && before.phase === "audio" && before.playing && after.phase === "audio" && after.playing &&
    ((before.clipIndex ?? 0) !== (after.clipIndex ?? 0) || before.endMs !== after.endMs);
}
/** One serialized writer per mounted attempt. Network failures preserve the exact request. */
export function useListeningRecovery(input: Inputs) {
  const [session, setSession] = useState<PlaybackSession | null>(null);
  const [sessionAttempt, setSessionAttempt] = useState<string | undefined>();
  const [status, setStatus] = useState("Preparing audio…");
  const [connected, setConnected] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const api = useRef<{ send: (type: PlaybackCommand["type"], extras?: Partial<PlaybackCommand>) => Promise<PlaybackSession | null>; recover: () => Promise<void>; sync: () => Promise<PlaybackSession | null>; owner: string } | null>(null);
  const latest = useRef(input);
  useEffect(() => { latest.current = input; });
  useEffect(() => {
    if (!input.enabled || !input.attemptId) return;
    const audio = input.audioRef.current;
    if (!audio) return;
    const owner = crypto.randomUUID(), attemptId = input.attemptId;
    const storageKey = "ptd:playback:v1:" + attemptId;
    let disposed = false, current: PlaybackSession | null = null;
    let pending: PlaybackCommand | null = null, inFlight = false, allowSeek = false;
    let trustedPosition = 0, sampledAt = performance.now(), lastTick = 0, wanted = false;
    let failed = false, finishSent = false, acceptedAt = performance.now();
    const position = () => Math.max(0, Math.round(audio.currentTime * 1000));
    // A pending network checkpoint must never extend the audible interval.
    let stopTimer: number | undefined;
    const guardClip = () => {
      window.clearTimeout(stopTimer);
      if (disposed || failed || !latest.current.segmented || !current?.playing || current.phase !== "audio" || audio.paused) return;
      const remaining = current.endMs - position();
      if (remaining <= 0) audio.pause();
      else stopTimer = window.setTimeout(guardClip, remaining);
    };
    const journal = () => { try { localStorage.setItem(storageKey, JSON.stringify({ contract: PLAYBACK_CONTRACT, accepted: current, pending, observedPositionMs: trustedPosition })); } catch { /* Server checkpoints remain available. */ } };
    const seek = (ms: number) => {
      trustedPosition = ms; sampledAt = performance.now();
      if (position() === ms) return;
      allowSeek = true; audio.currentTime = ms / 1000;
    };
    const stop = (text: string) => {
      if (disposed) return;
      setSessionAttempt(attemptId);
      failed = true; audio.pause(); wanted = false;
      if (current) { current = { ...current, playing: false }; setSession(current); setRemainingMs(current.remainingMs); }
      setConnected(false); setStatus(text); journal();
    };
    const accept = (next: PlaybackSession, restore: boolean) => {
      if (disposed) return;
      const before = current;
      current = next; setSessionAttempt(attemptId); acceptedAt = performance.now(); setRemainingMs(next.remainingMs); setSession(next); latest.current.onSession(next, before); journal();
      if (restore || shouldContinueListeningClips(before, next) || (!next.playing && Math.abs(position() - next.positionMs) > 1000)) seek(next.positionMs);
      if (!next.playing || (next.phase === "answer" && latest.current.segmented)) audio.pause();
      setConnected(true); failed = false; guardClip();
      if (next.phase === "completed" && !finishSent) { finishSent = true; void latest.current.onFinish(); }
      setStatus(next.phase === "completed" ? "Listening finished" : next.playing ? next.phase === "answer" ? "Answer window" : "Playing" : "Ready to resume question " + next.question);
    };
    const send = async (type: PlaybackCommand["type"], extras: Partial<PlaybackCommand> = {}) => {
      if (disposed || inFlight) return null;
      if (failed && type !== "claim" && type !== "takeover") return null;
      inFlight = true;
      // A slow previous request can bunch two samples together at the server.
      // Bound only new reports, never a retry or the actual media clock. A later
      // tick can report the remaining progress once the server can credit it.
      if (!pending && current?.playing && (type === "tick" || type === "pause") &&
          extras.positionMs !== undefined && (current.phase === "audio" || !latest.current.segmented)) {
        const elapsed = Math.max(0, Math.floor(performance.now() - acceptedAt));
        const ceiling = Math.min(current.endMs, current.positionMs + elapsed + 450);
        extras = { ...extras, positionMs: Math.max(current.positionMs, Math.min(extras.positionMs, ceiling)) };
      }
      const command: PlaybackCommand = pending ?? { contract: PLAYBACK_CONTRACT, requestId: crypto.randomUUID(), owner, revision: current?.revision ?? 0, type, ...extras };
      pending = command; journal();
      try {
        const response = await fetch("/api/test-center/diagnostic/run/" + attemptId + "/playback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command), signal: AbortSignal.timeout(4000) });
        const data = await response.json();
        if (disposed) return null;
        if (!response.ok) {
          pending = null;
          if (data.error === "playback_expired") {
            stop("Audio paused because this tab took too long to save your position. Choose Retry, then resume from the last saved point.");
            return null;
          }
          throw new Error(data.error === "playback_owned" ? "This Listening attempt is open elsewhere. Choose Continue here to resume on this screen." : data.error === "not_found" ? "This attempt is unavailable. Sign in again or contact your teacher." : "Playback needs to reconnect. Your saved answers are safe.");
        }
        pending = null;
        accept(data.playback, command.type === "claim" || command.type === "takeover" || command.type === "segment");
        return data.playback as PlaybackSession;
      } catch (error) {
        stop(error instanceof Error && !["TimeoutError", "TypeError"].includes(error.name) ? error.message : "Connection lost. Your saved answers are safe. Reconnect to resume.");
        return null;
      } finally { inFlight = false; }
    };
    const recover = async () => {
      audio.pause(); wanted = false;
      if (audio.error || !Number.isFinite(audio.duration)) {
        failed = false;
        setStatus("Preparing audio…");
        audio.load();
        return;
      }
      // Resolve a possibly accepted request before claiming. Never replace its UUID.
      if (pending) { failed = false; await send(pending.type); }
      if (pending || disposed) return;
      failed = false; await send("takeover");
    };
    api.current = { send, recover, owner, sync: () => send("tick", { positionMs: position() }) };
    const prepare = async () => {
      if (!Number.isFinite(audio.duration)) return;
      if (Math.abs(audio.duration * 1000 - latest.current.durationMs) > 2000) { stop("Audio could not be verified. Reload or contact your teacher."); return; }
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
        if (saved?.contract === PLAYBACK_CONTRACT && saved.pending?.contract === PLAYBACK_CONTRACT) {
          pending = saved.pending; await send(pending!.type);
        }
      } catch { /* An unavailable or damaged browser journal cannot advance audio. */ }
      if (!pending) await send("claim");
    };
    const sample = () => {
      if (!current || failed || allowSeek || audio.seeking || audio.paused) return;
      const now = performance.now(), observed = position();
      if (observed < trustedPosition - 300 || observed > trustedPosition + now - sampledAt + 700) { seek(trustedPosition); return; }
      trustedPosition = observed; sampledAt = now; journal();
    };
    const seeking = () => { if (!allowSeek) seek(trustedPosition); };
    const seeked = () => { allowSeek = false; sampledAt = performance.now(); };
    const rate = () => { if (audio.playbackRate !== 1) audio.playbackRate = 1; };
    const interruption = () => {
      if (allowSeek) return;
      if (!current?.playing || disposed || failed) return;
      wanted = false; audio.pause(); void send("pause", { positionMs: position(), reason: "interruption" });
      setStatus("Audio interrupted. Resume when ready.");
    };
    // Native seeks emit waiting before the target range can be decoded.
    // Only a stall after playback has actually started is an interruption.
    let starting = false;
    const waiting = () => { if (!starting) interruption(); };
    const startMedia = async () => {
      starting = true;
      try { await audio.play(); }
      catch { if (!disposed && wanted) { allowSeek = false; interruption(); } }
      finally { starting = false; }
    };
    const mediaError = () => stop("Audio could not load. Retry to continue from your saved position.");
    const offline = () => stop("Connection lost. Your saved answers are safe. Reconnect to resume.");
    const hidden = () => { if (document.visibilityState === "hidden") interruption(); };
    const timer = window.setInterval(async () => {
      sample();
      guardClip();
      if (current) setRemainingMs(Math.max(0, current.remainingMs - (current.playing ? performance.now() - acceptedAt : 0)));
      if (!current || failed || disposed || inFlight) return;
      // Native pauses and stalls must not keep answer or playback clocks running.
      if (current.playing && (current.phase === "audio" || (!latest.current.segmented && current.phase === "answer")) && audio.paused && !audio.ended && position() < current.endMs) { wanted = false; await send("pause", { positionMs: position(), reason: "interruption" }); return; }
      if (current.playing && (performance.now() - lastTick >= 1500 || latest.current.boundaries.some(ms => ms > current!.positionMs && ms <= position()) || (current.phase === "audio" && position() >= current.endMs))) {
        lastTick = performance.now();
        const atSegmentEnd = current.phase === "audio" && position() >= current.endMs;
        if (atSegmentEnd) audio.pause();
        const before = current;
        const next = await send("tick", { positionMs: Math.min(position(), current.endMs) });
        if (!next) return;
        if (next.phase === "completed" && !finishSent) { finishSent = true; await latest.current.onFinish(); }
        else if (shouldContinueListeningClips(before, next) && wanted) {
          seek(next.positionMs);
          await startMedia();
        } else if (next.phase === "ready" && before.phase === "answer" && wanted) {
          const running = await send("play");
          if (running?.phase === "audio") { seek(running.positionMs); await startMedia(); }
        }
      }
      if (current?.playing && current.phase === "audio" && position() >= current.endMs) audio.pause();
    }, 200);
    const onEnded = () => { void send("tick", { positionMs: Math.round(latest.current.durationMs) }).then(async next => { if (next?.phase === "completed" && !finishSent) { finishSent = true; await latest.current.onFinish(); } }); };
    audio.addEventListener("playing", guardClip);
    audio.addEventListener("timeupdate", guardClip);
    audio.addEventListener("loadedmetadata", prepare);
    audio.addEventListener("seeking", seeking); audio.addEventListener("seeked", seeked);
    audio.addEventListener("ratechange", rate); audio.addEventListener("waiting", waiting); audio.addEventListener("error", mediaError); audio.addEventListener("ended", onEnded);
    window.addEventListener("offline", offline); window.addEventListener("pagehide", interruption); document.addEventListener("visibilitychange", hidden);
    if (audio.error) mediaError();
    else if (audio.readyState >= 1) void prepare();
    const mediaActions: MediaSessionAction[] = ["seekto", "seekforward", "seekbackward", "previoustrack", "nexttrack"];
    if ("mediaSession" in navigator) for (const action of mediaActions) { try { navigator.mediaSession.setActionHandler(action, () => seek(trustedPosition)); } catch { /* Optional browser capability. */ } }
    // The UI owns intent; OS play cannot start an unacknowledged session.
    if ("mediaSession" in navigator) { try { navigator.mediaSession.setActionHandler("pause", interruption); navigator.mediaSession.setActionHandler("play", () => { audio.pause(); setStatus("Use Resume in the test to continue."); }); } catch { /* Optional browser capability. */ } }
    const original = api.current.send;
    api.current.send = async (type, extras) => {
      if (type === "play") {
        const next = await original("play", extras);
        if (!next) return null;
        wanted = true;
        if (next.phase === "audio" || (!latest.current.segmented && next.phase === "answer")) {
          seek(next.positionMs);
          await startMedia();
        }
        return next;
      }
      if (type === "pause") { wanted = false; audio.pause(); }
      return original(type, { positionMs: position(), ...extras });
    };
    return () => {
      disposed = true; audio.pause(); window.clearInterval(timer); api.current = null;
      window.clearTimeout(stopTimer);
      audio.removeEventListener("playing", guardClip);
      audio.removeEventListener("timeupdate", guardClip);
      audio.removeEventListener("loadedmetadata", prepare); audio.removeEventListener("seeking", seeking); audio.removeEventListener("seeked", seeked); audio.removeEventListener("ratechange", rate); audio.removeEventListener("waiting", waiting); audio.removeEventListener("error", mediaError); audio.removeEventListener("ended", onEnded);
      window.removeEventListener("offline", offline); window.removeEventListener("pagehide", interruption); document.removeEventListener("visibilitychange", hidden);
      if ("mediaSession" in navigator) for (const action of [...mediaActions, "play", "pause"] as MediaSessionAction[]) { try { navigator.mediaSession.setActionHandler(action, null); } catch { /* Optional browser capability. */ } }
    };
    // Mount one controller per attempt/section; callbacks use latest.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input.attemptId, input.enabled]);
  return { session: sessionAttempt === input.attemptId ? session : null, status: sessionAttempt === input.attemptId ? status : "Preparing audio…", connected: connected && sessionAttempt === input.attemptId, remainingMs, owner: () => api.current?.owner, send: (type: PlaybackCommand["type"], extras?: Partial<PlaybackCommand>) => api.current?.send(type, extras), recover: () => api.current?.recover(), sync: () => api.current?.sync() };
}
