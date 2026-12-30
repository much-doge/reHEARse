import type { ReactNode } from "react";
import "./feedback.css";

const labels = {
  correct: "That’s right",
  incorrect: "Let’s try again",
  partial: "Partly right",
  clue: "A clue",
  revealed: "Answer revealed",
  complete: "Practice complete",
};

type FeedbackKind = keyof typeof labels;
type MarkKind = "correct" | "incorrect" | "revealed" | "selected";

const glyphs = {
  selected: <circle cx="12" cy="12" r="5" fill="currentColor" />,
  correct: <path d="m5 12 4.5 4.5L19 7" />,
  incorrect: <path d="M6 6l12 12M6 18 18 6" />,
  partial: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 0 0 16Z" fill="currentColor" /></>,
  clue: <path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4m-2-4v-6l-2-2m2 2 2-2" />,
  revealed: <><path d="M2 12Q12-3 22 12 12 27 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  complete: <path d="M8 3h8v6q0 6-4 6T8 9ZM8 6H3q0 6 6 6m7-6h5q0 6-6 6m-3 3v6m-5 0h10" />,
  retry: <path d="M4 5v6h6M4 11a8 8 0 1 1 2 7" />,
  next: <path d="M3 12h17m-7-7 7 7-7 7" />,
  listen: <path d="M3 9h4l5-5v16l-5-5H3Zm13-1q4 4 0 8m3-11q6 7 0 14" />,
  hide: <path d="M3 3l18 18M9 6q7-3 13 6l-3 4M5 8l-3 4q6 9 14 6" />,
};

export function StationIcon({ kind }: { kind: keyof typeof glyphs }) {
  return <svg aria-hidden="true" className="station-icon" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {glyphs[kind]}
  </svg>;
}

export function Mark({ kind }: { kind: MarkKind }) {
  return <span className="station-mark" aria-hidden="true"><StationIcon kind={kind} /></span>;
}

export function Feedback({ kind, detail, children }: {
  kind: FeedbackKind;
  detail: string;
  children?: ReactNode;
}) {
  return <div className="station-feedback" data-feedback={kind} role="status" aria-atomic="true">
    <span key={kind} className="station-badge"><StationIcon kind={kind} /></span>
    <div><strong>{labels[kind]}</strong><div>{detail}</div>{children}</div>
  </div>;
}
