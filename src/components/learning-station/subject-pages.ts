// Square brackets pair the visible focus with its explanation. They are never spoken.
export type Scene = "cat" | "dog" | "studio" | "study";
type Example = [sentence: string, caption: string];
export type SubjectPage = {
  topic: string;
  title: string;
  scene: Scene;
  example: Example;
  why: string;
  demo?: [button: string, example: Example, note: string];
  focus?: string;
  check?: boolean;
};

const studio = "At the studio";
const research = "Reading for study";
const basics = "Making a statement";
const names = "Words and their jobs";
const edges = "Where the subject ends";

export const subjectPages: SubjectPage[] = [
  { topic: basics, title: "Who is sleeping?", scene: "cat",
    example: ["[The little orange cat] sleeps.", "Who we’re talking about"],
    why: "A statement tells us something. The subject tells us who or what it is about. Here we name the cat and say what it does. Even without the picture, we know who sleeps.",
    demo: ["Hide the subject", ["[___] sleeps.", "Who sleeps?"], "We know what happens, but we’ve lost the part that names the sleeper."] },
  { topic: basics, title: "A name is only a start", scene: "cat",
    example: ["[The little orange cat]", "Fragment · a group of words on its own"],
    why: "This could be a picture caption. As a statement it’s a fragment, an unfinished thought. We’ve named the cat. We still need a predicate, the part that says something about the subject.",
    demo: ["Finish the thought", ["The little orange cat [sleeps on the books].", "Predicate · what we say about the subject"], "Now we have a complete sentence. The subject names the cat. The predicate tells us what it does and where."] },
  { topic: basics, title: "Can we leave the subject out?", scene: "dog",
    example: ["[The dog] barks.", "A statement"],
    why: "In an ordinary English statement we usually say the subject out loud or write it down. Even when we can see the dog, “Barks.” sounds unfinished.",
    demo: ["Compare a command", ["[Listen] to the dog.", "A command"], "We’re asking someone to do something. In commands, the listener understands “you” even when we don’t say it. We’ll work with statements here."] },
  { topic: basics, title: "Find the verb", scene: "dog",
    example: ["The dog [barks].", "Verb · an action"],
    why: "A verb is a word that can tell us what happens or how things are. Here “barks” names the action. It belongs in the predicate.",
    demo: ["Describe a state", ["The dog [is] small.", "Verb · a state"], "Nothing needs to move. “Is” connects the dog to a description. Ask “What is small?” The answer is still “the dog”."] },
  { topic: names, title: "A noun or a pronoun?", scene: "cat",
    example: ["The [cat] sleeps.", "Noun · names an animal"],
    why: "A noun names a person, place, thing or idea. Artist, studio, clock and time are nouns too. When we already know which cat we mean, we can use a shorter word.",
    demo: ["Use a pronoun", ["[It] sleeps.", "Pronoun · replaces the group “the cat”"], "A pronoun such as it, she or they can stand in for a whole naming group. A complete subject includes every word in the naming group. Sometimes that’s just one word."] },
  { topic: names, title: "A word can change jobs", scene: "studio",
    example: ["The [artist] checks the time.", "Artist · noun in the subject"],
    why: "A word class is a kind of word, like a noun or a verb. A function is a job in a sentence. Here the artist does the checking.",
    demo: ["Switch the job", ["We see the [artist].", "Artist · noun in the object"], "The artist is now the person we see. “The artist” is the object, the group the action reaches. “We” is the subject. Artist is still a noun."] },
  { topic: names, title: "Build a noun phrase", scene: "cat",
    example: ["The little orange [cat] sleeps.", "Head noun · the main word"],
    why: "A phrase is a group of words that work together. In a noun phrase the main word is a noun. Here “cat” tells us what kind of thing we mean.",
    demo: ["See the whole phrase", ["[The little orange cat] sleeps.", "Noun phrase · complete subject"], "All four words work together. Choosing only “cat” finds the head, but leaves part of the subject behind."] },
  { topic: names, title: "Why keep the small words?", scene: "cat",
    example: ["[The] little orange cat sleeps.", "Determiner · which one?"],
    why: "A determiner introduces a noun and helps us identify it. “The” points to a particular cat. “A” could introduce one we haven’t met. “My” tells us whose cat.",
    demo: ["Find the describing words", ["The [little orange] cat sleeps.", "Adjectives · size and colour"], "An adjective describes a noun. These words modify “cat”, meaning they add detail. We keep both adjectives and the determiner in the complete subject."] },
  { topic: edges, title: "Details can follow a noun", scene: "cat",
    example: ["The cat [on] the books sleeps.", "Preposition · shows a relationship"],
    why: "A preposition such as on, in or beside can show how two things are related. “On” connects the cat to the books. We need the words after “on” to know what it rests on.",
    demo: ["Join the words", ["The cat [on the books] sleeps.", "Prepositional phrase · which cat?"], "The preposition and its naming group make a phrase. Here it identifies the cat. “Books” is a noun inside the phrase. The books aren’t sleeping."] },
  { topic: edges, title: "The same words, a different job", scene: "cat",
    example: ["[The cat on the books] sleeps.", "Which cat? · part of the subject"],
    why: "Here “on the books” describes the cat. It is a modifier, a detail attached to another word. We keep it with the noun it describes.",
    demo: ["Move the phrase", ["The cat sleeps [on the books].", "Where does it sleep? · part of the predicate"], "Now the phrase tells us where the sleeping happens. The subject is just “The cat”. Always ask what the phrase describes before deciding where it belongs."] },
  { topic: edges, title: "Does the subject always come first?", scene: "cat",
    example: ["[After lunch], the little orange cat sleeps.", "When? · opening time phrase"],
    why: "“After lunch” sets the time. Lunch is a noun, but lunch can’t be the sleeper. Look for the verb “sleeps” and ask who sleeps.",
    demo: ["Find the sleeper", ["After lunch, [the little orange cat] sleeps.", "Complete subject"], "Leave the time outside. Keep every word that identifies or describes the cat."] },
  { topic: studio, title: "Start with the action", scene: "studio", focus: "watch",
    example: ["The artist in the blue shirt [checks] the time.", "Verb · checks"],
    why: "Two artists are working. One looks at a watch. To find the subject, we first look for the verb. “Checks” tells us what the person does.",
    demo: ["Why leave out “the time”?", ["The artist in the blue shirt checks [the time].", "Object · what gets checked"], "The time is what the artist checks. It doesn’t do the checking."] },
  { topic: studio, title: "Who checks?", scene: "studio", focus: "person",
    example: ["The [artist] in the blue shirt checks the time.", "Start with the person"],
    why: "Put “who” before the action. Who checks the time? An artist does. This gives us a starting word. Now we need enough detail to identify the person." },
  { topic: studio, title: "Which artist?", scene: "studio", focus: "blue",
    example: ["The artist in the [blue] shirt checks the time.", "Look at the two shirts"],
    why: "“The artist” could mean either person in our picture. The words “in the blue shirt” tell us exactly which one. Leaving them out changes what the reader knows.",
    demo: ["Remove the detail", ["[The artist] checks the time.", "A shorter sentence"], "This is a possible sentence, but we have changed the original. Our job is to find the whole subject as written."] },
  { topic: studio, title: "Find the head", scene: "studio", focus: "person",
    example: ["The [artist] in the blue shirt checks the time.", "Head noun · artist"],
    why: "The head is the word the group is built around. We’re talking about a person. “The” introduces that person, and the clothing detail describes them. The head alone is too short." },
  { topic: studio, title: "Attach the clothing detail", scene: "studio", focus: "blue",
    example: ["The artist [in the blue shirt] checks the time.", "Prepositional phrase · describes artist"],
    why: "“In” starts the phrase. “The blue shirt” names the clothing. Together they answer “Which artist?” The entire phrase belongs inside the subject.",
    demo: ["Look inside the phrase", ["The artist in [the blue shirt] checks the time.", "A smaller noun phrase"], "Here “the” introduces the shirt and “blue” describes it. These words stay together after “in”."] },
  { topic: studio, title: "Why not shirt?", scene: "studio", focus: "blue",
    example: ["The artist in the blue [shirt] checks the time.", "Noun inside the phrase"],
    why: "“Shirt” sits closest to “checks”. That makes it tempting. But a shirt can’t check a watch. It names clothing inside a description of the artist.",
    demo: ["Compare the two nouns", ["The [artist] in the blue shirt checks the time.", "Head of the larger group"], "Shirt is the head of the smaller group “the blue shirt”. Artist is the head of the entire subject."] },
  { topic: studio, title: "Draw the boundary", scene: "studio", focus: "whole",
    example: ["[The artist in the blue shirt] checks the time.", "Complete subject · all six words"],
    why: "Start with “The”, keep “artist” and the phrase that identifies the artist, then stop before “checks”. Including the verb would take us into the predicate.",
    demo: ["See the predicate", ["The artist in the blue shirt [checks the time].", "Predicate · what the artist does"], "The subject names the person. The predicate tells us what that person does. Together they make the statement."] },
  { topic: research, title: "A science sentence", scene: "study",
    example: ["After rainfall, the roots of young plants [absorb] water.", "Verb · absorb means take in"],
    why: "Science writing can pack many details into a sentence. Roots are the parts of plants under the soil. Start with the action. What takes in water?",
    demo: ["Trace the action back", ["After rainfall, the [roots] of young plants absorb water.", "Head noun · roots"], "“After rainfall” tells us when. “Plants” is the nearest noun, but “of young plants” tells us which roots. The roots do the absorbing."] },
  { topic: research, title: "Keep the right details", scene: "study", focus: "whole",
    example: ["After rainfall, [the roots of young plants] absorb water.", "Complete subject"],
    why: "“Of” introduces the identifying phrase. Keep it with “roots”. Leave out the opening time, the verb and the object “water”.",
    demo: ["Check with a pronoun", ["After rainfall, [they] absorb water.", "We can replace the whole subject with ‘they’."], "Replacing the whole group is a useful check. If we leave “of young plants” after “they”, the sentence no longer works here."] },
  { topic: research, title: "Try one on your own", scene: "study", check: true,
    example: ["In spring, the new leaves on the tree collect sunlight.", ""],
    why: "Before opening the explanation, say the complete subject aloud or write it on paper. Find the action, ask who or what, then check which details belong. This is a private self-check.",
    demo: ["Compare my answer", ["In spring, [the new leaves on the tree] collect sunlight.", "Complete subject · head noun “leaves”"], "What collects sunlight? The leaves. “New” describes them and “on the tree” tells us which leaves. “In spring” tells us when. Stop before “collect”."] },
  { topic: "Finish", title: "Your method for a new sentence", scene: "cat",
    example: ["After lunch, [the cat on the books] sleeps.", "Complete subject"],
    why: "Find the action or state. Ask who or what. Find the head, then include its whole naming group. Check every extra phrase. Does it identify the subject, or describe when or where something happens?",
    demo: ["Check the two phrases", ["[After lunch], the cat on the books sleeps.", "Time stays outside"], "“After lunch” tells us when. “On the books” identifies the cat. We can return to any example above or move on to guided practice."] },
];
