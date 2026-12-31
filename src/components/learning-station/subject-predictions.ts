export type Prediction = {
  sentence: string;
  prompt: string;
  target: number[];
  roles: string;
  success: string;
  partial: string;
  extra: string;
  traps?: [number[], string][];
};

const artist = "The artist in the blue shirt checks the time.";
const artistRoles = "Determiner|Head noun|Preposition|Determiner|Adjective|Noun|Verb|Determiner|Noun";
const complete = "Choose the complete subject.";
const auxiliary = "The helping verb starts the verb group. Leave it with the action that follows.";
const agent = "The group after “by” names who does the action. In this passive statement, find the group receiving it.";
const verb = "That reaches into the predicate. Stop before the verb group.";
const head = "Choose just the head noun of the subject.";
const otherClause = "That group belongs to the time clause. Find the subject of the main statement.";

export const predictions = {
  head: {
    sentence: artist, prompt: head, roles: artistRoles, target: [1],
    success: "Artist is the head. The words about clothing identify the artist. Shirt heads only the smaller group after “in”.",
    partial: "Choose a noun.", extra: "Choose just one noun. Leave out the words describing it.",
    traps: [[[5], "Shirt names the clothing inside the phrase. Which noun does that phrase describe?"],
      [[8], "Time is what gets checked. Who does the checking?"]],
  },
  boundary: {
    sentence: artist, prompt: complete, roles: artistRoles, target: [0,1,2,3,4,5],
    success: "The artist in the blue shirt is the whole naming group. “Checks the time” is the predicate.",
    partial: "Which artist? Keep the words that identify the person, including the little word introducing the noun.",
    extra: verb,
  },
  leaves: {
    sentence: "In spring, the new leaves on the tree collect sunlight.", prompt: complete,
    roles: "Preposition|Noun|Determiner|Adjective|Head noun|Preposition|Determiner|Noun|Verb|Noun", target: [2,3,4,5,6,7],
    success: "The head noun is “leaves”. “New” describes the leaves and “on the tree” tells us which ones. “In spring” tells us when.",
    partial: "Which leaves? Keep the description before the noun and the words that identify them after it.",
    extra: verb, traps: [[[0,1], "That tells us when. Which words name the things collecting sunlight?"]],
  },
  reading: {
    sentence: "My older sister is drawing a map.", prompt: complete,
    roles: "Determiner|Adjective|Head noun|Auxiliary|Main verb|Determiner|Noun", target: [0,1,2],
    success: "My older sister is the complete subject. “Is drawing” starts the predicate. The auxiliary and main verb stay together.",
    partial: "Keep the words that tell us whose sister and which sister.", extra: verb, traps: [[[3], auxiliary]],
  },
} satisfies Record<string, Prediction>;

export type Challenge = Prediction & { title: string; model: string };

export const challenges: Challenge[] = [
  { title: "Two possible helpers",
    model: "In “The leader of the teams speaks”, both people and teams can speak. The phrase starting with “of” describes the leader. The singular verb “speaks” fits that one leader.",
    sentence: "The assistants of the manager help visitors.", prompt: head,
    target: [1], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Verb|Noun",
    success: "The head noun is “assistants”. The plural “assistants” goes with “help”. One manager would help too, but we would say “the manager helps”.",
    partial: "Choose one noun.", extra: "Find one noun outside the describing phrase.",
    traps: [[[4], "The manager could help, too. But “of” puts that noun inside a phrase. Which plural noun goes with “help”?"]],
  },
  { title: "One or many?",
    model: "Compare “The roots of one plant absorb water” with “One root of these plants absorbs water”. The verb follows the number of the head, even when the nearest noun has a different number.",
    sentence: "The captain of the players greets the fans.", prompt: complete,
    target: [0,1,2,3,4], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Verb|Determiner|Noun",
    success: "Captain is the head, so we get “greets”. Players could greet fans, but “of the players” identifies the captain here.",
    partial: "Keep both the head group and its identifying phrase. The plural noun inside “of” cannot stand for the whole group.", extra: verb,
  },
  { title: "Who acts?",
    model: "In an active statement, the subject can do the action. “The coach thanks the players.” A passive version starts with the receivers. “The players are thanked by the coach.” The doer is called the agent.",
    sentence: "The young musicians invite the dancers.", prompt: complete,
    target: [0,1,2], roles: "Determiner|Adjective|Head noun|Verb|Determiner|Noun",
    success: "The young musicians do the inviting here. The dancers receive the invitation.",
    partial: "Keep the whole group naming the people who invite someone.", extra: verb,
    traps: [[[4,5], "The dancers could invite someone, but here they receive the invitation. Who sends it?"]],
  },
  { title: "A passive with an agent",
    model: "In “The coach is thanked by the players”, “is thanked” is a passive verb group. The subject receives the thanks. The group after “by” names the agent.",
    sentence: "The visiting authors are welcomed by the students.", prompt: complete,
    target: [0,1,2], roles: "Determiner|Adjective|Head noun|Auxiliary|Main verb|Preposition|Determiner|Noun",
    success: "The visiting authors receive the welcome. “Are welcomed” is the verb group. The students are the agents because they do the welcoming.",
    partial: "Which authors? Keep the words that identify the people receiving the welcome.", extra: verb, traps: [[[5,6,7], agent], [[3], auxiliary]],
  },
  { title: "A passive without an agent",
    model: "“The tickets were collected.” A passive can leave the doer unnamed. We can still find a subject by asking what was collected.",
    sentence: "The paintings in the hall were sold.", prompt: complete,
    target: [0,1,2,3,4], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Auxiliary|Main verb",
    success: "The paintings in the hall were sold. “In the hall” identifies the paintings. We never learn who sold them.",
    partial: "Include the whole group naming what was sold, including the location that identifies it.", extra: verb, traps: [[[5], auxiliary]],
  },
  { title: "Two subjects, two clauses",
    model: "A clause has its own subject and predicate. In “When the bell rings, the children leave”, the first clause tells us when. “The children leave” can stand alone. That is the main clause.",
    sentence: "When the visitors arrive, the museum guides open the doors.",
    prompt: "Choose the complete subject of the main clause with “open”.",
    target: [4,5,6], roles: "Conjunction|Determiner|Noun|Verb|Determiner|Noun|Head noun|Verb|Determiner|Noun",
    success: "The visitors arrive. The museum guides open the doors. “Museum” is a noun describing the guides. Keep it in the main subject.",
    partial: "Which guides? Include their full naming group.", extra: verb, traps: [[[0,1,2,3], otherClause]],
  },
];

export function evaluatePrediction(item: Prediction, picked: number[]): {kind:"correct"|"partial"|"incorrect"; detail:string; marked:number[]} {
  const extra = picked.filter(i => !item.target.includes(i));
  if (extra.length) {
    const trap = item.traps?.find(([indices]) => indices.some(i => extra.includes(i)));
    return { kind: "incorrect", detail: trap?.[1] ?? item.extra, marked: [extra.find(i => trap?.[0].includes(i)) ?? extra[0]] };
  }
  const matched = item.target.every(i => picked.includes(i));
  return { kind: matched ? "correct" : "partial", detail: matched ? item.success : item.partial, marked: picked };
}
