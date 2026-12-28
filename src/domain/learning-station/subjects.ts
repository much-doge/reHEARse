export type Sentence = { subject: string; predicate: string; opener?: string };

export const foundation = {
  unit: "Sentence foundations",
  station: "01.01",
  title: "Find the complete subject",
  example: { subject: "The little orange cat", predicate: "sleeps" },
  contrast: { subject: "The cat", predicate: "sleeps" },
  guided: { subject: "The small black dog", predicate: "runs across the garden" },
} satisfies Record<string, string | Sentence>;

// Each family licenses every combination within it. Nouns and verbs agree by construction.
const families = [
  { groups: ["The young musicians", "The two guitarists", "Our school musicians"], actions: ["rehearse together", "perform on stage"] },
  { groups: ["Two little birds", "The noisy sparrows", "Three white pigeons"], actions: ["land on the roof", "fly past the window", "rest in the shade"] },
  { groups: ["My older brother", "The new student", "Our friendly neighbor"], actions: ["reads a book", "rides a bike", "feeds the cat"] },
  { groups: ["The children near the gate", "The girls in blue shirts", "The boys on the bus"], actions: ["wave to their friends", "laugh together", "sing a song"] },
  { groups: ["The cat on the sofa", "The dog by the door", "The kitten in the basket"], actions: ["wakes up", "stretches slowly", "falls asleep"] },
];

export const examples: Sentence[] = families.flatMap(({ groups, actions }) =>
  groups.flatMap(subject => actions.flatMap(predicate =>
    [undefined, "After lunch,", "Every morning,"].map(opener => ({
      opener, subject: opener ? subject[0].toLowerCase() + subject.slice(1) : subject, predicate,
    })))));

export function words(item: Sentence) {
  return [item.opener, item.subject, item.predicate].filter(Boolean).join(" ").split(" ");
}

export function subjectClue(item: Sentence, picked: number[]) {
  const start = item.opener?.split(" ").length ?? 0;
  const end = start + item.subject.split(" ").length;
  if (!picked.length) return "Find the action first. Who or what does it?";
  if (picked.some(i => i < start)) return "The opening words tell us when. Where does the group doing the action begin?";
  if (picked.some(i => i >= end)) return "You included part of what happens. Try stopping just before the action.";
  if (picked.length < end - start) return "Read the words around your selection. Which ones help tell us exactly who or what?";
  return "Read your group with the action. Can you explain why each word belongs in the group?";
}
