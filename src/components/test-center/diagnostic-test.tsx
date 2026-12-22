"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useRouter } from "next/navigation";

import { useListeningRecovery } from "./use-listening-recovery";
import { AskMikoThread } from "./ask-miko-thread";
import type { PlaybackSession } from "@protefl/application/listening-session";

import { serverNowAt } from "./server-clock";
import { listeningContextQuestionsAtPosition, listeningDisplay, listeningPart, listeningQuestionAtPosition, listeningRecoveryPosition, playbackClips, type ListeningTimingQuestion } from "./listening-playback";

type Section = "listening" | "structure" | "reading";
type DeliveryScope = "full" | Section;
type Assignment = { id: string; code: string; version: number; title: string; assignmentTitle: string; listeningMode: "autoplay" | "question_click"; deliveryScope: DeliveryScope; hasAttempt: boolean };
type Timing = {
  audioDurationMs: number;
  pauses: Array<{ question: number; answerWindowStartMs: number; answerWindowEndMs: number; durationMs: number }>;
  questions: Array<{ question: number; groupId: string; groupType: string; questionAudioStartMs: number; spokenQuestionClipStartMs?: number; questionAudioEndMs?: number; sharedEndMs?: number; instructions?: { startMs: number; exampleStartMs?: number; exampleEndMs?: number }; contextStartMs: number; answerWindowStartMs: number; answerWindowEndMs: number }>;
};
type SectionResult = { correct: number; incorrect: number; omitted: number; total: number; converted: [number, number] | null };
type ScoreConversionEvidence = { basis: "source" | "estimated"; source: string };
type ConvertedSectionResult = SectionResult & { conversion?: ScoreConversionEvidence | null };
type ReviewItem = { section: Section; question: number; selected: string | null; correct: boolean };
type Result = { sections: Record<Section, ConvertedSectionResult>; total: { correct: number; incorrect: number; omitted: number; questions: number }; convertedTotal: [number, number] | null; convertedTotalConversion?: ScoreConversionEvidence | null; review: ReviewItem[] };
type SectionRetakeResult = { section: Section; summary: ConvertedSectionResult; review: ReviewItem[]; answers: Record<string, string> };
type SectionRetakeHistory = { id: string; section: Section; number: number; teacherIssuedRestart?: boolean; completedAt: string; result: SectionRetakeResult };
type DiagnosticState = {
  id: string; attemptNumber: number; isPrimary: boolean; status: "in_progress" | "completed";
  scope: "full" | Section; deliveryScope: DeliveryScope; parentAttemptId: string | null; primaryAttemptId?: string; sectionRetakeNumber: number | null;
  currentSection: "listening" | "structure" | "reading" | "completed"; listeningMode: "autoplay" | "question_click";
  listeningStartedAt: string | null; structureStartedAt: string | null; structureDeadlineAt: string | null;
  readingStartedAt: string | null; readingDeadlineAt: string | null; serverTime: string;
  answers: Record<string, string>; heardListeningQuestions: number[]; lastListeningPositionMs: number;
  delivery?: { instructions: Directions; timing: Timing };
  selectedQuestions?: number[] | null; showListeningQuestionText?: boolean;
  teacherIssuedRestart?: boolean; listeningRecoveryPolicy?: string; playbackPauseEnabled?: boolean; playback?: PlaybackSession | null;
  pendingSectionResets?: Array<{ id: string; attemptNumber: number; section: Section; sectionRetakeNumber: number; currentSection: Section; createdAt: string }>;
  result?: Result; effectiveResult?: Result; primaryResult?: Result; sectionAssignmentResult?: SectionRetakeResult; sectionRetakeResult?: SectionRetakeResult; sectionRetakes?: SectionRetakeHistory[];
  unreadAskMikoQuestions?: Array<{ attemptId: string; section: Section; questionNumber: number }>;
};
type Directions = {
  listening: { overview: string; partA: string; partB: string; partC: string };
  structure: { overview: string; time: string; partA: string; partB: string };
  reading: { overview: string; time: string; basis: string };
};
type Props = {
  assignment: Assignment;
  instructions: Directions;
  timing: Timing;
  initial: Record<string, unknown> | null;
  activeAttempts: Array<{
    id: string;
    attemptNumber: number;
    status: "in_progress" | "completed";
    scope: "full" | Section;
    deliveryScope: DeliveryScope;
    parentAttemptId: string | null;
    sectionRetakeNumber: number | null;
    currentSection: "listening" | "structure" | "reading" | "completed";
    createdAt: string;
    completedAt: string | null;
  }>;
  history: Array<{ id: string; attemptNumber: number; status: string; scope: string; deliveryScope: DeliveryScope; createdAt: string; completedAt: string | null; result: { total?: { correct: number; questions: number }; summary?: { correct: number; total: number } } | null }>;
};
type StandardItem = { number: number; prompt: string; options: Record<"A" | "B" | "C" | "D", string>; part?: "A" | "B" | "C" };
type ErrorItem = { number: number; exactTokenSpacing?: boolean; tokens: Array<{ text: string; choice?: "A" | "B" | "C" | "D" }>; options: Record<"A" | "B" | "C" | "D", string> };
type Passage = { id: string; questions: [number, number]; lines: Array<{ text: string; line: number | null; paragraphStart: boolean }> };
type StructuredPayload = { section: Section; part?: "completion" | "errorIdentification"; item: StandardItem | ErrorItem; passage?: Passage };

const labels: Record<Section, string> = { listening: "Listening Comprehension", structure: "Structure and Written Expression", reading: "Reading Comprehension" };

function answerKey(section: Section, question: number) { return section + ":" + question; }
function reviewAttemptIdForQuestion(state: DiagnosticState, section: Section) {
  return [...(state.sectionRetakes ?? [])].reverse().find((retake) => retake.section === section && retake.teacherIssuedRestart)?.id ?? state.id;
}
function formatRemaining(ms: number) {
  const safe = Math.max(0, ms);
  const minutes = Math.floor(safe / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const tenths = Math.floor((safe % 1000) / 100);
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0") + "." + tenths;
}

async function parsePayload<T>(response: Response): Promise<T & { error?: string }> {
  return response.json() as Promise<T & { error?: string }>;
}

export function DiagnosticTest({ assignment, instructions: currentInstructions, timing: currentTiming, initial, activeAttempts, history }: Props) {
  const router = useRouter();
  const initialState = initial as DiagnosticState | null;
  const [state, setState] = useState<DiagnosticState | null>(initialState);
  const { instructions, timing } = state?.delivery ?? { instructions: currentInstructions, timing: currentTiming };
  const counts: Record<Section, number> = { listening: timing.questions.length, structure: 40, reading: 50 };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saveStatus, setSaveStatus] = useState("Saved");
  const [question, setQuestion] = useState(initialState?.playback?.question ?? initialState?.selectedQuestions?.[0] ?? 1);
  const [serverTime, setServerTime] = useState(() => state?.serverTime ?? new Date().toISOString());
  const [now, setNow] = useState(() => new Date(serverTime).getTime());
  const [audioNow, setAudioNow] = useState(initialState?.playback?.positionMs ?? initialState?.lastListeningPositionMs ?? 0);
  const [playing, setPlaying] = useState(false);
  const [finishedFocusedAttempt, setFinishedFocusedAttempt] = useState<string | null>(null);
  const [focusedSequenceRunning, setFocusedSequenceRunning] = useState(false);
  const [focusedSequencePosition, setFocusedSequencePosition] = useState(0);
  const [focusedAnswerQuestion, setFocusedAnswerQuestion] = useState<number | null>(null);
  const [focusedAnswerDeadline, setFocusedAnswerDeadline] = useState<number | null>(null);
  const [focusedPausedAnswerRemaining, setFocusedPausedAnswerRemaining] = useState(0);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<"incorrect" | "all">("incorrect");
  const [activePart, setActivePart] = useState<"A" | "B">("A");
  const audioRef = useRef<HTMLAudioElement>(null);
  const segmentRef = useRef<{ endMs: number; question: number } | null>(null);
  const segmentClipsRef = useRef<Array<{ startMs: number; endMs: number }>>([]);
  const focusedSequenceIndex = useRef(0);
  const focusedAnswerRemaining = useRef(0);
  const focusedAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snappedListeningQuestion = useRef(0);
  const heardRef = useRef(new Set(state?.heardListeningQuestions ?? []));
  const timeoutSent = useRef<string | null>(null);
  const lastResumeWriteAt = useRef(0);
  const recoveryPending = useRef(true);
  const pendingAction = useRef<{ attemptId: string; key: string; requestId: string; action: Record<string, unknown> } | null>(null);
  const clockAnchor = useRef({ server: new Date(serverTime).getTime(), monotonic: 0 });
  const section = state?.currentSection;
  const focusedAutoplay = state?.scope === "listening" && state.listeningMode === "autoplay" && !!state.selectedQuestions?.length;

  const acceptState = useCallback((next: DiagnosticState) => {
    setState(previous => previous?.id === next.id && !next.delivery ? { ...next, delivery: previous.delivery } : next);
    setServerTime(next.serverTime);
    clockAnchor.current = { server: new Date(next.serverTime).getTime(), monotonic: performance.now() };
    heardRef.current = new Set(next.heardListeningQuestions ?? []);
  }, []);

  const refresh = useCallback(async (attemptId: string) => {
    const response = await fetch("/api/test-center/diagnostic/run/" + attemptId, { cache: "no-store" });
    const data = await parsePayload<{ state?: DiagnosticState }>(response);
    if (response.ok && data.state) acceptState(data.state);
    return response.ok ? data.state : undefined;
  }, [acceptState]);

  const act = useCallback(async (action: Record<string, unknown>) => {
    if (!state) return;
    const storageKey = "ptd:pending-action:" + state.id;
    if (pendingAction.current?.attemptId !== state.id) {
      pendingAction.current = null;
      try { const stored = JSON.parse(localStorage.getItem(storageKey) ?? "null"); if (stored?.attemptId === state.id && typeof stored.requestId === "string" && stored.action) pendingAction.current = stored; } catch { /* Optional browser storage. */ }
    }
    if (pendingAction.current && pendingAction.current.key !== JSON.stringify(action)) {
      setMessage("A previous save needs confirmation. Retry that save before making another change."); setSaveStatus("Not saved"); return;
    }
    const pending = pendingAction.current ?? { attemptId: state.id, key: JSON.stringify(action), requestId: crypto.randomUUID(), action };
    pendingAction.current = pending;
    try { localStorage.setItem(storageKey, JSON.stringify(pending)); } catch { /* Keep the in-memory request identity. */ }
    setBusy(true);
    setMessage(""); setSaveStatus("Saving…");
    try {
      const response = await fetch("/api/test-center/diagnostic/run/" + state.id, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pending.action, requestId: pending.requestId }), signal: AbortSignal.timeout(5000),
      });
      const data = await parsePayload<{ state?: DiagnosticState }>(response);
      if (!response.ok || !data.state) {
        if (response.status < 500) { pendingAction.current = null; try { localStorage.removeItem(storageKey); } catch { /* Optional storage. */ } }
        throw new Error(data.error ?? "diagnostic_unavailable");
      }
      pendingAction.current = null; setSaveStatus("Saved");
      try { localStorage.removeItem(storageKey); } catch { /* Optional storage. */ }
      acceptState(data.state);
      return data.state;
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      setSaveStatus("Not saved");
      setMessage(code === "listening_incomplete" ? "Finish the Listening audio sequence before continuing." : "Your change could not be saved. Reconnect and try again.");
      try { await refresh(state.id); } catch { /* Preserve retry identity while disconnected. */ }
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [acceptState, refresh, state]);

  useEffect(() => {
    if (!state?.id) return;
    try {
      const saved = JSON.parse(localStorage.getItem("ptd:pending-action:" + state.id) ?? "null");
      if (saved?.attemptId === state.id && saved.action && typeof saved.requestId === "string") {
        pendingAction.current = saved;
        void fetch("/api/test-center/diagnostic/run/" + state.id, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...saved.action, requestId: saved.requestId }), signal: AbortSignal.timeout(5000),
        }).then(async response => {
          const data = await parsePayload<{ state?: DiagnosticState }>(response);
          if (response.ok && data.state) {
            pendingAction.current = null; localStorage.removeItem("ptd:pending-action:" + state.id);
            acceptState(data.state); setSaveStatus("Saved");
          } else {
            if (response.status < 500) { pendingAction.current = null; localStorage.removeItem("ptd:pending-action:" + state.id); }
            setSaveStatus("Not saved"); setMessage("The previous save could not be confirmed. Check your answer before continuing.");
          }
        }).catch(() => { setSaveStatus("Not saved"); setMessage("A previous save needs confirmation. Reconnect and retry the save."); });
      }
    } catch { /* Recovery also works without browser storage. */ }
    // Reconcile once per attempt, not on every checkpoint/state update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.id]);

  const controlled = !!state?.listeningRecoveryPolicy;
  const recovery = useListeningRecovery({
    attemptId: state?.id, enabled: !!state && section === "listening" && !!state.listeningStartedAt && controlled,
    audioRef, durationMs: timing.audioDurationMs, segmented: !!focusedAutoplay || state?.listeningMode === "question_click", boundaries: timing.questions.flatMap(item => [item.questionAudioStartMs, item.spokenQuestionClipStartMs, item.answerWindowStartMs, item.answerWindowEndMs]).filter((ms): ms is number => typeof ms === "number"),
    onSession: (next, previous) => {
      if (previous?.question !== next.question || next.phase === "answer") {
        setQuestion(next.question);
      }
      setAudioNow(next.positionMs); setPlaying(next.playing);
      setState(prev => prev ? { ...prev, heardListeningQuestions: next.heard, playback: next } : prev);
      heardRef.current = new Set(next.heard);
    },
    onFinish: () => act({ type: "finish_section" }),
  });

  async function createAttempt(action: "start" | "retake" | "retake_section", retakeSection?: Section, parentAttemptId?: string) {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/test-center/diagnostic/attempt/" + assignment.code, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "retake_section" ? { action, section: retakeSection, sourceAttemptId: parentAttemptId, assignmentId: assignment.id } : { action, assignmentId: assignment.id }),
      });
      const data = await parsePayload<{ attemptId?: string }>(response);
      if (!response.ok || !data.attemptId) throw new Error(data.error ?? "attempt_unavailable");
      recoveryPending.current = true;
      const opened = await refresh(data.attemptId);
      setQuestion(opened?.selectedQuestions?.[0] ?? 1); setReviewOpen(false);
      if (focusedAdvanceTimer.current) clearTimeout(focusedAdvanceTimer.current);
      focusedSequenceIndex.current = 0; focusedAnswerRemaining.current = 0;
      setFocusedSequenceRunning(false); setFocusedSequencePosition(0); setFocusedAnswerQuestion(null); setFocusedAnswerDeadline(null); setFocusedPausedAnswerRemaining(0);
    } catch (error) {
      setMessage(error instanceof Error && error.message === "no_missed_questions"
        ? "There are no missed questions in this section to retry."
        : error instanceof Error && error.message === "assignment_scope_conflict"
          ? "This assignment has an older attempt recorded under a different section scope. Ask your teacher for a fresh access code; the earlier attempt remains preserved in history."
          : "The diagnostic could not be opened. Check your assignment and try again.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    clockAnchor.current = { server: new Date(serverTime).getTime(), monotonic: performance.now() };
    const timer = window.setInterval(() => setNow(serverNowAt(serverTime, clockAnchor.current.monotonic, performance.now())), 100);
    return () => window.clearInterval(timer);
  }, [serverTime]);


  useEffect(() => {
    if (section === "listening") document.querySelector(".ptd-question-content")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [question, section]);

  useEffect(() => {
    if (!playing || !audioRef.current) return;
    const timer = window.setInterval(() => {
      const element = audioRef.current;
      if (element) setAudioNow(element.currentTime * 1000);
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => () => {
    if (focusedAdvanceTimer.current) clearTimeout(focusedAdvanceTimer.current);
  }, []);

  const deadline = section === "structure" ? state?.structureDeadlineAt : section === "reading" ? state?.readingDeadlineAt : null;
  const remaining = deadline ? Math.max(0, new Date(deadline).getTime() - now) : null;

  useEffect(() => {
    if (!state || state.status !== "in_progress" || remaining !== 0 || !deadline) return;
    const key = state.currentSection + ":" + deadline;
    if (timeoutSent.current === key) return;
    timeoutSent.current = key;
    const timer = window.setTimeout(() => {
      if (state.currentSection === "structure") void act({ type: "finish_section" });
      else if (state.currentSection === "reading") void act({ type: "submit" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [act, deadline, remaining, state]);

  const activeListeningWindow = useMemo(
    () => timing.pauses.find((pause) => audioNow >= pause.answerWindowStartMs && audioNow < pause.answerWindowEndMs),
    [audioNow, timing.pauses],
  );
  const selectedListeningTiming = useMemo(() => {
    const selected = state?.selectedQuestions?.length ? new Set(state.selectedQuestions) : null;
    return timing.questions.filter(item => !selected || selected.has(item.question));
  }, [state, timing.questions]);
  const listeningScreen = useMemo(() => {
    if (focusedAutoplay && state && (controlled ? recovery.session?.phase === "completed" : finishedFocusedAttempt === state.id)) {
      return listeningDisplay(timing.questions, audioNow, state.selectedQuestions?.at(-1));
    }
    const firstSelectedQuestion = state?.selectedQuestions?.[0] ?? 1;
    if (state?.listeningMode === "question_click" && audioNow === 0) {
      const item = timing.questions.find(candidate => candidate.question === question) ?? timing.questions.find(candidate => candidate.question === firstSelectedQuestion);
      if (item) return { kind: "question" as const, part: listeningPart(item as ListeningTimingQuestion), question: item.question };
    }
    const display = listeningDisplay(timing.questions as ListeningTimingQuestion[], audioNow);
    if (state?.listeningMode === "question_click" && controlled && recovery.session?.phase === "ready") {
      const item = timing.questions.find(candidate => candidate.question === question);
      if (item) return { kind: "question" as const, part: listeningPart(item as ListeningTimingQuestion), question: item.question };
    }
    const firstSelected = selectedListeningTiming[0];
    if (focusedAutoplay && firstSelected && audioNow < firstSelected.contextStartMs) {
      return { kind: "directions" as const, part: listeningPart(firstSelected as ListeningTimingQuestion), question: null };
    }
    if (!state?.selectedQuestions?.length || display.question === null || state.selectedQuestions.includes(display.question)) return display;
    if (firstSelected && audioNow < firstSelected.contextStartMs) return { kind: "directions" as const, part: listeningPart(firstSelected as ListeningTimingQuestion), question: null };
    const current = timing.questions.find(item => item.question === display.question);
    const replacement = current && selectedListeningTiming.find(item => item.groupId === current.groupId && item.question >= current.question);
    return replacement ? { ...display, kind: "context" as const, question: replacement.question } : { ...display, kind: "transition" as const, question: null };
  }, [audioNow, controlled, finishedFocusedAttempt, focusedAutoplay, question, recovery.session, selectedListeningTiming, state, timing.questions]);
  const listeningPartText = listeningScreen.part === "A" ? instructions.listening.partA : listeningScreen.part === "B" ? instructions.listening.partB : instructions.listening.partC;
  const passedListeningQuestion = useMemo(
    () => timing.pauses.reduce((last, pause) => audioNow >= pause.answerWindowEndMs ? pause.question : last, 0),
    [audioNow, timing.pauses],
  );
  const focusedWindowRemaining = focusedAnswerDeadline ? Math.max(0, focusedAnswerDeadline - now) : focusedAnswerQuestion ? focusedPausedAnswerRemaining : 0;
  const canAnswerListening = controlled
    ? recovery.connected && !!recovery.session && (state?.listeningMode === "question_click" ? recovery.session.heard.includes(question) : recovery.session.playing && recovery.session.phase === "answer" && recovery.session.question === question && recovery.remainingMs > 0 && !recovery.session.closed.includes(question))
    : state?.listeningMode === "autoplay"
    ? focusedAutoplay
      ? focusedAnswerQuestion === question && focusedWindowRemaining > 0
      : activeListeningWindow?.question === question && !!activeListeningWindow && activeListeningWindow.answerWindowEndMs > audioNow
    : !!state?.heardListeningQuestions.includes(question);

  async function beginSection() {
    await act({ type: "begin_section" });
    setQuestion(state?.selectedQuestions?.[0] ?? 1);
    if (audioRef.current && state?.currentSection === "listening" && state.lastListeningPositionMs > 0)
      audioRef.current.currentTime = state.lastListeningPositionMs / 1000;
  }

  function listeningResumeKey(attemptId: string) {
    return "ptd:listening-resume:" + attemptId;
  }

  function persistListeningPosition() {
    const audio = audioRef.current;
    if (!audio || state?.currentSection !== "listening" || state.listeningMode !== "autoplay" || !Number.isFinite(audio.currentTime) || audio.currentTime <= 0) return;
    const nowMs = Date.now();
    if (nowMs - lastResumeWriteAt.current < 750) return;
    lastResumeWriteAt.current = nowMs;
    try { localStorage.setItem(listeningResumeKey(state.id), String(Math.round(audio.currentTime * 1000))); } catch { /* browser storage can be unavailable */ }
  }

  function restoreListeningPosition(next: DiagnosticState) {
    const audio = audioRef.current;
    if (next.listeningRecoveryPolicy) return;
    if (!audio || next.currentSection !== "listening" || next.listeningMode !== "autoplay") return;
    let localPosition = 0;
    try { localPosition = Number(localStorage.getItem(listeningResumeKey(next.id)) ?? 0); } catch { /* browser storage can be unavailable */ }
    const positionMs = Math.max(Number(next.lastListeningPositionMs ?? 0), Number.isFinite(localPosition) ? localPosition : 0);
    if (positionMs <= 0) {
      recoveryPending.current = false;
      return;
    }
    const recovering = recoveryPending.current;
    const targetMs = recovering
      ? listeningRecoveryPosition(timing.questions as ListeningTimingQuestion[], positionMs)
      : positionMs;
    recoveryPending.current = false;
    const currentMs = Math.round(audio.currentTime * 1000);
    if (recovering ? Math.abs(currentMs - targetMs) < 500 : currentMs > targetMs - 1_500) return;
    audio.currentTime = targetMs / 1000;
    setAudioNow(targetMs);
    setQuestion(listeningQuestionAtPosition(timing.questions, targetMs, next.selectedQuestions) ?? listeningContextQuestionsAtPosition(timing.questions, targetMs, next.selectedQuestions)[0] ?? next.selectedQuestions?.[0] ?? 1);
  }

  // Deadlines are server-owned. Re-sync when a tab is restored so a throttled
  // background timer can never pause Structure or Reading time on the client.
  useEffect(() => {
    if (!state?.id || state.listeningRecoveryPolicy) return;
    const sync = async () => {
      if (document.visibilityState !== "visible") {
        persistListeningPosition();
        recoveryPending.current = true;
        return;
      }
      const restored = await refresh(state.id);
      if (restored) restoreListeningPosition(restored);
    };
    const markPageRecovery = () => {
      persistListeningPosition();
      recoveryPending.current = true;
    };
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
    window.addEventListener("pagehide", markPageRecovery);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("pagehide", markPageRecovery);
    };
    // Keep one visibility listener per attempt; the callbacks read the latest refs/state when invoked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh, state?.id]);

  async function openAttempt(attemptId: string) {
    recoveryPending.current = true;
    const opened = await refresh(attemptId);
    setQuestion(opened?.selectedQuestions?.[0] ?? 1);
    setReviewOpen(false);
  }

  async function chooseAnswer(name: Section, number: number, choice: string) {
    if (!state || busy) return;
    if (controlled && name === "listening") {
      if (!recovery.connected || !await recovery.sync()) return;
    }
    const saved = await act({ type: "answer", section: name, question: number, choice, ...(controlled && name === "listening" ? { playbackOwner: recovery.owner() } : {}) });
    if (saved && name === "listening" && state.listeningMode === "question_click") {
      const eligible = state.selectedQuestions?.length ? state.selectedQuestions : Array.from({ length: counts.listening }, (_, index) => index + 1);
      const next = eligible[eligible.indexOf(number) + 1];
      if (next) setQuestion(next);
    }
  }

  async function reportAudio(number: number, positionMs: number) {
    if (heardRef.current.has(number)) return true;
    heardRef.current.add(number);
    const saved = await act({ type: "audio_played", question: number, positionMs });
    if (!saved) heardRef.current.delete(number);
    return !!saved;
  }

  async function finishListening() {
    await act({ type: "audio_played", question: counts.listening, positionMs: timing.audioDurationMs });
    await act({ type: "finish_section" });
    setQuestion(1);
  }

  function onAutoplayTime() {
    const element = audioRef.current;
    if (!element) return;
    const current = Math.round(element.currentTime * 1000);
    setAudioNow(current);
    const contextQuestions = listeningContextQuestionsAtPosition(timing.questions as ListeningTimingQuestion[], current, state?.selectedQuestions);
    const activeQuestion = listeningQuestionAtPosition(timing.questions as ListeningTimingQuestion[], current, state?.selectedQuestions);
    const displayQuestion = contextQuestions[0] ?? activeQuestion;
    if (displayQuestion && snappedListeningQuestion.current !== displayQuestion) {
      snappedListeningQuestion.current = displayQuestion;
      setQuestion(displayQuestion);
    }
    persistListeningPosition();
    const answerWindow = timing.pauses.find((pause) => current >= pause.answerWindowStartMs && current < pause.answerWindowEndMs);
    if (answerWindow) void reportAudio(answerWindow.question, answerWindow.answerWindowStartMs);
  }

  async function playRange(startMs: number, endMs: number, forQuestion: number) {
    const audio = audioRef.current;
    if (!audio) return;
    segmentRef.current = { endMs, question: forQuestion };
    if (audio.readyState < 1) await new Promise<void>((resolve) => audio.addEventListener("loadedmetadata", () => resolve(), { once: true }));
    audio.currentTime = startMs / 1000;
    await audio.play();
    setPlaying(true);
  }

  async function playClipSequence(clips: Array<{ startMs: number; endMs: number }>, forQuestion: number) {
    const audio = audioRef.current;
    if (!audio || clips.length === 0) return;
    segmentClipsRef.current = clips.slice(1);
    await playRange(clips[0].startMs, clips[0].endMs, forQuestion);
  }

  function focusedQuestions() {
    return state?.selectedQuestions?.length ? state.selectedQuestions : [];
  }

  async function completeFocusedAutoplay() {
    setFinishedFocusedAttempt(state?.id ?? null);
    setFocusedSequenceRunning(false); setFocusedAnswerQuestion(null); setFocusedAnswerDeadline(null);
    focusedAnswerRemaining.current = 0;
    setFocusedPausedAnswerRemaining(0);
    await act({ type: "finish_section" });
  }

  async function playFocusedQuestion(index: number) {
    const sequence = focusedQuestions();
    const number = sequence[index];
    const segment = number ? timing.questions.find((item) => item.question === number) : null;
    if (!segment) { await completeFocusedAutoplay(); return; }
    focusedSequenceIndex.current = index;
    setFocusedSequencePosition(index);
    setQuestion(number); setFocusedAnswerQuestion(null); setFocusedAnswerDeadline(null);
    const previous = index > 0 ? timing.questions.find(item => item.question === sequence[index - 1]) : null;
    const firstSelectedInGroup = !previous || previous.groupId !== segment.groupId;
    try {
      const clips = playbackClips(timing.questions as ListeningTimingQuestion[], segment as ListeningTimingQuestion, segment.groupType !== "question" && firstSelectedInGroup);
      await playClipSequence(clips, number);
      setFocusedSequenceRunning(true);
    } catch {
      setFocusedSequenceRunning(false);
      setMessage("This question's audio timing is unavailable. Choose another question or contact your teacher.");
    }
  }

  function scheduleFocusedAdvance(durationMs: number) {
    if (focusedAdvanceTimer.current) clearTimeout(focusedAdvanceTimer.current);
    focusedAnswerRemaining.current = durationMs;
    setFocusedPausedAnswerRemaining(durationMs);
    setFocusedAnswerDeadline(now + durationMs);
    focusedAdvanceTimer.current = setTimeout(() => {
      focusedAdvanceTimer.current = null;
      setFocusedAnswerQuestion(null); setFocusedAnswerDeadline(null);
      focusedAnswerRemaining.current = 0;
      setFocusedPausedAnswerRemaining(0);
      const nextIndex = focusedSequenceIndex.current + 1;
      if (nextIndex >= focusedQuestions().length) void completeFocusedAutoplay();
      else void playFocusedQuestion(nextIndex);
    }, durationMs);
  }

  async function openFocusedAnswerWindow(number: number) {
    const segment = timing.questions.find((item) => item.question === number);
    if (!segment) return;
    const saved = await reportAudio(number, segment.answerWindowStartMs);
    if (!saved) { setFocusedSequenceRunning(false); return; }
    setQuestion(number); setFocusedAnswerQuestion(number);
    const duration = Math.max(0, segment.answerWindowEndMs - segment.answerWindowStartMs);
    scheduleFocusedAdvance(duration);
  }

  function finishFocusedAudioSegment() {
    const segment = segmentRef.current;
    if (!segment) return;
    segmentRef.current = null;
    audioRef.current?.pause(); setPlaying(false);
    void openFocusedAnswerWindow(segment.question);
  }

  function onFocusedAutoplayTime() {
    const audio = audioRef.current;
    const segment = segmentRef.current;
    if (!audio || !segment) return;
    const position = audio.currentTime * 1000;
    setAudioNow(position);
    if (position >= segment.endMs) {
      const nextClip = segmentClipsRef.current.shift();
      if (nextClip) {
        audio.currentTime = nextClip.startMs / 1000;
        segmentRef.current = { endMs: nextClip.endMs, question: segment.question };
      } else finishFocusedAudioSegment();
    }
  }

  function toggleFocusedAutoplay() {
    if (focusedSequenceRunning) {
      if (focusedAnswerQuestion !== null) {
        if (focusedAdvanceTimer.current) clearTimeout(focusedAdvanceTimer.current);
        focusedAdvanceTimer.current = null;
        focusedAnswerRemaining.current = Math.max(0, (focusedAnswerDeadline ?? now) - now);
        setFocusedPausedAnswerRemaining(focusedAnswerRemaining.current);
        setFocusedAnswerDeadline(null);
      } else audioRef.current?.pause();
      setFocusedSequenceRunning(false);
      return;
    }
    setFocusedSequenceRunning(true);
    if (focusedAnswerQuestion !== null) {
      scheduleFocusedAdvance(focusedAnswerRemaining.current);
      return;
    }
    if (segmentRef.current && audioRef.current) { void audioRef.current.play(); return; }
    const sequence = focusedQuestions();
    const firstUnanswered = sequence.findIndex((number) => !state?.answers[answerKey("listening", number)]);
    void playFocusedQuestion(firstUnanswered >= 0 ? firstUnanswered : 0);
  }

  async function playQuestionAudio(withContext: boolean) {
    if (controlled) {
      const saved = await recovery.send("segment", { question, withContext });
      if (saved) await recovery.send("play");
      return;
    }
    const segment = timing.questions.find((item) => item.question === question);
    if (!segment) return;
    try {
      const clips = playbackClips(timing.questions as ListeningTimingQuestion[], segment as ListeningTimingQuestion, withContext);
      await playClipSequence(clips, question);
    } catch {
      setMessage("This question's audio timing is unavailable. Choose another question or contact your teacher.");
    }
  }

  function onSegmentTime() {
    const audio = audioRef.current;
    const segment = segmentRef.current;
    if (!audio || !segment) return;
    const position = audio.currentTime * 1000;
    setAudioNow(position);
    if (position >= segment.endMs) {
      const nextClip = segmentClipsRef.current.shift();
      if (nextClip) {
        audio.currentTime = nextClip.startMs / 1000;
        segmentRef.current = { endMs: nextClip.endMs, question: segment.question };
      } else {
        audio.pause(); setPlaying(false); segmentRef.current = null;
        void reportAudio(segment.question, segment.endMs);
      }
    }
  }

  function listeningContextQuestions() {
    if (section !== "listening") return [];
    return listeningContextQuestionsAtPosition(timing.questions as ListeningTimingQuestion[], audioNow, state?.selectedQuestions);
  }

  const sectionInstruction = section === "listening" ? instructions.listening : section === "structure" ? instructions.structure : section === "reading" ? instructions.reading : null;
  const sectionStarted = section === "listening" ? !!state?.listeningStartedAt : section === "structure" ? !!state?.structureStartedAt : section === "reading" ? !!state?.readingStartedAt : false;

  function renderQuestionPanel(name: Section) {
    const allNumbers = Array.from({ length: counts[name] }, (_, i) => i + 1);
    const numbers = state?.scope === name && state.selectedQuestions?.length ? state.selectedQuestions : allNumbers;
    const answers = state?.answers ?? {};
    const panelQuestion = question;
    const answerDisabled = busy || (name === "listening" ? !canAnswerListening : remaining === 0);
    const contextQuestions = name === "listening" ? listeningContextQuestions() : [];
    return <div className="ptd-workspace">
      <section className="ptd-question-content">
        {listeningScreen.kind === "context" && contextQuestions.length > 0 ? <section className="ptd-listening-context-preview" aria-label="Questions in this conversation or talk">
          <header><span>LISTENING CONTEXT</span><strong>Review the questions while the recording plays</strong></header>
          <div>{contextQuestions.map((number) => <StructuredQuestionCard key={number} attemptId={state!.id} section="listening" question={number} selected={answers[answerKey("listening", number)]} disabled={true} onChoose={() => undefined} />)}</div>
        </section> : <StructuredQuestionCard attemptId={state!.id} section={name} question={panelQuestion} selected={answers[answerKey(name, panelQuestion)]} disabled={answerDisabled} onChoose={(choice) => void chooseAnswer(name, panelQuestion, choice)} />}
      </section>
      <aside className="ptd-answer-panel">
        <div className="ptd-current-question"><span>{listeningScreen.kind === "context" && name === "listening" ? "CONTEXT" : "QUESTION"}</span>{listeningScreen.kind !== "context" || name !== "listening" ? <><strong>{String(panelQuestion).padStart(2, "0")}</strong><small>of {counts[name]}</small></> : <strong>{listeningScreen.part}</strong>}</div>
        {name === "listening" && state?.listeningMode === "question_click" && <div className="ptd-audio-controls">
          <button onClick={() => void playQuestionAudio(false)} disabled={busy || playing || (controlled && (!recovery.connected || !!recovery.session?.playing))}>Play this question</button>
          {timing.questions[question - 1]?.groupType !== "question" && <button className="ptd-subtle-button" onClick={() => void playQuestionAudio(true)} disabled={busy || playing || (controlled && (!recovery.connected || !!recovery.session?.playing))}>Play conversation or talk + question</button>}
        </div>}
        {name === "listening" && state?.listeningMode === "autoplay" && <div className="ptd-audio-window">
          {controlled ? recovery.session?.phase === "answer" && recovery.session.question === question ? <>Answer window · <strong>{(recovery.remainingMs / 1000).toFixed(1)}s</strong></> : "Listen for the selected question" : focusedAutoplay
            ? focusedAnswerQuestion === question && focusedAnswerDeadline
              ? <>Answer window · <strong>{(focusedWindowRemaining / 1000).toFixed(1)}s</strong></>
              : "Listen for the selected question"
            : activeListeningWindow
              ? <>Answer window · <strong>{Math.max(0, (activeListeningWindow.answerWindowEndMs - audioNow) / 1000).toFixed(1)}s</strong></>
              : "Listen for the next question"}
        </div>}
        <div className="ptd-question-grid-wrap">{name === "structure" && <div className="ptd-part-tabs"><button className={activePart === "A" ? "active" : ""} disabled={!numbers.some((n) => n <= 15)} onClick={() => { const first = numbers.find((n) => n <= 15); if (first) { setActivePart("A"); setQuestion(first); } }}>Part A · Questions 1–15</button><button className={activePart === "B" ? "active" : ""} disabled={!numbers.some((n) => n >= 16)} onClick={() => { const first = numbers.find((n) => n >= 16); if (first) { setActivePart("B"); setQuestion(first); } }}>Part B · Questions 16–40</button></div>}<strong>Question navigator</strong><div className="ptd-question-grid">{numbers.filter((number) => name !== "structure" || (activePart === "A" ? number <= 15 : number >= 16)).map((number) => {
          const answered = !!answers[answerKey(name, number)];
          const heard = name === "listening" && state?.heardListeningQuestions.includes(number);
          const locked = name === "listening" && (state?.listeningMode === "autoplay" ? focusedAutoplay ? heard : number <= passedListeningQuestion : answered);
          return <button key={number} disabled={locked} className={[number === question ? "current" : "", answered ? "answered" : "", heard ? "heard" : ""].filter(Boolean).join(" ")} aria-label={"Question " + number + (answered ? ", answered" : ", unanswered")} onClick={() => setQuestion(number)}>{number}</button>;
        })}</div>
          <div className="ptd-grid-key"><span>Answered</span><span>Unanswered</span>{name === "listening" && <span>Audio heard</span>}</div>
        </div>
      </aside>
    </div>;
  }

  if (!state) {
    const assignedSections = assignment.deliveryScope === "full" ? (["listening", "structure", "reading"] as Section[]) : [assignment.deliveryScope];
    return <><section className="ptd-welcome">
    <p className="ptd-kicker">{assignment.deliveryScope === "full" ? "FULL TOEFL ITP DIAGNOSTIC" : `${labels[assignment.deliveryScope].toUpperCase()} · ASSIGNED SECTION`}</p><h1>{assignment.assignmentTitle}</h1><p className="ptd-lead">{assignment.title}</p>
    <p className="ptd-lead">{assignment.deliveryScope === "full" ? "Work through all three sections in order. Your answers are saved as you go, and the complete result appears after you submit the Reading section." : `Complete the assigned ${labels[assignment.deliveryScope]} section. Your result, answer review, and a focused retry of missed questions will be available when you finish.`}</p>
    <div className="ptd-section-cards">
      {assignedSections.includes("listening") && <article><span>01</span><h2>Listening</h2><p>{counts.listening} questions · follows the complete audio sequence</p><small>{assignment.listeningMode === "autoplay" ? "Autoplay with answer pauses" : "Play each question when ready"}</small></article>}
      {assignedSections.includes("structure") && <article><span>02</span><h2>Structure and Written Expression</h2><p>40 questions · 25 minutes</p><small>Complete sentences, then identify underlined errors</small></article>}
      {assignedSections.includes("reading") && <article><span>03</span><h2>Reading</h2><p>50 questions · 55 minutes</p><small>Five passages with preserved line references</small></article>}
    </div>
    {activeAttempts.length > 0 && <section className="ptd-active-attempts" aria-label="Active section work"><p className="ptd-kicker">WORK IN PROGRESS</p><h2>{activeAttempts.length === 1 ? "Continue your assigned work" : "Choose what to continue"}</h2><p>{activeAttempts.length === 1 ? "Your saved attempt opens at the section where you stopped." : "Your teacher has assigned more than one section reset. Open one section at a time; each attempt remains saved separately."}</p><div>{activeAttempts.map((attempt) => <button className="ptd-secondary" key={attempt.id} onClick={() => void openAttempt(attempt.id)}><strong>{attempt.scope === "full" ? "Full diagnostic" : labels[attempt.scope]}{attempt.sectionRetakeNumber ? ` · Reset ${attempt.sectionRetakeNumber}` : ""}</strong><span>Question flow: {attempt.currentSection === "completed" ? "Review" : labels[attempt.currentSection as Section] ?? attempt.currentSection}</span></button>)}</div></section>}
    {message && <p className="ptd-error" role="alert">{message}</p>}
    {activeAttempts.length === 0 && <button className="ptd-primary" disabled={busy} onClick={() => void createAttempt("start")}>{busy ? "Opening…" : assignment.deliveryScope === "full" ? "Begin diagnostic" : `Begin ${labels[assignment.deliveryScope]}`}</button>}
  </section>{history.length > 0 && <section className="ptd-history"><p className="ptd-kicker">YOUR RECORD</p><h2>Previous attempts</h2>{history.map((attempt) => <article key={attempt.id}><div><strong>Attempt {attempt.attemptNumber}</strong><span>{attempt.status === "completed" ? "Completed" : "In progress"} · {new Date(attempt.createdAt).toLocaleDateString()}</span></div><span>{attempt.result?.total ? `${attempt.result.total.correct}/${attempt.result.total.questions} correct` : attempt.result?.summary ? `${attempt.result.summary.correct}/${attempt.result.summary.total} correct` : "Not completed"}</span><button className="ptd-secondary" onClick={() => void refresh(attempt.id)}>Open record</button></article>)}</section>}</>;
  }

  if (state.status === "completed" && state.scope === "full" && state.deliveryScope !== "full" && state.sectionAssignmentResult) return <><SectionRetakeResults
    state={state}
    result={state.sectionAssignmentResult}
    standalone
    busy={busy}
    onAgain={() => void createAttempt("retake_section", state.deliveryScope as Section, state.id)}
    onBack={() => router.push("/test-center")}
  /><AttemptHistoryPanel history={history} currentId={state.id} onOpen={(id) => void openAttempt(id)} /></>;

  if (state.status === "completed" && state.scope !== "full" && state.sectionRetakeResult) return <><SectionRetakeResults
    state={state}
    result={state.sectionRetakeResult}
    busy={busy}
    onAgain={() => void createAttempt("retake_section", state.scope as Section, state.id)}
    onBack={() => { if (state.parentAttemptId) { void refresh(state.parentAttemptId); setQuestion(1); setReviewOpen(false); } }}
  /><AttemptHistoryPanel history={history} currentId={state.id} onOpen={(id) => void openAttempt(id)} /></>;

  if (state.status === "completed" && state.result) return <DiagnosticResults
    state={state}
    busy={busy}
    reviewOpen={reviewOpen}
    setReviewOpen={setReviewOpen}
    reviewFilter={reviewFilter}
    setReviewFilter={setReviewFilter}
    onSectionRetake={(name) => void createAttempt("retake_section", name, state.id)}
    history={history}
    onOpenAttempt={(id) => { void openAttempt(id); setReviewOpen(false); }}
  />;

  if (section && section !== "completed" && !sectionStarted && sectionInstruction) return <section className="ptd-section-intro">
    <p className="ptd-kicker">{state.scope !== "full" ? state.teacherIssuedRestart ? `TEACHER-ISSUED SECTION RESET ${state.sectionRetakeNumber}` : `SECTION RETAKE ${state.sectionRetakeNumber}` : state.deliveryScope === "full" ? `SECTION ${section === "listening" ? "1" : section === "structure" ? "2" : "3"}` : "ASSIGNED SECTION"} · {labels[section]}</p>
    <h1>{section === "listening" ? "Listen carefully and answer as you go." : section === "structure" ? "Read the directions, then begin when ready." : "Read each passage and answer its questions."}</h1>
    {section === "listening" ? <div className="ptd-directions">
      <p>{instructions.listening.overview}</p>{(state.scope === "listening" && state.selectedQuestions?.length ? [...new Set(state.selectedQuestions.map(number => { const item = timing.questions.find(candidate => candidate.question === number); return item ? listeningPart(item as ListeningTimingQuestion) : null; }).filter((part): part is "A" | "B" | "C" => !!part))] : [...new Set(timing.questions.map(item => listeningPart(item as ListeningTimingQuestion)))]).map((part) => <article key={part}><span>PART {part}</span><p>{part === "A" ? instructions.listening.partA : part === "B" ? instructions.listening.partB : instructions.listening.partC}</p></article>)}
    </div> : section === "structure" ? <div className="ptd-directions">
      <p>{instructions.structure.overview}</p><article><span>PART A · QUESTIONS 1–15 · {instructions.structure.time}</span><p>{instructions.structure.partA}</p></article>
      <article><span>PART B · QUESTIONS 16–40</span><p>{instructions.structure.partB}</p></article>
    </div> : <div className="ptd-directions">
      <article><span>55 MINUTES</span><p>{instructions.reading.time}</p></article><p>{instructions.reading.overview}</p><p>{instructions.reading.basis}</p>
    </div>}
    {message && <p className="ptd-error" role="alert">{message}</p>}
    <button className="ptd-primary" disabled={busy} onClick={() => void beginSection()}>{busy ? "Saving…" : "Begin " + labels[section]}</button>
  </section>;

  if (section === "listening") return <section className="ptd-test-section">
    <div className="ptd-section-bar"><div><p className="ptd-kicker">{state.scope !== "full" ? `LISTENING RETAKE ${state.sectionRetakeNumber}` : state.deliveryScope === "full" ? "SECTION 1 OF 3" : "ASSIGNED SECTION"}</p><h1>Listening Comprehension</h1></div><span className="ptd-mode-pill">{state.listeningMode === "autoplay" ? "Autoplay" : "Question-by-question audio"}</span></div>
    <AttemptHistoryPanel history={history} currentId={state.id} onOpen={(id) => void openAttempt(id)} />
    <audio ref={audioRef} src={"/api/test-center/diagnostic/run/" + state.id + "/audio"} preload="auto" onTimeUpdate={controlled ? () => { const position = (audioRef.current?.currentTime ?? 0) * 1000; setAudioNow(position); } : focusedAutoplay ? onFocusedAutoplayTime : state.listeningMode === "autoplay" ? onAutoplayTime : onSegmentTime} onLoadedMetadata={() => { if (!controlled && !focusedAutoplay) restoreListeningPosition(state); }} onPlay={() => setPlaying(true)} onPause={() => { setPlaying(false); if (!controlled) persistListeningPosition(); }} onEnded={() => { if (controlled) return; setPlaying(false); persistListeningPosition(); if (focusedAutoplay && segmentRef.current) finishFocusedAudioSegment(); else if (state.listeningMode === "autoplay") void finishListening(); }} />
    {controlled && <div className="ptd-player-bar" aria-live="polite">
      <span>{recovery.connected && state.listeningMode === "question_click" && recovery.session?.phase === "ready" ? "Audio stopped. Select a question and press Play." : recovery.connected && !recovery.session?.playing && recovery.session?.phase !== "completed" && listeningScreen.kind !== "question" ? "Audio ready" : recovery.status}</span>
      {!recovery.connected ? recovery.status !== "Preparing audio…" && <button className="ptd-primary" onClick={() => void recovery.recover()}>Retry / continue here</button> : recovery.session?.phase !== "completed" && (state.listeningMode !== "question_click" || recovery.session?.phase === "audio") && (!recovery.session?.playing || state.playbackPauseEnabled !== false) && <button className="ptd-primary" disabled={busy} onClick={() => void recovery.send(recovery.session?.playing ? "pause" : "play", { reason: "user" })}>{recovery.session?.playing ? "Pause audio" : recovery.session?.positionMs === 0 ? "Play audio" : listeningScreen.kind === "question" ? "Resume question " + (recovery.session?.question ?? question) : "Resume audio"}</button>}
      <span>{Math.floor(audioNow / 60_000)}:{String(Math.floor(audioNow / 1000) % 60).padStart(2, "0")}</span>
      {recovery.session?.phase === "completed" && <button disabled={busy} onClick={() => void act({ type: "finish_section" })}>Continue</button>}
    </div>}
    {!controlled && focusedAutoplay && listeningScreen.kind !== "closing" && <div className="ptd-player-bar"><button className="ptd-primary" disabled={busy} onClick={toggleFocusedAutoplay}>{focusedSequenceRunning ? "Pause sequence" : "Play / resume sequence"}</button><span>{Math.floor(audioNow / 60_000)}:{String(Math.floor(audioNow / 1000) % 60).padStart(2, "0")}</span>{(listeningScreen.kind === "question" || listeningScreen.kind === "context") && <span>Question {focusedSequencePosition + 1} of {state.selectedQuestions?.length ?? 0} missed questions</span>}</div>}
    {!controlled && !focusedAutoplay && state.listeningMode === "autoplay" && <div className="ptd-player-bar"><button className="ptd-primary" disabled={busy} onClick={() => {
      if (!audioRef.current) return;
      if (playing) audioRef.current.pause();
      else { void audioRef.current.play().then(() => setPlaying(true)); }
    }}>{playing ? "Pause audio" : "Play / resume audio"}</button><span>{Math.floor(audioNow / 60_000)}:{String(Math.floor(audioNow / 1000) % 60).padStart(2, "0")}</span>{(listeningScreen.kind === "question" || listeningScreen.kind === "context") && <span>Question {activeListeningWindow?.question ?? question} of {counts.listening}</span>}</div>}
    {state.listeningMode === "question_click" && <div className="ptd-player-bar"><span>Audio heard · {state.heardListeningQuestions.filter((number) => !state.selectedQuestions?.length || state.selectedQuestions.includes(number)).length} of {state.selectedQuestions?.length ?? counts.listening} questions</span>{state.heardListeningQuestions.filter((number) => !state.selectedQuestions?.length || state.selectedQuestions.includes(number)).length >= (state.selectedQuestions?.length ?? counts.listening) && <button className="ptd-primary" disabled={busy} onClick={() => void act({ type: "finish_section" })}>{state.scope !== "full" ? "Finish Listening retake" : state.deliveryScope === "full" ? "Continue to Structure" : "Finish Listening"}</button>}</div>}
    <p role="status">{saveStatus}</p>
    {message && <p className="ptd-error" role="alert">{message} {saveStatus === "Not saved" && <button disabled={busy} onClick={() => { if (pendingAction.current) void act(pendingAction.current.action); }}>Retry save</button>}</p>}
    {listeningScreen.kind === "question" || listeningScreen.kind === "context" ? renderQuestionPanel("listening") : <section className="ptd-listening-directions-live" aria-live="polite"><span>PART {listeningScreen.part} · {listeningScreen.kind === "example" ? "SAMPLE" : listeningScreen.kind === "transition" ? "NEXT PART" : listeningScreen.kind === "closing" ? "END OF LISTENING" : "DIRECTIONS"}</span><h2>{listeningScreen.kind === "closing" ? "The Listening section is complete." : listeningScreen.kind === "transition" ? `Part ${listeningScreen.part} is next.` : listeningScreen.kind === "example" ? "Listen to the example." : `Part ${listeningScreen.part} directions`}</h2><p>{listeningScreen.kind === "closing" ? focusedAutoplay ? "You have reached the end of your selected questions." : "Continue when the audio sequence has finished." : listeningPartText}</p></section>}
  </section>;

  if (section === "structure" || section === "reading") return <section className="ptd-test-section">
    <div className="ptd-section-bar"><div><p className="ptd-kicker">{state.scope !== "full" ? `${labels[section].toUpperCase()} RETAKE ${state.sectionRetakeNumber}` : state.deliveryScope === "full" ? `SECTION ${section === "structure" ? "2" : "3"} OF 3` : "ASSIGNED SECTION"}</p><h1>{labels[section]}</h1></div>
      <div className={"ptd-countdown" + ((remaining ?? 0) < 60_000 ? " urgent" : "")}><span>TIME REMAINING</span><strong>{formatRemaining(remaining ?? 0)}</strong></div>
    </div>
    <AttemptHistoryPanel history={history} currentId={state.id} onOpen={(id) => void openAttempt(id)} />
    <div className="ptd-in-test-direction"><span>{section === "structure" ? question <= 15 ? "PART A · SENTENCE COMPLETION" : "PART B · WRITTEN EXPRESSION" : "READING DIRECTIONS"}</span><p>{section === "structure" ? question <= 15 ? instructions.structure.partA : instructions.structure.partB : instructions.reading.overview + " " + instructions.reading.basis}</p></div>
    {message && <p className="ptd-error" role="alert">{message}</p>}
    {renderQuestionPanel(section)}
    <div className="ptd-section-footer">
      <p>Answers save as you select them. You can return to any question in this section before continuing.</p>
      <button className="ptd-primary" disabled={busy} onClick={() => {
        const fullCount = section === "structure" ? 40 : 50;
        const sequence = state.scope === section && state.selectedQuestions?.length ? state.selectedQuestions : Array.from({ length: fullCount }, (_, i) => i + 1);
        const index = sequence.indexOf(question);
        if (index < sequence.length - 1) { const next = sequence[index + 1]; setQuestion(next); if (section === "structure") setActivePart(next <= 15 ? "A" : "B"); return; }
        if (section === "structure") { setQuestion(1); setActivePart("A"); void act({ type: "finish_section" }); }
        else if (window.confirm(state.deliveryScope === "full" ? "Finish the diagnostic and open your results? You can review answers and retry missed items afterward." : "Finish this section and open your results? You can review answers and retry missed items afterward.")) void act({ type: "submit" });
      }}>{question < (state.scope === section && state.selectedQuestions?.length ? state.selectedQuestions.at(-1)! : section === "structure" ? 40 : 50) ? "Next question" : section === "structure" ? state.deliveryScope === "full" ? "Continue to Reading · Question 1" : "Finish section" : state.deliveryScope === "full" ? "Finish diagnostic" : "Finish section"}</button>
    </div>
  </section>;

  return null;
}

function StructuredQuestionCard({ attemptId, section, question, selected, selectedAnswerIsIncorrect = false, disabled, onChoose }: { attemptId: string; section: Section; question: number; selected?: string; selectedAnswerIsIncorrect?: boolean; disabled: boolean; onChoose: (choice: string) => void }) {
  const requestKey = `${attemptId}:${section}:${question}`;
  const [load, setLoad] = useState<{ key: string; content?: StructuredPayload; failed?: boolean }>({ key: "" });
  useEffect(() => {
    let active = true;
    fetch(`/api/test-center/diagnostic/run/${attemptId}/items/${section}/${question}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<StructuredPayload> : Promise.reject())
      .then((data) => { if (active) setLoad({ key: requestKey, content: data }); })
      .catch(() => { if (active) setLoad({ key: requestKey, failed: true }); });
    return () => { active = false; };
  }, [attemptId, question, requestKey, section]);
  const content = load.key === requestKey ? load.content : undefined;
  const failed = load.key === requestKey && load.failed;
  if (failed) return <div className="ptd-question-card"><p className="ptd-error">This question could not be loaded. Refresh to try again.</p></div>;
  if (!content) return <div className="ptd-question-card ptd-question-loading">Loading question {question}…</div>;
  const errorItem = content.part === "errorIdentification" ? content.item as ErrorItem : null;
  const standardItem = !errorItem ? content.item as StandardItem : null;
  const errorTokens = errorItem ? groupErrorTokens(errorItem.tokens, errorItem.exactTokenSpacing) : [];
  return <div className={"ptd-question-stage" + (content.passage ? " has-passage" : "")}>
    {content.passage && <ReadingPassage passage={content.passage} />}
    <article className="ptd-question-card">
      <header><span>{section === "structure" ? content.part === "completion" ? "PART A · SENTENCE COMPLETION" : "PART B · ERROR IDENTIFICATION" : section === "listening" ? `PART ${standardItem?.part ?? ""} · LISTENING` : "READING COMPREHENSION"}</span><strong>Question {question}</strong></header>
      {errorItem ? <p className="ptd-error-sentence">{errorTokens.map((token, index) => <span className={token.choice ? "ptd-underlined" : undefined} data-choice={token.choice} key={index}>{token.text}{index < errorTokens.length - 1 && !errorItem.exactTokenSpacing ? " " : ""}</span>)}</p> : <h2 className={section === "structure" ? "ptd-completion-prompt" : ""}>{renderQuestionPrompt(standardItem!.prompt)}</h2>}
      <p className="ptd-select-prompt">{errorItem ? "Choose the underlined word or phrase that must be changed." : "Choose the best answer."}</p>
      <div className="ptd-option-cards">{(["A", "B", "C", "D"] as const).map((choice) => <button key={choice} className={selectedAnswerIsIncorrect && selected === choice ? "ptd-review-incorrect" : undefined} aria-pressed={selected === choice} disabled={disabled} onClick={() => onChoose(choice)}><span>{choice}</span><strong>{content.item.options[choice]}</strong></button>)}</div>
    </article>
  </div>;
}

function groupErrorTokens(tokens: ErrorItem["tokens"], exactSpacing = false) {
  return tokens.reduce<Array<{ text: string; choice?: "A" | "B" | "C" | "D" }>>((groups, token) => {
    const previous = groups.at(-1);
    if (previous && previous.choice === token.choice) previous.text += (exactSpacing ? "" : " ") + token.text;
    else groups.push({ text: token.text, choice: token.choice });
    return groups;
  }, []);
}

function renderQuestionPrompt(prompt: string) {
  const [before, after] = prompt.split("_____");
  if (after === undefined) return prompt;
  return <>{before}<span className="ptd-sentence-blank" aria-label="missing part"><span>missing part</span></span>{after}</>;
}

function clampPassageZoom(next: number) {
  return Math.max(.85, Math.min(1.5, Number(next.toFixed(2))));
}

function ReadingPassage({ passage }: { passage: Passage }) {
  const [zoom, setZoom] = useState(1);
  const passageSurfaceRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);
  const adjustZoom = useCallback((delta: number) => setZoom((value) => clampPassageZoom(value + delta)), []);
  useEffect(() => {
    const surface = passageSurfaceRef.current;
    if (!surface) return;
    const handleNativeWheel = (event: globalThis.WheelEvent) => {
      // Browser pinch gestures are exposed as Ctrl/Meta+wheel in desktop
      // browsers. A non-passive listener prevents the gesture from reaching
      // page-level zoom while keeping ordinary passage scrolling unchanged.
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      const delta = Math.max(-.1, Math.min(.1, -event.deltaY * .0025));
      if (delta) adjustZoom(delta);
    };
    surface.addEventListener("wheel", handleNativeWheel, { passive: false });
    return () => surface.removeEventListener("wheel", handleNativeWheel);
  }, [adjustZoom]);
  const distanceBetweenPointers = () => {
    const [first, second] = [...pointers.current.values()];
    return first && second ? Math.hypot(first.x - second.x, first.y - second.y) : null;
  };
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) pinchDistance.current = distanceBetweenPointers();
  };
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const nextDistance = distanceBetweenPointers();
    if (nextDistance === null || pinchDistance.current === null) return;
    event.preventDefault();
    adjustZoom((nextDistance - pinchDistance.current) / 240);
    pinchDistance.current = nextDistance;
  };
  const clearPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinchDistance.current = null;
  };
  const passageStyle = { "--ptd-passage-zoom": zoom } as CSSProperties;
  return <article className="ptd-reading-passage"><header><span>PASSAGE</span><strong>Questions {passage.questions[0]}–{passage.questions[1]}</strong><div className="ptd-reading-passage-tools" aria-label="Passage text size"><button type="button" onClick={() => adjustZoom(-.1)} aria-label="Zoom out">−</button><output aria-live="polite">{Math.round(zoom * 100)}%</output><button type="button" onClick={() => adjustZoom(.1)} aria-label="Zoom in">+</button></div></header><div ref={passageSurfaceRef} style={passageStyle} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={clearPointer} onPointerCancel={clearPointer}>{passage.lines.map((line, index) => <p className={line.paragraphStart ? "paragraph-start" : ""} key={index}>{line.line && <span className="line-number">{line.line}</span>}{line.text}</p>)}</div></article>;
}

function ScoreSummary({ result, title }: { result: Result; title: string }) {
  const totalConversion = result.convertedTotalConversion;
  return <section className="ptd-result-summary">
    <div className="ptd-result-total"><p className="ptd-kicker">{title}</p><h2>{result.convertedTotal ? result.convertedTotal[0] + "–" + result.convertedTotal[1] : "Converted range unavailable"}</h2><p>{totalConversion ? `${totalConversion.basis === "estimated" ? "Estimated total" : "Source-table total"} · ${totalConversion.source}` : "No approved conversion covers this result"}</p><div className="ptd-total-stats"><span><strong>{result.total.correct}</strong> correct</span><span><strong>{result.total.incorrect}</strong> incorrect</span><span><strong>{result.total.omitted}</strong> omitted</span></div></div>
    <div className="ptd-result-sections">{(["listening", "structure", "reading"] as const).map((name) => {
      const sectionResult = result.sections[name];
      return <article key={name} className="ptd-result-section"><div><span>{labels[name]}</span><strong>{sectionResult.correct}/{sectionResult.total}</strong></div>
        <div className="ptd-result-bar" aria-label={sectionResult.correct + " correct of " + sectionResult.total}><span style={{ width: (sectionResult.correct / sectionResult.total * 100) + "%" }} /></div>
        <p>{sectionResult.incorrect} incorrect · {sectionResult.omitted} omitted</p>
        <small>{sectionResult.converted ? `${sectionResult.conversion?.basis === "estimated" ? "Estimated" : "Converted"} ${sectionResult.converted[0]}–${sectionResult.converted[1]}${sectionResult.conversion?.source ? ` · ${sectionResult.conversion.source}` : ""}` : "No approved conversion covers this raw score."}</small>
      </article>;
    })}</div>
  </section>;
}

function AttemptHistoryPanel({ history, currentId, onOpen }: { history: Props["history"]; currentId: string; onOpen: (id: string) => void }) {
  if (history.length < 2) return null;
  return <details className="ptd-history-drawer"><summary>Previous attempts and records <span>{history.length}</span></summary><div>{history.map((attempt) => <article key={attempt.id}><div><strong>Attempt {attempt.attemptNumber}</strong><small>{attempt.status === "completed" ? "Completed" : "In progress"} · {new Date(attempt.createdAt).toLocaleDateString()}</small></div><span>{attempt.result?.total ? `${attempt.result.total.correct}/${attempt.result.total.questions}` : attempt.result?.summary ? `${attempt.result.summary.correct}/${attempt.result.summary.total}` : "—"}</span>{attempt.id !== currentId && <button className="ptd-secondary" onClick={() => onOpen(attempt.id)}>View record</button>}</article>)}</div></details>;
}

function DiagnosticResults({ state, busy, reviewOpen, setReviewOpen, reviewFilter, setReviewFilter, onSectionRetake, history, onOpenAttempt }: {
  state: DiagnosticState; busy: boolean; reviewOpen: boolean; setReviewOpen: (value: boolean) => void;
  reviewFilter: "incorrect" | "all"; setReviewFilter: (value: "incorrect" | "all") => void; onSectionRetake: (section: Section) => void;
  history: Props["history"];
  onOpenAttempt: (id: string) => void;
}) {
  const originalResult = state.result!;
  const result = state.effectiveResult ?? originalResult;
  const review = reviewFilter === "incorrect" ? result.review.filter((item) => !item.correct) : result.review;
  const [selected, setSelected] = useState<ReviewItem | null>(review.find((item) => !item.correct) ?? review[0] ?? null);
  return <section className="ptd-results">
    <p className="ptd-kicker">DIAGNOSTIC COMPLETE · ATTEMPT {state.attemptNumber}</p>
    <h1>Your results</h1>
    {!state.isPrimary && state.primaryResult && <ScoreSummary result={state.primaryResult} title="Your first completed result · remains your primary result" />}
    {state.effectiveResult && <ScoreSummary result={originalResult} title="Original completed diagnostic · preserved" />}
    <ScoreSummary result={result} title={state.effectiveResult ? "Current recalculated result · latest teacher resets applied" : state.isPrimary ? "Primary diagnostic result" : "This retake · shown separately"} />
    {result.convertedTotal === null && <p className="ptd-score-note">This result has no approved complete conversion. Raw counts remain available and unchanged.</p>}
    <div className="ptd-result-actions">
      <button className="ptd-primary" onClick={() => { if (!reviewOpen) setSelected(review.find((item) => !item.correct) ?? review[0] ?? null); setReviewOpen(!reviewOpen); }}>{reviewOpen ? "Close answer review" : "Review answers"}</button>
    </div>
    {!!state.pendingSectionResets?.length && <section className="ptd-active-attempts" aria-label="Pending teacher section resets"><p className="ptd-kicker">TEACHER-ASSIGNED RESETS</p><h2>Sections waiting for you</h2><p>Each reset is a complete section attempt. Your current result updates only after that section is finished.</p><div>{state.pendingSectionResets.map((reset) => <button className="ptd-secondary" key={reset.id} onClick={() => onOpenAttempt(reset.id)}><strong>{labels[reset.section]} · Reset {reset.sectionRetakeNumber}</strong><span>Continue {labels[reset.currentSection]}</span></button>)}</div></section>}
    <section className="ptd-section-retakes">
      <div><p className="ptd-kicker">FOCUSED RETAKES</p><h2>Try one section again</h2><p>Each retake is saved separately. It does not replace or increase the result above.</p></div>
      <div className="ptd-retake-buttons">{(["listening", "structure", "reading"] as const).map((name) => { const missed = result.review.filter((item) => item.section === name && !item.correct).length; return <button className="ptd-secondary" disabled={busy || missed === 0} key={name} onClick={() => onSectionRetake(name)}>Retry missed items · {labels[name]} ({missed})</button>; })}</div>
      {!!state.sectionRetakes?.length && <div className="ptd-retake-history">{state.sectionRetakes.map((retake) => <article key={retake.id}><span>{labels[retake.section]} · {retake.teacherIssuedRestart ? "Teacher reset" : "Retake"} {retake.number}</span><strong>{retake.result.summary.correct}/{retake.result.summary.total}</strong><small>{retake.result.summary.incorrect} incorrect · {retake.result.summary.omitted} omitted</small></article>)}</div>}
    </section>
    {history.length > 1 && <section className="ptd-history"><p className="ptd-kicker">YOUR RECORD</p><h2>Attempt history</h2>{history.map((attempt) => <article key={attempt.id}><div><strong>Attempt {attempt.attemptNumber}</strong><span>{attempt.status === "completed" ? "Completed" : "In progress"} · {new Date(attempt.createdAt).toLocaleDateString()}</span></div><span>{attempt.result?.total ? `${attempt.result.total.correct}/${attempt.result.total.questions} correct` : attempt.result?.summary ? `${attempt.result.summary.correct}/${attempt.result.summary.total} correct` : "Not completed"}</span>{attempt.id !== state.id && <button className="ptd-secondary" onClick={() => onOpenAttempt(attempt.id)}>Open record</button>}</article>)}</section>}
    {reviewOpen && <div className="ptd-review">
      <div className="ptd-review-toolbar"><div><h2>Answer review</h2><p>Work through missed questions with Ask Miko while keeping the answer key hidden.</p></div>
        <label>Show <select value={reviewFilter} onChange={(event) => setReviewFilter(event.target.value as "incorrect" | "all")}><option value="incorrect">Incorrect and omitted</option><option value="all">All questions</option></select></label>
      </div>
      <div className="ptd-review-list">{review.map((item) => { const threadAttemptId = reviewAttemptIdForQuestion(state, item.section); const hasUnread = state.unreadAskMikoQuestions?.some((entry) => entry.attemptId === threadAttemptId && entry.section === item.section && entry.questionNumber === item.question); return <button key={item.section + ":" + item.question} className={selected?.section === item.section && selected.question === item.question ? "active" : ""} onClick={() => setSelected(item)}>
        <span>{labels[item.section]} · {item.question}{hasUnread && <em className="ptd-unread-marker">New teacher reply</em>}</span><strong>{item.correct ? "Correct" : item.selected ? "Incorrect" : "Omitted"}</strong>
      </button>; })}</div>
      {selected && <article className="ptd-review-detail">
        <StructuredQuestionCard attemptId={state.id} section={selected.section} question={selected.question} selected={selected.selected ?? undefined} selectedAnswerIsIncorrect={Boolean(selected.selected) && !selected.correct} disabled={true} onChoose={() => undefined} />
        <p>Your answer: <strong>{selected.selected ?? "No answer"}</strong></p>
        {!selected.correct && <AskMikoThread key={selected.section + ":" + selected.question} attemptId={reviewAttemptIdForQuestion(state, selected.section)} section={selected.section} questionNumber={selected.question} />}
      </article>}
    </div>}
  </section>;
}

function SectionRetakeResults({ state, result, standalone = false, busy, onAgain, onBack }: { state: DiagnosticState; result: SectionRetakeResult; standalone?: boolean; busy: boolean; onAgain: () => void; onBack: () => void }) {
  const [filter, setFilter] = useState<"incorrect" | "all">("incorrect");
  const summary = result.summary;
  const review = filter === "incorrect" ? result.review.filter((item) => !item.correct) : result.review;
  const [selected, setSelected] = useState<ReviewItem | null>(review.find((item) => !item.correct) ?? review[0] ?? null);
  const accuracy = Math.round(summary.correct / summary.total * 100);
  return <section className="ptd-results">
    <p className="ptd-kicker">{labels[result.section].toUpperCase()} · {standalone ? `ATTEMPT ${state.attemptNumber}` : state.teacherIssuedRestart ? `TEACHER RESTART ${state.sectionRetakeNumber}` : `RETAKE ${state.sectionRetakeNumber}`}</p>
    <h1>{standalone ? "Assigned section complete" : state.teacherIssuedRestart ? "Section reset complete" : "Section retake complete"}</h1>
    <section className="ptd-section-retake-score">
      <div><span>Correct answers</span><strong>{summary.correct}<small>/{summary.total}</small></strong><p>{accuracy}% accuracy {standalone ? "on this section" : "on this retake"}</p></div>
      <div className="ptd-retake-stat-grid"><span><strong>{summary.incorrect}</strong> Incorrect</span><span><strong>{summary.omitted}</strong> Omitted</span><span><strong>{summary.converted ? `${summary.converted[0]}–${summary.converted[1]}` : "—"}</strong> {summary.conversion?.basis === "estimated" ? `Estimated · ${summary.conversion.source}` : "Converted range"}</span></div>
    </section>
    <p className="ptd-score-note">{standalone ? "This result is saved in your attempt history. A retry includes only questions you missed or omitted and does not replace this result." : "This retake is recorded separately. Your completed assigned result has not changed."}</p>
    <div className="ptd-result-actions"><button className="ptd-primary" onClick={onBack}>{standalone ? "Back to Test Center" : state.teacherIssuedRestart ? "Open updated full result" : "Back to complete result"}</button><button className="ptd-secondary" disabled={busy || summary.incorrect + summary.omitted === 0} onClick={onAgain}>{busy ? "Starting…" : summary.incorrect + summary.omitted === 0 ? "No missed questions" : "Retry missed questions"}</button></div>
    {!!state.sectionRetakes?.length && <div className="ptd-retake-history" aria-label="Retake history">{state.sectionRetakes.map((retake) => <article key={retake.id}><span>{labels[retake.section]} · {retake.teacherIssuedRestart ? "Teacher reset" : "Retake"} {retake.number}</span><strong>{retake.result.summary.correct}/{retake.result.summary.total}</strong><small>{retake.result.summary.incorrect} incorrect · {retake.result.summary.omitted} omitted</small></article>)}</div>}
    <div className="ptd-review">
      <div className="ptd-review-toolbar"><div><h2>Answer review</h2><p>Use Ask Miko to work through missed questions without revealing the answer key.</p></div><label>Show <select value={filter} onChange={(event) => setFilter(event.target.value as "incorrect" | "all")}><option value="incorrect">Incorrect and omitted</option><option value="all">All questions</option></select></label></div>
      <div className="ptd-review-list">{review.map((item) => { const threadAttemptId = reviewAttemptIdForQuestion(state, result.section); const hasUnread = state.unreadAskMikoQuestions?.some((entry) => entry.attemptId === threadAttemptId && entry.section === result.section && entry.questionNumber === item.question); return <button key={item.question} className={selected?.question === item.question ? "active" : ""} onClick={() => setSelected(item)}><span>Question {item.question}{hasUnread && <em className="ptd-unread-marker">New teacher reply</em>}</span><strong>{item.correct ? "Correct" : item.selected ? "Incorrect" : "Omitted"}</strong></button>; })}</div>
      {selected && <article className="ptd-review-detail"><StructuredQuestionCard attemptId={state.id} section={result.section} question={selected.question} selected={selected.selected ?? undefined} selectedAnswerIsIncorrect={Boolean(selected.selected) && !selected.correct} disabled={true} onChoose={() => undefined} /><p>Your answer: <strong>{selected.selected ?? "No answer"}</strong></p>{!selected.correct && <AskMikoThread key={result.section + ":" + selected.question} attemptId={reviewAttemptIdForQuestion(state, result.section)} section={result.section} questionNumber={selected.question} />}</article>}
    </div>
  </section>;
}
