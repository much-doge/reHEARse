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
    miko: [
      "Miko is warming up the grammar neurons…",
      "Miko is letting the clues argue it out…",
      "Miko is cooking—no answer keys were harmed…",
      "Miko is adding one last pinch of clarity…",
      "Miko took a tiny vacation. Souvenir: a better explanation…",
      "Miko is back and negotiating with a stubborn sentence…",
      "Miko is lining up the words like very polite dominoes…",
      "Miko is checking whether the commas have an alibi…",
      "Miko is briefly doomscrolling through imaginary dictionaries…",
      "Miko found the bottom of the scroll. Back to your question…",
      "Miko is asking the distractors to explain themselves…",
      "Miko is turning confusion into something snack-sized…",
      "Miko is consulting the tiny professor in his head…",
      "The tiny professor has requested one dramatic pause…",
      "Miko is polishing the ‘ohhh, I see’ moment…",
      "Miko is almost ready to make this click…",
      "Miko put the sentence under a very small detective lamp…",
      "The clues are cracking. Miko is pretending this was easy…",
      "Miko is untangling the last suspicious little word…",
      "Miko has the thread—now he’s making it worth the wait…",
    ],
    teacher: ["Your note is finding its place…", "Your guidance is joining the conversation…", "Almost there—your note is on its way…", "Your note is taking the scenic route…"],
  },
  id: {
    miko: [
      "Miko lagi memanaskan neuron tata bahasa…",
      "Miko membiarkan petunjuknya berdebat dulu…",
      "Miko lagi masak—tidak ada kunci jawaban yang disakiti…",
      "Miko sedang menambahkan sejumput kejelasan…",
      "Miko habis liburan singkat. Oleh-olehnya: penjelasan yang lebih bagus…",
      "Miko sudah kembali dan sedang bernegosiasi dengan kalimat bandel…",
      "Miko lagi menyusun kata-katanya seperti domino yang sangat sopan…",
      "Miko sedang memeriksa apakah koma-komanya punya alibi…",
      "Miko lagi doomscrolling kamus khayalan sebentar…",
      "Miko sudah sampai ujung scroll. Kembali ke pertanyaanmu…",
      "Miko sedang meminta para pengecoh menjelaskan diri…",
      "Miko lagi mengubah kebingungan jadi potongan yang mudah dikunyah…",
      "Miko sedang berkonsultasi dengan profesor mini di kepalanya…",
      "Profesor mininya meminta satu jeda dramatis…",
      "Miko lagi memoles momen ‘oooh, begitu’…",
      "Miko hampir selesai membuat semuanya terasa nyambung…",
      "Miko menaruh kalimatnya di bawah lampu detektif supermini…",
      "Petunjuknya mulai mengaku. Miko pura-pura ini gampang…",
      "Miko sedang mengurai satu kata kecil yang mencurigakan…",
      "Miko sudah menemukan benangnya—sekarang ia membuatnya layak ditunggu…",
    ],
    teacher: ["Catatanmu sedang masuk ke percakapan…", "Arahanmu sedang bergabung dalam obrolan…", "Sebentar lagi, catatanmu sampai…", "Catatanmu sedang mengambil jalan memutar…"],
  },
} as const;

export function askMikoProgressPhrase(locale: "en" | "id", pendingKind: "miko" | "teacher", phase: number, turnIndex = 0) {
  const sequence = phrases[locale][pendingKind];
  const phaseIndex = Math.max(0, Math.min(3, Math.floor(phase)));
  const turnOffset = pendingKind === "miko" ? Math.max(0, Math.floor(turnIndex)) * 4 : 0;
  return sequence[(turnOffset + phaseIndex) % sequence.length];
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
  const progressTurnIndex = pendingKind === "teacher"
    ? Math.max(0, messages.filter((message) => message.messageRole === "teacher").length - 1)
    : Math.max(0, messages.filter((message) => message.messageRole === "learner" || message.messageRole === "visitor").length - 1);
  const progressText = pendingKind ? askMikoProgressPhrase(locale, pendingKind, phase, progressTurnIndex) : undefined;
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
