"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Message = { messageId: string; messageRole: "visitor" | "ask_miko"; messageText: string; createdAt: string };
type Teaser = { contractVersion: "ask-miko-teaser-view.v1"; conversationId: string | null; messages: Message[]; exchangeCount: number; teaserExchangeLimit: number; retentionExpiresAt: string | null; retryMessageId?: string; errorCode?: string };

export function AskMikoHomepageTeaser() {
  const [teaser, setTeaser] = useState<Teaser>({ contractVersion: "ask-miko-teaser-view.v1", conversationId: null, messages: [], exchangeCount: 0, teaserExchangeLimit: 3, retentionExpiresAt: null });
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void fetch("/api/ask-miko/teaser", { cache: "no-store" }).then(async (response) => {
      const data = await response.json() as { teaser?: Teaser };
      if (!response.ok || !data.teaser) throw new Error("unavailable");
      setTeaser(data.teaser);
      if (data.teaser.retryMessageId) setDraft(data.teaser.messages.at(-1)?.messageText ?? "");
    }).catch(() => setNotice("Ask Miko is temporarily unavailable. You can try again shortly."))
      .finally(() => setLoading(false));
  }, []);

  async function send(retry = false) {
    if (!draft.trim() || busy) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/ask-miko/teaser", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contractVersion: "ask-miko-teaser-request.v1", messageText: draft.trim(), ...(retry && teaser.retryMessageId ? { retryMessageId: teaser.retryMessageId } : {}) }) });
      const data = await response.json() as { teaser?: Teaser; error?: string };
      if (data.teaser) setTeaser(data.teaser);
      if (!response.ok) {
        if (data.error === "teaser_limit_reached") {
          const latest = await fetch("/api/ask-miko/teaser", { cache: "no-store" });
          const current = await latest.json() as { teaser?: Teaser };
          if (latest.ok && current.teaser) setTeaser(current.teaser);
          setNotice("");
          return;
        }
        setNotice(data.error === "provider_unavailable" ? "Ask Miko could not answer yet. Your message is saved for a retry." : "Ask Miko could not send that message. Please try again.");
        return;
      }
      setDraft("");
    } catch {
      setNotice("Ask Miko is temporarily unavailable. Checking whether your message was saved…");
      try {
        const latest = await fetch("/api/ask-miko/teaser", { cache: "no-store" });
        const current = await latest.json() as { teaser?: Teaser };
        if (latest.ok && current.teaser) {
          setTeaser(current.teaser);
          if (current.teaser.retryMessageId) setDraft(current.teaser.messages.at(-1)?.messageText ?? draft);
          setNotice(current.teaser.retryMessageId ? "Your message was saved. Retry the same exchange when ready." : "");
        }
      } catch { /* Keep the original retry notice and draft. */ }
    }
    finally { setBusy(false); }
  }

  const limitReached = teaser.exchangeCount >= teaser.teaserExchangeLimit;
  return <section className="marketing-ask-miko" id="ask-miko" aria-labelledby="ask-miko-title" aria-busy={loading || busy}>
    <div className="marketing-ask-miko-intro">
      <p className="marketing-eyebrow">Coba langsung · TOEFL ITP Level 1</p>
      <h2 id="ask-miko-title">Punya pertanyaan? Tanya Miko.</h2>
      <p>Tanyakan grammar, Reading, Listening, atau cara memahami sebuah soal. Miko akan mengajakmu memahami konteks, menemukan petunjuk, lalu menalar jawabannya langkah demi langkah.</p>
    </div>
    <div className="marketing-ask-miko-card">
      <div className="marketing-ask-miko-notice"><strong>Sebelum mulai</strong><p>Pesanmu akan dikirim ke penyedia AI dan disimpan selama satu tahun untuk peninjauan kualitas. Jangan masukkan nama, alamat, nomor telepon, atau informasi pribadi lainnya.</p></div>
      <div className="marketing-ask-miko-count" aria-label={`Sudah memakai ${teaser.exchangeCount} dari ${teaser.teaserExchangeLimit} kesempatan`} aria-live="polite">Kesempatan: {teaser.exchangeCount} / {teaser.teaserExchangeLimit}</div>
      {loading && <p className="marketing-ask-miko-status" role="status">Memuat percakapan Ask Miko…</p>}
      <div className="marketing-ask-miko-messages" role="log" aria-label="Percakapan Ask Miko" aria-live="polite" aria-relevant="additions text">
        {!loading && teaser.messages.length === 0 && <article className="marketing-ask-miko-message ask_miko"><strong>Ask Miko</strong><p>Halo, aku Miko. Aku bisa bantu kamu memahami TOEFL ITP Level 1—Grammar/Structure, Reading, Listening, kosakata, dan cara menalar soal. Kirim pertanyaan atau bagian soal yang ingin kamu pahami; kita telusuri petunjuknya bersama, langkah demi langkah.</p></article>}
        {teaser.messages.map((message) => <article key={message.messageId} className={`marketing-ask-miko-message ${message.messageRole}`}><strong>{message.messageRole === "visitor" ? "Kamu" : "Ask Miko"}</strong><p>{message.messageText}</p></article>)}
      </div>
      {busy && <p className="marketing-ask-miko-thinking" role="status">Ask Miko sedang menyiapkan penjelasan…</p>}
      {!limitReached ? <>
        <label className="marketing-ask-miko-label">Tulis pertanyaan<textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={3} placeholder="Contoh: How do I identify the main idea in a reading passage?" disabled={loading || busy || Boolean(teaser.retryMessageId)} /></label>
        <small className="marketing-ask-miko-text-only">Teks saja · Kamu boleh menempelkan soal atau kutipan</small>
        {teaser.retryMessageId ? <button type="button" className="button button-primary" disabled={loading || busy} onClick={() => void send(true)}>{busy ? "Mencoba kembali…" : "Coba lagi"}</button> : <button type="button" className="button button-primary" disabled={loading || busy || !draft.trim()} onClick={() => void send()}>{busy ? "Mengirim…" : "Tanya Ask Miko"}</button>}
      </> : <div className="marketing-ask-miko-limit" role="status"><strong>Tiga kesempatanmu sudah digunakan.</strong><p>Daftar untuk membuat akun, lalu hubungi kami untuk mendapatkan kode akses kelas. Pendaftaran akun belum berarti kamu terdaftar di kelas.</p><div><Link className="button button-primary" href="/register">Buat akun</Link><a className="marketing-secondary" href="https://wa.me/6281228133278" target="_blank" rel="noreferrer">Hubungi kami di WhatsApp</a></div></div>}
      {notice && <p className="marketing-ask-miko-status" role="status">{notice}</p>}
    </div>
  </section>;
}
