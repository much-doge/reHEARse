"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject, type UIEvent } from "react";

import { MikoRich } from "./ask-miko-rich";

export type AskMikoChatMessage = {
  messageId: string;
  messageRole: "learner" | "visitor" | "teacher" | "ask_miko";
  messageText: string;
};

type Props = {
  messages: AskMikoChatMessage[];
  draft?: string;
  onChoice?: (text: string) => void;
  labels: Record<AskMikoChatMessage["messageRole"], string>;
  locale: "en" | "id";
  pendingKind?: "miko" | "teacher";
  emptyMessage?: string;
  retryMessageId?: string;
  retryLabel?: string;
  retryBusyLabel?: string;
  onRetry?: () => void;
  generatingSince?: string;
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
      "Miko is reading your question. No skimming this time…",
      "One moment. Miko is trying not to explain a clause with six more clauses…",
      "Still waiting after 30 seconds. Patience isn’t a new TOEFL section, promise.",
      "One minute in. Give the send button a break. No need to resend.",
      "Miko took a tiny vacation. Souvenir: a better explanation…",
      "Miko is back and negotiating with a stubborn sentence…",
      "Still waiting. Miko is lining up the words like very polite dominoes…",
      "One minute in. Give the send button a break. No need to resend.",
      "Miko is briefly doomscrolling through imaginary dictionaries…",
      "Miko found the bottom of the scroll. Back to your question…",
      "Still waiting. Miko is asking the distractors to explain themselves…",
      "One minute in. Give the send button a break. No need to resend.",
      "Miko is consulting the tiny professor in his head…",
      "The tiny professor has requested one dramatic pause…",
      "Still waiting. Miko is polishing the ‘ohhh, I see’ moment…",
      "One minute in. Give the send button a break. No need to resend.",
      "Miko put the sentence under a very small detective lamp…",
      "The clues are cracking. Miko is pretending this was easy…",
      "Still waiting. Miko is untangling the last suspicious little word…",
      "One minute in. Give the send button a break. No need to resend.",
    ],
    teacher: ["Your note is finding its place…", "Your guidance is joining the conversation…", "Almost there—your note is on its way…", "Your note is taking the scenic route…"],
  },
  id: {
    miko: [
      "Miko baca dulu, ya. Kali ini nggak pakai skimming…",
      "Sebentar, ya. Miko usahakan anak kalimatnya nggak sampai punya cucu…",
      "Sudah 30 detik. Jawabannya belum muncul. Ini latihan sabar, bukan bagian baru TOEFL.",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
      "Miko habis liburan singkat. Oleh-olehnya: penjelasan yang lebih bagus…",
      "Miko sudah kembali dan sedang bernegosiasi dengan kalimat bandel…",
      "Masih menunggu jawaban. Miko lagi menyusun kata-katanya seperti domino yang sangat sopan…",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
      "Miko lagi doomscrolling kamus khayalan sebentar…",
      "Miko sudah sampai ujung scroll. Kembali ke pertanyaanmu…",
      "Masih menunggu jawaban. Miko sedang meminta para pengecoh menjelaskan diri…",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
      "Miko sedang berkonsultasi dengan profesor mini di kepalanya…",
      "Profesor mininya meminta satu jeda dramatis…",
      "Masih menunggu jawaban. Miko lagi memoles momen ‘oooh, begitu’…",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
      "Miko menaruh kalimatnya di bawah lampu detektif supermini…",
      "Petunjuknya mulai mengaku. Miko pura-pura ini gampang…",
      "Masih menunggu jawaban. Miko sedang mengurai satu kata kecil yang mencurigakan…",
      "Sudah semenit. Tombol kirim boleh istirahat, kamu nggak perlu kirim ulang.",
    ],
    teacher: ["Catatanmu sedang masuk ke percakapan…", "Arahanmu sedang bergabung dalam obrolan…", "Sebentar lagi, catatanmu sampai…", "Catatanmu sedang mengambil jalan memutar…"],
  },
} as const;

export function askMikoProgressPhrase(locale: "en" | "id", pendingKind: "miko" | "teacher", phase: number, turnIndex = 0, saved = false) {
  if (pendingKind === "miko" && phase >= 4 && saved) {
    return locale === "id"
      ? "Pertanyaanmu sudah tersimpan. Nggak perlu ronda di tab ini. Lanjut belajar dulu, nanti cek jawabannya di sini."
      : "Question saved. Keep studying and check back here later. No need to babysit this tab.";
  }
  const sequence = phrases[locale][pendingKind];
  const phaseIndex = Math.max(0, Math.min(3, Math.floor(phase)));
  const turnOffset = pendingKind === "miko" ? Math.max(0, Math.floor(turnIndex)) * 4 : 0;
  return sequence[(turnOffset + phaseIndex) % sequence.length];
}

export function nextSteps(text: string, draft: string) {
  if (draft || !text.trimEnd().endsWith("?")) return [];
  const offer = text.trimEnd().split(/[.!?\n]/).at(-2) ?? "";
  if (/\b(mau|ingin|boleh)\b/i.test(offer)) {
    if (/soal|latihan/i.test(offer)) return ["Kasih soal serupa", "Kasih petunjuk dulu"];
    if (/contoh/i.test(offer)) return ["Kasih contoh", "Aku mau coba sendiri"];
    if (/diagram|bagan/i.test(offer)) return ["Buatkan diagramnya"];
  }
  if (/would you like|want to/i.test(offer)) {
    if (/example/i.test(offer)) return ["Show me an example"];
    if (/practice|question/i.test(offer)) return ["Give me a similar question"];
  }
  return [];
}

const progressTimes = [10_000, 30_000, 60_000, 90_000];
export function askMikoProgressPhase(elapsed: number) {
  return progressTimes.filter(delay => delay <= elapsed).length;
}

export function AskMikoChatTimeline({ draft = "", onChoice, messages, labels, locale, pendingKind, emptyMessage, retryMessageId, retryLabel, retryBusyLabel, onRetry, generatingSince, busy = false, containerRef, onScroll, children, className = "", ariaLabel }: Props) {
  const [phase, setPhase] = useState(0);
  const timelineRef = useRef<HTMLDivElement>(null);
  const stickToLatestRef = useRef(true);
  useEffect(() => {
    if (!pendingKind) return;
    const elapsed = generatingSince ? Math.max(0, Date.now() - Date.parse(generatingSince)) : 0;
    const update = () => setPhase(askMikoProgressPhase(elapsed + Math.max(0, Date.now() - start)));
    const start = Date.now();
    const resetFrame = window.requestAnimationFrame(update);
    const milestones = progressTimes.filter(delay => delay > elapsed).map(delay => window.setTimeout(update, delay - elapsed));
    return () => { window.cancelAnimationFrame(resetFrame); milestones.forEach(window.clearTimeout); };
  }, [pendingKind, generatingSince]);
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
  const progressText = pendingKind ? askMikoProgressPhrase(locale, pendingKind, phase, progressTurnIndex, Boolean(generatingSince)) : undefined;
  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const timeline = event.currentTarget;
    stickToLatestRef.current = timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight < 80;
    onScroll?.(event);
  }

  return <div className={`ask-miko-chat-timeline ${className}`} ref={(element) => { timelineRef.current = element; if (containerRef) containerRef.current = element; }} onScroll={handleScroll} role="log" tabIndex={0} aria-label={ariaLabel} aria-live="polite" aria-relevant="additions text">
    {messages.map((message) => <article key={message.messageId} className={`ask-miko-chat-message ${message.messageRole}`}>
      <strong>{labels[message.messageRole]}</strong>{message.messageRole === "ask_miko" || message.messageRole === "teacher" ? <MikoRich text={message.messageText} /> : <p>{message.messageText}</p>}
      {retryMessageId === message.messageId && onRetry && <button type="button" className="ask-miko-chat-retry" disabled={busy} onClick={onRetry}>{busy ? (retryBusyLabel ?? "Working on it…") : (retryLabel ?? "Try again")}</button>}
    </article>)}
    {!messages.length && emptyMessage && <p className="ask-miko-chat-empty">{emptyMessage}</p>}
    {pendingKind && <article className="ask-miko-chat-message ask_miko ask-miko-chat-progress" role="status" aria-label={progressText} key="progress">
      <strong>{pendingKind === "miko" ? "Miko" : labels.teacher}</strong>
      <p><span className="ask-miko-chat-dots" aria-hidden="true"><i /><i /><i /></span><span className="ask-miko-chat-progress-copy" key={progressText}>{progressText}</span></p>
    </article>}
    {onChoice && !busy && !pendingKind && !retryMessageId && messages.at(-1)?.messageRole === "ask_miko" &&
      <div className="miko-choices">{nextSteps(messages.at(-1)?.messageText ?? "", draft).map(choice =>
        <button key={choice} type="button" onClick={() => onChoice(choice)}>{choice}</button>)}</div>}
    {children}
  </div>;
}
