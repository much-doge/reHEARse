"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { signInUrl } from "@/lib/auth-navigation";
import "./session-notice.css";

type Notice = "checking" | "expired" | "unavailable" | null;

export function SessionNotice() {
  const path = usePathname();
  const search = useSearchParams();
  if (!/^\/(dashboard|test-center|legacy)(\/|$)/.test(path)) return null;
  return <SessionGuard key={path} path={path} destination={path + (search.size ? `?${search}` : "")} />;
}

function SessionGuard({ path, destination }: { path: string; destination: string }) {
  const [notice, setNotice] = useState<Notice>(null);
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    // These pages already require staff on the server. Shared pages learn
    // the role from the initial check. This flag only controls presentation.
    let staff = /^\/test-center\/(teaching|scores|manage)$/.test(path);
    let active = true;
    let pending = false;
    async function check(reason: "background" | "return" | "retry") {
      if (reason === "retry" || (reason === "return" && !staff)) {
        setNotice("checking");
      }
      if (pending) return;
      pending = true;
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
        if (!response.ok) throw new Error("Session check unavailable");
        const session = await response.json();
        if (!active) return;
        if (session.contractVersion !== "auth-session.v1" || typeof session.authenticated !== "boolean")
          throw new Error("Invalid session response");
        staff = session.authenticated && session.staff === true;
        setNotice(session.authenticated ? null : "expired");
      } catch {
        if (active) setNotice("unavailable");
      } finally {
        pending = false;
      }
    }
    retry.current = () => void check("retry");
    const background = () => void check("background");
    const onReturn = () => void check("return");
    const onVisible = () => { if (document.visibilityState === "visible") onReturn(); };
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) onReturn(); };
    background();
    const timer = window.setInterval(background, 15000);
    window.addEventListener("focus", onReturn);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("online", background);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onReturn);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("online", background);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [path]);

  if (!notice) return null;
  return <SessionDialog notice={notice} destination={destination} retry={() => retry.current()} />;
}

function SessionDialog({ notice, destination, retry }: {
  notice: Exclude<Notice, null>; destination: string; retry: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  const checking = notice === "checking";
  const expired = notice === "expired";
  return (
    <dialog ref={dialog} className="session-notice" aria-labelledby="session-title"
      aria-describedby="session-detail" onCancel={(event) => event.preventDefault()}>
      <div aria-live="polite" aria-atomic="true">
        <p className="session-label">{checking ? "Sign-in check" : expired ? "Signed out" : "Connection check"}</p>
        <h2 id="session-title">{checking ? "Checking your sign-in…" : expired ? "Sign in again to continue" : "We couldn’t check your sign-in"}</h2>
        <p id="session-detail">{checking
          ? "Keep this tab open. Once we confirm you’re signed in, you can continue automatically."
          : expired
            ? "Keep this tab open. Sign in with the same account in a new tab, then come back here."
            : "Check your internet connection and try again. Keep this tab open. We’ll also retry automatically."}</p>
      </div>
      {checking ? <p className="session-hint">Switching tabs or windows triggers this security check. You don’t need to refresh.</p>
        : expired ? <a className="button button-primary" href={signInUrl(destination, true)} target="_blank" rel="noopener">Sign in in a new tab ↗</a>
        : <button className="button button-primary" onClick={retry}>Try again</button>}
    </dialog>
  );
}
