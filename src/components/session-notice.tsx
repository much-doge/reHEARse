"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { signInUrl } from "@/lib/auth-navigation";
import "./session-notice.css";

type Notice = "checking" | "retrying" | "expired" | "unavailable" | null;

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
    let staff = /^\/test-center\/(teaching|scores|attempts|manage)$/.test(path);
    let active = true;
    let pending = false;
    async function check(reason: "background" | "return" | "retry") {
      if (reason === "retry" || (reason === "return" && !staff)) {
        setNotice(reason === "retry" ? "retrying" : "checking");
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
  const expired = notice === "expired";
  const unavailable = notice === "unavailable";
  const returning = notice === "checking";
  return (
    <dialog ref={dialog} className="session-notice" data-state={notice}
      aria-labelledby="session-title" aria-describedby="session-detail session-hint"
      onCancel={(event) => event.preventDefault()}>
      <LockIllustration state={notice} />
      <div aria-live="polite" aria-atomic="true">
        <h2 id="session-title">{expired ? "Your session has ended"
          : unavailable ? "This page is locked" : "This page is temporarily locked"}</h2>
        <p id="session-detail">{returning
          ? "You left this page. When you switch tabs, windows or apps, reHEARse checks that you’re still signed in."
          : expired
            ? "This page is locked because you’re signed out. Sign in with the same account in a new tab, then return here."
            : unavailable
              ? "reHEARse couldn’t confirm that you’re still signed in. Check your internet connection, then try again."
              : "You asked us to try again. We’re checking whether you’re still signed in."}</p>
        <p id="session-hint">{expired ? "Keep this tab open."
          : unavailable ? "Don’t close or refresh this page."
          : "Stay on this page. It will unlock automatically once you’re verified."}</p>
      </div>
      {expired && <a className="button button-primary" href={signInUrl(destination, true)} target="_blank" rel="noopener">Sign in again ↗</a>}
      {unavailable && <button className="button button-primary" onClick={retry}>Try again</button>}
    </dialog>
  );
}

function LockIllustration({ state }: { state: Exclude<Notice, null> }) {
  return (
    <svg className="session-art" viewBox="0 0 240 136" aria-hidden="true"
      fill="none" stroke="#1c3046" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="122" cy="120" rx="95" ry="8" fill="#18222b12" stroke="none" />
      <rect x="34" y="14" width="140" height="89" rx="12" fill="#bcd4ff" transform="rotate(-7 104 58)" />
      <rect x="43" y="25" width="143" height="88" rx="11" fill="#fff" />
      <path d="M44 46h141" />
      <path d="M56 36h1m9 0h1m9 0h1" strokeWidth="5" />
      <g stroke="#315ee8" strokeWidth="6">
        {state === "expired" ? <>
          <circle cx="100" cy="69" r="10" />
          <path d="M78 97c3-20 41-20 44 0Z" fill="#dce7ff" />
        </> : state === "checking" ? (
          <path d="M74 70h51l-12-12m12 29H74l12 12" />
        ) : <>
          <path d="M74 70q26-23 52 0M84 81q16-14 32 0M94 92q6-5 12 0" />
          {state === "unavailable" && <>
            <path d="M78 58l43 41" stroke="white" strokeWidth="13" />
            <path d="M78 58l43 41" stroke="currentColor" />
          </>}
        </>}
      </g>
      <path d="M157 81V66a19 19 0 0 1 38 0v15" strokeWidth="13" />
      <path d="M157 81V66a19 19 0 0 1 38 0v15" stroke="#edf3ff" strokeWidth="5" />
      <rect x="144" y="76" width="64" height="48" rx="10" fill="var(--lock)" />
      <path d="M153 86h20" stroke="#fff" opacity=".65" />
      <circle cx="176" cy="98" r="5" fill="#1c3046" />
      <path d="M176 101v9" strokeWidth="6" />
      <path d="M205 44l9-10m-3 23 13-3M25 69l-10-4m11 17-9 4" stroke="currentColor" />
    </svg>
  );
}
