export type Prediction = {
  sentence: string;
  prompt: string;
  target: number[];
  roles: string;
  success: string;
  missing?: Record<number, string>;
  extra: string;
  traps?: [number[], string][];
};

const complete = "Choose the complete subject.";
const auxiliary = "The helping verb starts the verb group. Leave it with the action that follows.";
const agent = "The group after “by” names who does the action. In this passive statement, find the group receiving it.";
const determiner = "Check the start of the subject. Include the determiner that introduces the main noun.";
const phraseStart = "Look for the linking word that joins the description to the head noun.";
const innerDeterminer = "Check inside the describing phrase. Keep the determiner that introduces the noun inside it.";
const verb = "That reaches into the predicate. Stop before the verb group.";
const head = "Choose just the head noun of the subject.";
const otherClause = "That word belongs to the time clause. Who performs the action in the main statement?";

export const predictions = {
  head: {
    sentence: "The painter in the amber shirt holds a brush.", prompt: head, target: [1],
    roles: "Determiner|Head noun|Preposition|Determiner|Adjective|Noun|Verb|Determiner|Noun",
    success: "The head noun is “painter”. The phrase “in the amber shirt” describes the person. “Shirt” heads only the smaller group inside that phrase.",
    extra: "Choose only the noun naming the person. Leave out the words that introduce or describe that person.",
    traps: [[[2,3,4,5], "That word belongs to the clothing description. Which noun does the description tell you about?"],
      [[7,8], "That belongs to the group naming what is held. Who holds it?"],
      [[6], "That word tells you the action. Find the noun naming the person doing it."]],
  },
  boundary: {
    sentence: "The little cat on the books is asleep.", prompt: complete, target: [0,1,2,3,4,5],
    roles: "Determiner|Adjective|Head noun|Preposition|Determiner|Noun|Verb|Adjective",
    success: "“The little cat on the books” identifies the sleeper. The state verb “is” starts the predicate. “Asleep” describes the state.",
    missing: {2: "Find the noun naming the animal. The phrase about its location describes that noun.",
      0: determiner, 1: "Keep the adjective that tells us the animal’s size.", 3: phraseStart,
      4: innerDeterminer, 5: "Finish the phrase by naming what the animal rests on."},
    extra: "That describes the animal’s state. Keep the description after the state verb in the predicate.",
    traps: [[[6], "The state verb links the animal to its description. Stop before that verb."]],
  },
  pronoun: {
    sentence: "They are artists.", prompt: complete, target: [0],
    roles: "Pronoun|Verb|Noun",
    success: "“They” stands for both people. This pronoun is the whole subject. “Are artists” tells us their job.",
    extra: "The job comes after the state verb. Which word stands for the people whose job we learn?",
    traps: [[[1], "The state verb links the people to their job. Stop before the verb."]],
  },
  leaves: {
    sentence: "In spring, the new leaves on the tree collect sunlight.", prompt: complete,
    roles: "Preposition|Noun|Determiner|Adjective|Head noun|Preposition|Determiner|Noun|Verb|Noun", target: [2,3,4,5,6,7],
    success: "The head noun is “leaves”. “New” describes the leaves and “on the tree” tells us which ones. “In spring” tells us when.",
    missing: {2: determiner, 3: "Keep the adjective before the noun. It tells us about age.",
      4: "Which plural noun names the things collecting sunlight? Look outside the phrase about location.",
      5: phraseStart, 6: innerDeterminer, 7: "Finish the location phrase. What do these things grow on?"},
    extra: verb, traps: [[[0,1], "That word belongs to the phrase telling us when. Which words name the things collecting sunlight?"]],
  },
  reading: {
    sentence: "My older sister is drawing a map.", prompt: complete,
    roles: "Determiner|Adjective|Head noun|Auxiliary|Main verb|Determiner|Noun", target: [0,1,2],
    success: "My older sister is the complete subject. “Is drawing” starts the predicate. The auxiliary and main verb stay together.",
    missing: {0: "Keep the word that tells us whose relative this is.", 1: "Keep the adjective that compares ages.",
      2: "Keep the noun that names the family member doing the drawing."}, extra: verb, traps: [[[3], auxiliary]],
  },
} satisfies Record<string, Prediction>;

export type Challenge = Prediction & { title: string; model: string };

export const challenges: Challenge[] = [
  { title: "Two possible helpers",
    model: "In “The leader of the teams speaks”, both people and teams can speak. The phrase starting with “of” describes the leader. The singular verb “speaks” fits that one leader.",
    sentence: "The assistants of the manager help visitors.", prompt: head,
    target: [1], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Verb|Noun",
    success: "The head noun is “assistants”. The plural “assistants” goes with “help”. With just one manager as the subject, we would say “the manager helps”.",
    extra: "Choose just the noun naming who gives help. Leave out the word introducing that noun.",
    traps: [[[4], "The manager could help too, but the phrase beginning with “of” describes another noun. Which plural noun before the verb does it describe?"],
      [[6], "These people receive help. Which noun before the verb names the people giving help?"],
      [[5], "That is the action here. Which noun names the people doing it?"],
      [[2,3], "That word belongs to the phrase beginning with “of”. Which noun does that phrase describe?"]],
  },
  { title: "One or many?",
    model: "Compare “The roots of one plant absorb water” with “One root of these plants absorbs water”. The verb follows the number of the head, even when the nearest noun has a different number.",
    sentence: "The captain of the players greets the fans.", prompt: complete,
    target: [0,1,2,3,4], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Verb|Determiner|Noun",
    success: "The head noun is “captain”, so we get “greets”. Players could greet fans, but “of the players” identifies the captain here.",
    missing: {0: determiner, 1: "The singular verb points to one person. Look for the noun outside the phrase beginning with “of”.",
      2: phraseStart, 3: innerDeterminer, 4: "Complete the phrase identifying whose leader this is."}, extra: verb,
    traps: [[[6,7], "That group names the people being greeted. Who greets them?"]],
  },
  { title: "Who acts?",
    model: "In an active statement, the subject can do the action. “The coach thanks the players.” In this passive version the subject receives the thanks. “The players are thanked by the coach.” The doer is called the agent.",
    sentence: "The young musicians invite the dancers.", prompt: complete,
    target: [0,1,2], roles: "Determiner|Adjective|Head noun|Verb|Determiner|Noun",
    success: "The young musicians do the inviting here. The dancers receive the invitation.",
    missing: {0: determiner, 1: "Include the adjective describing the age of the people giving the invitation.",
      2: "Keep the noun naming the people who send the invitation."}, extra: verb,
    traps: [[[4,5], "The dancers could invite someone, but here they receive the invitation. Who sends it?"]],
  },
  { title: "A passive with an agent",
    model: "In “The coach is thanked by the players”, “is thanked” is a passive verb group. The subject receives the thanks. The group after “by” names the agent.",
    sentence: "The visiting authors are welcomed by the students.", prompt: complete,
    target: [0,1,2], roles: "Determiner|Adjective|Head noun|Auxiliary|Main verb|Preposition|Determiner|Noun",
    success: "The visiting authors receive the welcome. “Are welcomed” is the verb group. The students are the agents because they do the welcoming.",
    missing: {0: determiner, 1: "Keep the adjective before the noun. It describes the people who have come as guests.",
      2: "Find the noun naming the people who receive the welcome."}, extra: verb, traps: [[[5,6,7], agent], [[3], auxiliary]],
  },
  { title: "A passive without an agent",
    model: "“The tickets were collected.” A passive can leave the doer unnamed. We can still find a subject by asking what was collected.",
    sentence: "The paintings in the hall were sold.", prompt: complete,
    target: [0,1,2,3,4], roles: "Determiner|Head noun|Preposition|Determiner|Noun|Auxiliary|Main verb",
    success: "The paintings in the hall were sold. “In the hall” identifies the paintings. We never learn who sold them.",
    missing: {0: determiner, 1: "Which noun names the things sold? The location tells us which ones.",
      2: phraseStart, 3: innerDeterminer, 4: "Finish the phrase by naming the location of the things sold."}, extra: verb, traps: [[[5], auxiliary]],
  },
  { title: "Two subjects, two clauses",
    model: "Each clause here has its own subject and predicate. In “When the bell rings, the children leave”, the first clause tells us when. “The children leave” can stand alone. That is the main clause.",
    sentence: "When the visitors arrive, the museum guides open the doors.",
    prompt: "Choose the complete subject of the main clause with “open”.",
    target: [4,5,6], roles: "Conjunction|Determiner|Noun|Verb|Determiner|Noun|Head noun|Verb|Determiner|Noun",
    success: "The visitors arrive. The museum guides open the doors. “Museum” is a noun describing the guides. Keep it in the main subject.",
    missing: {4: "Check the start of the main clause. Keep the little word introducing its subject.",
      5: "One noun tells us where these people work. Include that detail too.",
      6: "Find the noun naming the people who open the doors. The place alone cannot do that."}, extra: verb,
    traps: [[[0,1,2,3], otherClause], [[8,9], "That group names what gets opened. Who opens it?"]],
  },
];

export function evaluatePrediction(item: Prediction, picked: number[]): {kind:"correct"|"partial"|"incorrect"; detail:string; marked:number[]} {
  const extra = picked.filter(i => !item.target.includes(i)).sort((a, b) => a - b);
  if (extra.length) {
    const trap = item.traps?.find(([indices]) => indices.some(i => extra.includes(i)));
    return { kind: "incorrect", detail: trap?.[1] ?? item.extra, marked: [extra.find(i => trap?.[0].includes(i)) ?? extra[0]] };
  }
  // A pupil may select only an embedded noun. Help them find the head before the details.
  const roles = item.roles.split("|");
  const headIndex = roles.indexOf("Head noun");
  const missing = headIndex >= 0 && !picked.includes(headIndex)
    ? headIndex : item.target.find(i => !picked.includes(i));
  if (missing !== undefined) {
    const hint = item.missing?.[missing] ?? item.prompt;
    const singleDeterminer = picked.length === 1 && roles[picked[0]] === "Determiner" &&
      item.target.some(i => i !== picked[0] && roles[i] === "Determiner");
    const context = singleDeterminer
      ? picked[0] < headIndex
        ? "This word starts the whole subject. "
        : "This word introduces a noun inside the describing phrase. "
      : "";
    return { kind: "partial", detail: context + hint, marked: picked };
  }
  return { kind: "correct", detail: item.success, marked: picked };
}
