"use client";
import { useMikoGeneration } from "@/components/use-miko-generation";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AskMikoChatTimeline } from "@/components/ask-miko-chat-timeline";

type Message = { messageId: string; messageRole: "visitor" | "ask_miko"; messageText: string; createdAt: string };
type Teaser = { contractVersion: "ask-miko-teaser-view.v2"; conversationId: string | null; messages: Message[]; exchangeCount: number; teaserExchangeLimit: number; retentionExpiresAt: string | null; sessionExpiresAt: string | null; generatingSince?: string; retryMessageId?: string; errorCode?: string };

export function AskMikoHomepageTeaser() {
  const [teaser, setTeaser] = useState<Teaser>({ contractVersion: "ask-miko-teaser-view.v2", conversationId: null, messages: [], exchangeCount: 0, teaserExchangeLimit: 10, retentionExpiresAt: null, sessionExpiresAt: null });
  const locked = useRef(false);
  const composing = useRef(false);
  const [draft, setDraft] = useState("");
  const [optimisticMessage, setOptimisticMessage] = useState<string | null>(null);
  const [sending, setBusy] = useState(false);
  const since = teaser?.generatingSince;
  const busy = sending || Boolean(since);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useMikoGeneration<Teaser>(since, "/api/ask-miko/teaser", "teaser", (next) => {
    setTeaser(next);
    setNotice("");
    const pending = next.messages.find(message => message.messageId === next.retryMessageId);
    setDraft(pending?.messageText ?? "");

  }, denied => setNotice(denied ? "Muat ulang untuk mengecek percakapanmu." : "Koneksi terputus. Miko akan cek lagi begitu tersambung."));

  useEffect(() => {
    void fetch("/api/ask-miko/teaser", { cache: "no-store" }).then(async (response) => {
      const data = await response.json() as { teaser?: Teaser };
      if (!response.ok || !data.teaser) throw new Error("unavailable");
      setTeaser(data.teaser);
      if (data.teaser.retryMessageId) setDraft(data.teaser.messages.at(-1)?.messageText ?? "");
    }).catch(() => setNotice("Ask Miko is temporarily unavailable. You can try again shortly."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!teaser.sessionExpiresAt) return;
    const delay = Math.max(0, new Date(teaser.sessionExpiresAt).getTime() - Date.now()) + 100;
    const timer = window.setTimeout(() => {
      void fetch("/api/ask-miko/teaser", { cache: "no-store" }).then(async (response) => {
        const data = await response.json() as { teaser?: Teaser };
        if (!response.ok || !data.teaser) return;
        const expired = teaser.conversationId !== null && data.teaser.conversationId === null;
        setTeaser(data.teaser);
        if (expired) {
          if (teaser.retryMessageId) setDraft("");
          setOptimisticMessage(null);
          setNotice("Percakapan 72 jam ini telah berakhir. Kamu bisa mulai percakapan baru.");
        }
      }).catch(() => setNotice("Ask Miko is temporarily unavailable. You can try again shortly."));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [teaser.sessionExpiresAt, teaser.conversationId, teaser.retryMessageId]);

  async function send(retry = false, retryText?: string) {
    const submittedText = (retryText ?? draft).trim();
    if (!submittedText || busy || locked.current) return;
    if (!retry) setOptimisticMessage(submittedText);
    if (!retry && retryText) setDraft(retryText);
    locked.current = true;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/ask-miko/teaser", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "respond-async" }, body: JSON.stringify({ contractVersion: "ask-miko-teaser-request.v1", messageText: submittedText, ...(retry && teaser.retryMessageId ? { retryMessageId: teaser.retryMessageId } : {}) }) });
      const data = await response.json() as { teaser?: Teaser; error?: string };
      if (data.teaser) { setTeaser(data.teaser); setOptimisticMessage(null); }
      if (!response.ok) {
        if (response.status === 429 && data.error === "rate_limited") {
          setOptimisticMessage(null);
          setDraft(retry ? "" : submittedText);
          setNotice("Too many requests. Try again in five minutes.");
          return;
        }
        if (data.error === "session_expired") {
          if (data.teaser) setTeaser(data.teaser);
          setOptimisticMessage(null);
          setDraft(retry ? "" : submittedText);
          setNotice("Percakapan 72 jam ini telah berakhir. Kamu bisa mulai percakapan baru.");
          return;
        }
        if (data.error === "teaser_limit_reached") {
          const latest = await fetch("/api/ask-miko/teaser", { cache: "no-store" });
          const current = await latest.json() as { teaser?: Teaser };
          if (latest.ok && current.teaser) { setTeaser(current.teaser); setOptimisticMessage(null); }
          setNotice("");
          return;
        }
        setNotice(data.error === "provider_unavailable" ? "Miko belum bisa membalas sekarang. Pesanmu tersimpan; coba lagi di bawah pesanmu." : "Pesanmu belum terkirim. Silakan coba lagi.");
        return;
      }
      setDraft("");
    } catch {
      setNotice("Koneksi terputus. Sedang memeriksa apakah pesanmu tersimpan…");
      try {
        const latest = await fetch("/api/ask-miko/teaser", { cache: "no-store" });
        const current = await latest.json() as { teaser?: Teaser };
        if (latest.ok && current.teaser) {
          setTeaser(current.teaser);
          setOptimisticMessage(null);
          if (current.teaser.retryMessageId) setDraft(current.teaser.messages.at(-1)?.messageText ?? draft);
          else if (current.teaser.generatingSince || current.teaser.messages.length > teaser.messages.length) setDraft("");
          setNotice(current.teaser.retryMessageId ? "Pesanmu tersimpan. Kamu bisa mencoba lagi di bawah pesanmu." : "");
        }
      } catch { /* Keep the original retry notice and draft. */ }
    }
    finally { locked.current = false; setBusy(false); }
  }

  const limitReached = teaser.exchangeCount >= teaser.teaserExchangeLimit;
  return <section className="marketing-ask-miko" id="ask-miko" aria-labelledby="ask-miko-title" aria-busy={loading || busy}>
    <div className="marketing-ask-miko-intro">
      <p className="marketing-eyebrow">Coba langsung · TOEFL ITP Level 1</p>
      <h2 id="ask-miko-title">Punya pertanyaan? Tanya Miko.</h2>
      <p>Tanyakan TOEFL ITP Level 1 atau hal lain yang ingin kamu pahami. Miko akan membantu dengan cara yang sesuai dengan pertanyaanmu.</p>
    </div>
    <div className="marketing-ask-miko-card">
      <div className="marketing-ask-miko-notice"><strong>Sebelum mulai</strong><p>Pesanmu akan dikirim ke penyedia AI dan disimpan selama satu tahun untuk peninjauan kualitas. Jangan masukkan nama, alamat, nomor telepon, atau informasi pribadi lainnya.</p></div>
      <div className="marketing-ask-miko-count" aria-label={`Sudah memakai ${teaser.exchangeCount} dari ${teaser.teaserExchangeLimit} kesempatan. Sesi direset setiap tiga hari.`} aria-live="polite">Kesempatan: {teaser.exchangeCount} / {teaser.teaserExchangeLimit} · Sesi direset setiap 3 hari</div>
      {loading && <p className="marketing-ask-miko-status" role="status">Memuat percakapan Ask Miko…</p>}
      <AskMikoChatTimeline draft={draft} onChoice={loading || teaser.exchangeCount >= teaser.teaserExchangeLimit ? undefined : choice => { if (!draft && !composing.current) void send(false, choice); }} messages={[...(!loading && teaser.messages.length === 0 ? [{ messageId: "homepage-welcome", messageRole: "ask_miko" as const, messageText: "Halo, aku Miko. Aku bisa bantu kamu memahami TOEFL ITP Level 1—Grammar/Structure, Reading, Listening, kosakata, dan cara menalar soal. Kirim pertanyaan atau bagian soal yang ingin kamu pahami; kita telusuri bersama." }] : []), ...teaser.messages.map(({ messageId, messageRole, messageText }) => ({ messageId, messageRole: messageRole as "visitor" | "ask_miko", messageText })), ...(optimisticMessage ? [{ messageId: "optimistic-visitor", messageRole: "visitor" as const, messageText: optimisticMessage }] : [])]} labels={{ visitor: "Kamu", learner: "Kamu", teacher: "Pengajar", ask_miko: "Miko" }} locale="id" generatingSince={since} pendingKind={busy ? "miko" : undefined} retryMessageId={teaser.retryMessageId} retryLabel="Coba Miko lagi" retryBusyLabel="Miko lagi berpikir…" onRetry={() => void send(true, teaser.messages.find((message) => message.messageId === teaser.retryMessageId)?.messageText)} busy={busy} ariaLabel="Percakapan Ask Miko" className="marketing-ask-miko-messages" />
      {!limitReached ? <>
        <label className="marketing-ask-miko-label">Tulis pertanyaan<textarea onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={3} placeholder="Contoh: How do I identify the main idea in a reading passage?" disabled={loading || busy || Boolean(teaser.retryMessageId)} /></label>
        <small className="marketing-ask-miko-text-only">Teks saja · Kamu boleh menempelkan soal atau kutipan</small>
        {!teaser.retryMessageId && <button type="button" className="button button-primary" disabled={loading || busy || !draft.trim()} onClick={() => void send()}>{busy ? "Mengirim…" : "Tanya Miko"}</button>}
      </> : <div className="marketing-ask-miko-limit" role="status"><strong>Sepuluh kesempatanmu sudah digunakan.</strong><p>Daftar untuk membuat akun, lalu hubungi kami untuk mendapatkan kode akses kelas. Pendaftaran akun belum berarti kamu terdaftar di kelas.</p><div><Link className="button button-primary" href="/register">Buat akun</Link><a className="marketing-secondary" href="https://wa.me/6281228133278" target="_blank" rel="noreferrer">Hubungi kami di WhatsApp</a></div></div>}
      {notice && <p className="marketing-ask-miko-status" role="status">{notice}</p>}
    </div>
  </section>;
}
