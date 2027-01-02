import type { ReactNode } from "react";

type Props = {
  ariaLabel: string;
  busy?: boolean;
  description: string;
  closeLabel?: string;
  onClose?: () => void;
  children: ReactNode;
};

export function AskMikoPanel({ ariaLabel, busy = false, description, closeLabel, onClose, children }: Props) {
  return <section className="ask-miko-panel" aria-label={ariaLabel} aria-busy={busy}>
    <header className="ask-miko-panel-heading">
      <div>
        <h2>Ask Miko</h2>
        <p>{description}</p>
      </div>
      {closeLabel && onClose && <button className="ask-miko-panel-close" type="button" onClick={onClose}>{closeLabel}</button>}
    </header>
    {children}
  </section>;
}
