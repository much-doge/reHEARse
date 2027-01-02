"use client";

import { useEffect, useRef } from "react";

type Props = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  lockedDraft?: boolean;
  busy?: boolean;
  retryPending?: boolean;
  label: string;
  helpText: string;
  placeholder?: string;
  sendLabel: string;
  busyLabel: string;
  retryGuidance: string;
  buttonClassName?: string;
  className?: string;
  labelClassName?: string;
};

function resize(element: HTMLTextAreaElement | null) {
  if (!element) return;
  element.style.height = "auto";
  const maxHeight = 144;
  element.style.height = `${Math.min(element.scrollHeight, maxHeight)}px`;
  element.style.overflowY = element.scrollHeight > maxHeight ? "auto" : "hidden";
}

export function AskMikoComposer({ draft, onDraftChange, onSend, disabled = false, lockedDraft = false, busy = false, retryPending = false,
  label, helpText, placeholder, sendLabel, busyLabel, retryGuidance, buttonClassName = "", className = "", labelClassName = "" }: Props) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);
  useEffect(() => { resize(textarea.current); }, [draft]);
  return <div className={`ask-miko-composer ${className}`}>
    <label className={`ask-miko-composer-label ${labelClassName}`}>
      <span>{label} <small>{helpText}</small></span>
      <textarea
        ref={textarea}
        value={draft}
        onChange={(event) => { onDraftChange(event.currentTarget.value); resize(event.currentTarget); }}
        onCompositionStart={() => { composing.current = true; }}
        onCompositionEnd={() => { composing.current = false; }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.shiftKey && !event.nativeEvent.isComposing && !composing.current) {
            event.preventDefault();
            onSend();
          }
        }}
        aria-keyshortcuts="Shift+Enter"
        maxLength={4000}
        rows={1}
        placeholder={placeholder}
        disabled={disabled || lockedDraft || busy || retryPending}
      />
    </label>
    {retryPending ? <span className="ask-miko-composer-retry-guidance">{retryGuidance}</span> :
      <button className={buttonClassName} type="button" disabled={disabled || busy || retryPending || !draft.trim()} onClick={onSend}>
        {busy ? busyLabel : sendLabel}
      </button>}
  </div>;
}
