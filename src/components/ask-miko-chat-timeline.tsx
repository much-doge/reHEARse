"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject, type UIEvent } from "react";

export type AskMikoChatMessage = {
  messageId: string;
  messageRole: "learner" | "visitor" | "teacher" | "ask_miko";
  messageText: string;
};

type Props = {
  messages: AskMikoChatMessage[];
  labels: Record<AskMikoChatMessage["messageRole"], string>;
  locale: "en" | "id";
  pendingKind?: "miko" | "teacher";
  emptyMessage?: string;
  retryMessageId?: string;
  retryLabel?: string;
  retryBusyLabel?: string;
  onRetry?: () => void;
  busy?: boolean;
  containerRef?: RefObject<HTMLDivElement | null>;
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  children?: ReactNode;
  className?: string;
  ariaLabel: string;
};

const phrases = {
  en: {
    miko: ["Miko is turning the clues over…", "Miko is connecting the dots…", "Miko is shaping the explanation…", "Miko’s giving this one a little more thought…"],
    teacher: ["Your note is finding its place…", "Your guidance is joining the conversation…", "Almost there—your note is on its way…", "Your note is taking the scenic route…"],
  },
  id: {
    miko: ["Miko lagi membolak-balik petunjuknya…", "Miko lagi merangkai petunjuknya…", "Miko sedang merapikan penjelasannya…", "Miko butuh sedikit waktu lagi untuk menemukan kata yang pas…"],
    teacher: ["Catatanmu sedang masuk ke percakapan…", "Arahanmu sedang bergabung dalam obrolan…", "Sebentar lagi, catatanmu sampai…", "Catatanmu sedang mengambil jalan memutar…"],
  },
} as const;

export function askMikoProgressPhrase(locale: "en" | "id", pendingKind: "miko" | "teacher", phase: number) {
  const sequence = phrases[locale][pendingKind];
  return sequence[Math.max(0, Math.min(sequence.length - 1, phase))];
}

export function AskMikoChatTimeline({ messages, labels, locale, pendingKind, emptyMessage, retryMessageId, retryLabel, retryBusyLabel, onRetry, busy = false, containerRef, onScroll, children, className = "", ariaLabel }: Props) {
  const [phase, setPhase] = useState(0);
  const timelineRef = useRef<HTMLDivElement>(null);
  const stickToLatestRef = useRef(true);
  useEffect(() => {
    if (!pendingKind) return;
    const resetFrame = window.requestAnimationFrame(() => setPhase(0));
    const milestones = [10_000, 30_000, 60_000].map((delay, index) => window.setTimeout(() => setPhase(index + 1), delay));
    return () => { window.cancelAnimationFrame(resetFrame); milestones.forEach(window.clearTimeout); };
  }, [pendingKind]);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const timeline = timelineRef.current;
      if (timeline && stickToLatestRef.current) timeline.scrollTop = timeline.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages.length, pendingKind]);
  const progressText = pendingKind ? askMikoProgressPhrase(locale, pendingKind, phase) : undefined;
  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const timeline = event.currentTarget;
    stickToLatestRef.current = timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight < 80;
    onScroll?.(event);
  }

  return <div className={`ask-miko-chat-timeline ${className}`} ref={(element) => { timelineRef.current = element; if (containerRef) containerRef.current = element; }} onScroll={handleScroll} role="log" tabIndex={0} aria-label={ariaLabel} aria-live="polite" aria-relevant="additions text">
    {messages.map((message) => <article key={message.messageId} className={`ask-miko-chat-message ${message.messageRole}`}>
      <strong>{labels[message.messageRole]}</strong><p>{message.messageText}</p>
      {retryMessageId === message.messageId && onRetry && <button type="button" className="ask-miko-chat-retry" disabled={busy} onClick={onRetry}>{busy ? (retryBusyLabel ?? "Working on it…") : (retryLabel ?? "Try again")}</button>}
    </article>)}
    {!messages.length && emptyMessage && <p className="ask-miko-chat-empty">{emptyMessage}</p>}
    {pendingKind && <article className="ask-miko-chat-message ask_miko ask-miko-chat-progress" role="status" aria-label={progressText} key="progress">
      <strong>{pendingKind === "miko" ? "Miko" : labels.teacher}</strong>
      <p><span className="ask-miko-chat-dots" aria-hidden="true"><i /><i /><i /></span><span className="ask-miko-chat-progress-copy" key={progressText}>{progressText}</span></p>
    </article>}
    {children}
  </div>;
}
