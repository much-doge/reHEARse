import type { ReactNode } from "react";
import type { SubjectLabelMap } from "@/domain/learning-station/subject-labels";
import "./subject-labels.css";

function size(text: string) { return text ? text.split(" ").length : 0; }

// Only expand server-approved, correctly answered constructions.
export function wordRoles(l: SubjectLabelMap | null, words: string[]): string[] {
  if (!l || l.version !== "subject-labels.v1") return [];
  const sentence = [l.opening && l.opening + ",", l.whole, l.verb, l.rest].filter(Boolean).join(" ") + ".";
  if (words.join(" ") !== sentence) return [];
  const roles: string[] = [];
  if (l.opening) roles.push(l.opening.startsWith("Every ") ? "Determiner" : "Preposition", "Noun");
  roles.push("Determiner", ...Array<string>(size(l.adjectives)).fill("Adjective"), "Head noun");
  if (l.modifier) {
    roles.push("Preposition", l.modifier.split(" ")[1] === "two" ? "Numeral" : "Determiner");
    if (size(l.modifier) === 4) roles.push("Adjective");
    roles.push("Noun");
  }
  if (size(l.verb) === 2) roles.push("Auxiliary");
  roles.push("Verb");
  if (l.role === "Destination") roles.push("Preposition");
  if (/\b(the|a) /.test(l.rest)) roles.push("Determiner");
  roles.push(l.role === "How" ? "Adverb" : "Noun");
  return roles.length === words.length ? roles : [];
}

export function SubjectLabels({ labels, tiles }: { labels: SubjectLabelMap; tiles: ReactNode[] }) {
  const start = size(labels.opening);
  const end = start + size(labels.whole);
  const phrase = end - size(labels.modifier);
  const rest = end + size(labels.verb);
  function group(title: string, children: ReactNode, tone: string) {
    return <div role="group" aria-label={title} className={"role-group " + tone}>
      <strong>{title}</strong><div className="role-tiles">{children}</div>
    </div>;
  }
  return <>
    {start > 0 && group("Time", tiles.slice(0, start), "role-detail")}
    {group("Complete subject", <>
      {tiles.slice(start, phrase)}
      {labels.modifier && group("Prepositional phrase · describes “" + labels.head + "”", tiles.slice(phrase,end), "role-phrase")}
    </>, "role-subject")}
    {group(labels.verb.includes(" ") ? "Verb group" : "Verb", tiles.slice(end, rest), "role-action")}
    {group(labels.role, tiles.slice(rest), "role-detail")}
  </>;
}

export function WordTile({ role, index, children }: { role?: string; index: number; children?: ReactNode }) {
  if (!role) return <>{children}</>;
  return <span className="word-tile">
    {children}
    <small aria-hidden="true" className={role === "Head noun" ? "word-role word-head" : "word-role"}
      style={{ animationDelay: Math.min(index, 10) * 24 + "ms" }}>{role}</small>
  </span>;
}
