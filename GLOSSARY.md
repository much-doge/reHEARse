# reHEARse and ProTEFL Test Center

This glossary defines product and assessment terms shared by the reHEARse
learning environment and the separately bounded ProTEFL Test Center.

## Ask Miko

**Ask Miko**: The learner-facing AI tutor for authored Learning Station
materials and practice, course questions, and completed Test Center question
review. It speaks directly to the learner and does not score, place, or make
formal judgments about the learner.
_Avoid_: Ask Clippy (the existing teacher-only pilot)

**Course profile**: A named course scope with its supported content and
approved learning resources.

**Approved learning resource**: A reviewed source that Ask Miko may recommend
as further reading for a course profile.

**Further reading**: A suggested concept or link that extends an Ask Miko
explanation; links must come from approved learning resources.

**Follow-up invitation**: A specific next step Miko offers a learner in the
current conversation, such as trying a related example or comparing two forms.
It is distinct from a further-reading recommendation.

**Quick reply**: A suggested response to a specific Miko message that a learner
or homepage visitor can select. The suggestion itself is not a sent message.

**Teaser exchange**: One visitor prompt paired with the corresponding Ask Miko
reply in the public homepage experience, including a generated scope redirect.

**Homepage welcome**: A static introductory message shown in the public Ask
Miko teaser before the visitor's first prompt, introducing Miko and its TOEFL
ITP Level 1 help.

**Scope redirect**: A brief Ask Miko response to an unrelated request that
restates its supported learning scope and invites a related question.

**Scaffolded explanation**: A learner-facing explanation that connects a
concept to relevant source evidence and reasoning in manageable steps, with
depth matched to the topic's complexity. It may begin with the concept's wider
role or with a direct answer, depending on what the learner asks.

**Ask Miko conversation**: An ordered, saved interaction associated with one
homepage teaser session or one completed Test Center question.
_Avoid_: thread

**Test Center question conversation**: An Ask Miko conversation associated
with one question in a completed attempt and shared by that learner and their
assigned teacher.

**Learning Station conversation**: A learner-only Ask Miko conversation scoped
to one lesson stage and authored revision. In Practice, it is further scoped
to one learner-owned run and question. It does not appear in teacher or admin
projections.

**Saved Practice evidence**: A server-recorded answer, revision, uncertainty,
clue, or reveal event for one Practice question. Unsaved word selections stay
in the browser and are not part of Miko's context.

**Answer release**: The answer text and basis that Miko may use after the
existing Practice reveal event when the learner explicitly asks for the answer.
A saved response supplies selection, outcome and released feedback for
scaffolding; it does not release the keyed answer. A clue request stays a clue,
and unreleased answers are withheld from provider context.

**Conversation message**: One visitor, learner, teacher, or Ask Miko turn in
an Ask Miko conversation.

**Listening transcript**: The English words reviewed from a listening recording
and used as source context for a Test Center question.

In the homepage archive, use **conversation** or **chat** for saved visitor and
Ask Miko messages. The legacy internal name “teaser transcript” means this
text chat; it does not mean a listening transcript or audio recording.

**Teacher reply**: A teacher-authored message in a learner-visible Test Center
Ask Miko conversation.

**Teaser limit**: The maximum number of visitor prompts allowed in one public
Ask Miko browser session.

## Test Center assessment

**Learner**: A person using reHEARse or the course companion to learn.
_Avoid_: “student” in new product copy and Ask Miko contracts; preserve
established legacy identifiers at compatibility boundaries.

**Candidate**: A learner acting as the test taker in a formal Test Center
assessment.

**Assignment**: A teacher-issued grant that lets a candidate access a Test
Center resource.

**Attempt history**: Staff workspace for assigned diagnostic sittings. Each
original sitting is one row, with section resets and practice retakes nested
under it. Account and package browsing group those same sittings.

**Needs attention**: A filter for follow-up and recent recorded activity.
A matching attempt says nothing about proficiency or current online status.

**Test Center package**: The immutable directory of versioned question,
instruction, key, score, timing and transcript files plus its manifest. A
package is not the same thing as a catalogue resource or an assignment.

**Package revision**: An append-only, immutable correction of the same
learner-facing package identity. Existing attempts keep their pinned revision;
a revision is not a duplicate package, reset or permission grant (D072).

**Registration**: Adding a package descriptor and its loader/test wiring so the
application can resolve a package code. Registration does not publish the
package or create an assignment.

**Publication**: The database resource/version status that makes a registered
package visible to the authenticated catalogue. Publication does not create an
assignment.

**Delivery object**: The exact audio bytes stored outside the application image
and addressed by `listeningAudioObject.storageKey`, SHA-256 and byte count.

**Question timing map**: The versioned per-question record of context, spoken
cue, answer-window and section-boundary milliseconds on the original audio
clock.

**Authoritative playback timeline**: The single persisted original-audio-clock
state for a Listening attempt, including its active selected question, group,
position, mode, and stopped/playing state. Recovery restores this state exactly.

**Selected question**: A question in the attempt’s eligible set. A focused
retake can select several questions. A shared preview includes only eligible
items. Audio for any other item, including its spoken number, is excluded.

**Listening boundary evidence**: Human-verified exact original-clock offsets
for every question cue, group, response window, directions, sample, transition,
and closing on the same audio asset used by the browser. Estimates and
representative sampling do not satisfy this evidence requirement.

**Context start**: The shared conversation or talk start for a Part B/C group;
`contextStartMs` in the timing map.

**Spoken question cue**: The individual spoken prompt start for one question;
`spokenQuestionClipStartMs`, falling back to `questionAudioStartMs` only when
the item has no separate cue.

**Attempt**: One immutable run of an assigned Test Center assessment, including
its submitted responses and result.

**Question**: One numbered prompt in a Test Center assessment, including its
associated answer options and any required passage or listening context.
_Avoid_: item when referring to a numbered Test Center question

**Section**: One of the assessment's named parts: Listening, Structure, or
Reading.

**Answer key**: The versioned mapping from each question to its keyed option.

**Selected option**: The lettered answer option chosen by a candidate for a
question.

**Omitted question**: A question with no selected option when the attempt is
completed.

**Source-backed score conversion**: A converted section or total range taken
from the scoring table for the exact Test Center form.

**Estimated score conversion**: A converted practice range calculated from an
explicitly approved compatible crosswalk when the exact form has no value for
the raw score. It must name the crosswalk and must not be presented as an
official TOEFL score or placement judgment.

**Source context**: The original English transcript or passage that grounds a
question and its explanation.

**Miko**: The tutor character who speaks with the learner. Ask Miko / Tanya Miko
is the title of the tutoring feature.

**Ask Miko chat**: The learner/teacher conversation surface for one Test Center
question, presented as an ordered stream of role-labelled message bubbles with
an attached message composer.

**Message composer**: The text-entry area and send control used to append a
message to an Ask Miko chat. Enter creates a new line; Shift+Enter submits.

## Learning Station

**Learning Station**: A learning activity for practicing one specific skill at
a time, independently or with a teacher.

**Station**: A single topic within Learning Station. A learner performs one
observable action across varied examples and receives guidance on that action.

**Learning Station block**: A reusable unit of instructional content or
interaction, such as an example, illustration, clue or question. A block can
be included, omitted, revisited and arranged with other blocks without changing
its meaning.

**Station composition**: One learner-chosen arrangement of Learning Station
blocks. It is a usable path through the material, not a required sequence.

**Body without Organs (Learning Station)**: The design commitment that blocks,
examples, relations and activities can form different useful arrangements
without a compulsory linear lesson sequence. Keep one grammar decision in
focus while allowing the route through it to remain open.
