"use client";
import { useState } from "react";
export function PlaybackPolicy({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  async function change(value: boolean) {
    setBusy(true);
    try {
      const response = await fetch("/api/test-center/playback-policy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pauseEnabled: value }) });
      if (!response.ok) throw new Error();
      setEnabled(value); setMessage("Saved. Applies when a Listening section begins.");
    } catch { setMessage("Could not save. Try again."); }
    finally { setBusy(false); }
  }
  return <section className="ptc-resources-intro"><h2>Listening playback controls</h2><label><input type="checkbox" checked={enabled} disabled={busy} onChange={event => void change(event.target.checked)} /> Allow Play/Pause in Test Center</label><p>When disabled, learners receive an initial Play button and Resume after an interruption. Existing Listening sections retain their setting. Learning activities keep Play/Pause enabled.</p><p role="status">{message}</p></section>;
}
