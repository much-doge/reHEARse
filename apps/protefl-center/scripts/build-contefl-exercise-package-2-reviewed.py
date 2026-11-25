#!/usr/bin/env python3
"""Build the immutable reviewed edition of TOEFL Exercise Package 2.

This script performs no database writes and never publishes. It materializes a
new immutable runtime package from the ignored private takeout. Source-exact,
source-reconstructed, and transcript-inferred content remain distinguished in
the teacher provenance artifact.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
from pathlib import Path


CODE = "toefl-exercise-package-2-reviewed"
FORM = "TOEFL Exercise Package 2 — Reviewed"


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def item(number: int, prompt: str, options: list[str], part: str | None = None) -> dict:
    result = {
        "number": number,
        "prompt": prompt,
        "options": dict(zip("ABCD", options, strict=True)),
        "sourcePage": 0,
    }
    if part:
        result["part"] = part
    return result


LISTENING_ROWS = [
    (1, "How do the students plan to prepare for the exam?", ["Review their lecture notes.", "Reread chapters that were not discussed in class.", "Compare their notes with Professor Martin's notes.", "Divide the topics and study separately."], "A"),
    (2, "What does the man imply about the backpack?", ["He received it as a gift.", "He bought it during a new store's opening sale.", "He ordered it from a campus catalog.", "He has owned it for a long time."], "B"),
    (3, "What does the man mean?", ["The university recently changed its delivery schedule.", "The woman should ask someone who receives mail regularly.", "The mail problem probably affects only the woman.", "He lacks the experience needed to answer her question."], "D"),
    (4, "What does the woman imply?", ["She will go to the party.", "She has to work tonight.", "She has no plans for this afternoon.", "She does not know the other student's roommate."], "A"),
    (5, "What will the man probably do?", ["Order another full meal.", "Refuse the cake because of his diet.", "Eat some of the birthday cake.", "Take the cake home for later."], "C"),
    (6, "What will the man probably do?", ["Lend the woman some money.", "Get the woman's purse.", "Invite the woman to lunch next week.", "Pay for the woman's lunch."], "D"),
    (7, "What does the woman imply?", ["Only white is available in that style.", "Blue shirts cost more than white shirts.", "The customer should select a different style.", "She will look for blue but is suggesting white as an alternative."], "D"),
    (8, "What does the woman imply?", ["The concert was better than she expected.", "The band performed better the first time she heard it.", "She had always expected an excellent concert.", "The concert was too warm and crowded."], "A"),
    (9, "What does the woman imply?", ["The notes should be returned after the final exam.", "She missed important information in chemistry class.", "The final exam has been postponed for a week.", "The delay in returning the notes is not a problem."], "D"),
    (10, "What does the man mean?", ["He was annoyed by the long wait.", "He used the waiting time pleasantly.", "He had no time to read his magazine.", "He arrived only a few minutes earlier."], "B"),
    (11, "What does the woman imply?", ["The stain is hardly noticeable.", "The dorm is too far away to visit now.", "The stain will disappear without being cleaned.", "The coffee probably did not cause the stain."], "A"),
    (12, "What does the man imply?", ["The sweater is new and expensive.", "He is angry about the accident.", "The spill does not matter much because the sweater is old.", "He wants the woman to replace the sweater."], "C"),
    (13, "What does the woman mean?", ["She will run if she can leave her part-time job.", "She thinks another candidate is better qualified.", "Her classmates have already nominated her.", "Her current schedule is too full for the position."], "D"),
    (14, "What does the man imply?", ["He was the main subject of the news report.", "He deliberately arranged to be interviewed.", "His television appearance was brief and incidental.", "He did not know the news was being recorded."], "C"),
    (15, "What does the woman suggest the man do?", ["Drop Professor Morris's class.", "Buy the books directly from Professor Morris.", "Borrow all the books from the library.", "Ask former students whether they will sell their books."], "D"),
    (16, "What does the man mean?", ["The sunglasses are currently unavailable at the campus store.", "The sunglasses are now available only at their regular price.", "The woman can reserve a pair after the sale.", "Another campus store still has the sunglasses."], "A"),
    (17, "What does the man imply?", ["The woman should complain to the restaurant manager.", "The woman should ask the waiter for a different meal.", "The food always tastes unusual there.", "He will finish the woman's dinner."], "B"),
    (18, "What does the man imply?", ["He no longer needs the notes.", "He is relieved that the report was canceled.", "He was concerned because he needs the notes for a report due soon.", "He tried to contact the woman three days ago."], "C"),
    (19, "What does the man imply?", ["He may take Professor Miller's public-speaking class.", "He has decided never to give another oral report.", "Professor Miller does not teach public speaking anymore.", "He thinks the woman's advice will not help."], "A"),
    (20, "What does the woman mean?", ["The novels are exactly what she expected.", "She finds the history novels unexpectedly enjoyable.", "She would rather read a different kind of novel.", "She expected the novels to be assigned in literature class."], "B"),
    (21, "What can be inferred about the woman?", ["She is a campus police officer.", "She has permission to use the reserved space.", "She has probably parked illegally and may receive a ticket.", "She has just renewed her parking sticker."], "C"),
    (22, "What does the man mean?", ["He sold his truck to his father.", "His truck stopped working, so he is borrowing his father's car.", "He prefers his father's car to a truck.", "He can now afford to buy a new car."], "B"),
    (23, "What does the man mean?", ["He missed the bus completely.", "He got off the bus at the wrong stop.", "The bus did not stop at Second Street.", "He waited at Second Street for an hour."], "B"),
    (24, "What does the woman imply the man should do?", ["Consider a size that allows for shrinkage.", "Ask for a medium shirt made from another material.", "Wait until the shirts are discounted further.", "Wash the shirt before deciding whether to buy it."], "A"),
    (25, "What does the woman imply?", ["She has already hired the recommended guide.", "Her family will make the arrangements, so she does not need a guide.", "She will postpone her trip to San Francisco.", "Her family does not know San Francisco well."], "B"),
    (26, "What can be inferred from the conversation?", ["Mary had not planned to attend the seminar.", "Mary had been ill for several weeks.", "Mary forgot about the seminar.", "Mary was not able to attend the seminar."], "D"),
    (27, "What does the professor mean?", ["The articles are no longer required.", "She will investigate why the reserve articles are unavailable.", "The student searched in the wrong part of the library.", "She will postpone the papers until the articles are returned."], "B"),
    (28, "What does the man imply?", ["He knows every ingredient in the stew.", "His roommate follows the same recipe each time.", "His roommate improvises with vegetables bought on sale.", "The stew will probably not contain vegetables."], "C"),
    (29, "What does the man mean?", ["The next bus leaves at nine o'clock.", "The buses are running an hour late.", "The woman should wait another hour.", "He is unsure when the next bus leaves."], "A"),
    (30, "What can be inferred about the man?", ["He does not know anything about engineering.", "He wants the woman to postpone the talk.", "He has not finished preparing for his presentation.", "He regularly gives talks to high-school students."], "C"),
    (31, "Why was the new program started?", ["The students needed off-campus jobs.", "The theater department needed more talented students.", "The opera company was looking for volunteers.", "The new dean thought it would provide good experience for the students."], "D"),
    (32, "What will the students involved in the new program do?", ["Work with an opera troupe.", "Work part-time for the dean.", "Perform on the radio.", "Submit their suggestions to the dean."], "A"),
    (33, "What is required of students participating in the program?", ["A good singing voice.", "A commitment to the project for two semesters.", "An academic concentration in theater arts.", "A certain grade point average."], "C"),
    (34, "What did the woman think of the new wing of the museum?", ["She was impressed by it.", "It was a waste of money.", "She was amazed it had opened so soon.", "She did not like it as much as the other wings."], "A"),
    (35, "How had the man learned about the museum?", ["He took a tour of the city.", "He read about it.", "He wrote an article about it.", "He worked there as a guide."], "B"),
    (36, "According to the woman, what do the paving stones, skylights, and mobile have in common?", ["They came from the original wing.", "They are made of the same material.", "They are similar in shape.", "They were designed by the same person."], "C"),
    (37, "What was the problem with the original mobile?", ["It was made of aluminum.", "It was not large enough.", "It would not move in the wind.", "It was too heavy to put up."], "D"),
    (38, "What is the purpose of the talk?", ["To review material that will be on a test.", "To introduce a new professor.", "To explain changes in the schedule.", "To describe the contents of a paper."], "C"),
    (39, "At what point during the semester does this talk take place?", ["At the beginning.", "In the middle.", "One week before the end.", "At the end."], "B"),
    (40, "What did Professor Andrews agree to do?", ["Administer an examination.", "Present a conference paper.", "Explain next week's schedule.", "Take attendance in class."], "A"),
    (41, "What will occur at next Wednesday's class time?", ["A regular class will be given.", "An optional review class will be given.", "An exam will be given.", "Class will be canceled."], "B"),
    (42, "Why was the student in British Columbia?", ["To study its geography.", "To help at an archaeological dig.", "To take a vacation with friends.", "To do research for a physics project."], "B"),
    (43, "What did the student find so unusual about the rainbow he saw?", ["Its shape.", "Its size.", "Its location.", "Its brightness."], "A"),
    (44, "What was inside the large circle?", ["Smaller circles.", "Bands of color.", "A large white disc.", "Curved legs of light."], "C"),
    (45, "What did the cook say about the phenomenon the student had seen?", ["It had never been seen before.", "It was in the student's imagination.", "It would stay there for days.", "It was fairly common."], "D"),
    (46, "What did the cook call the phenomenon?", ["A halo.", "A sunspot.", "A sun dog.", "A rainbow."], "C"),
    (47, "What is the talk mainly about?", ["A comparison of fish to warm-blooded animals.", "The difference between saltwater and freshwater environments.", "The importance of fish to human beings.", "How water has affected the development of fish."], "D"),
    (48, "What does the speaker mention as a problem that water presents to fish?", ["It cannot be compressed.", "It is often polluted.", "Its temperature often fluctuates dramatically.", "It limits their size."], "A"),
    (49, "The speaker compares a fish's movement with that of what creature?", ["A whale.", "A human.", "A snake.", "A snail."], "C"),
    (50, "What aspect of a fish does the speaker discuss in the most detail?", ["Its skeleton.", "Its shape.", "Its senses.", "Its body temperature."], "B"),
]


GRAMMAR_COMPLETION = [
    (1, "The musical comedy Oklahoma did much to expand the potential of the musical stage, and it encouraged others to attempt _____.", ["original themes", "to original themes", "that were original themes", "how original themes"], "A"),
    (2, "Despite its fishlike form, the whale is _____ and will drown if submerged too long.", ["an animal breathes air that", "an animal that breathes air", "an animal breathes air", "that an animal breathes air"], "B"),
    (3, "The saguaro, found in desert regions in the southwestern United States, _____ cactus in the world.", ["is the largest", "the largest", "that is the largest", "the largest that is a"], "A"),
    (4, "It is said that United States literature _____ individuality and identity in the twentieth century, after long imitation of European models.", ["was achieved", "achieved", "to achieve", "achieving"], "B"),
    (5, "Lucy Stone, _____ first feminists in the United States, helped organize the American Woman Suffrage Association in 1869.", ["the one", "who was the", "another", "one of the"], "D"),
    (6, "_____ including climate, mineral content, and the permanency of surface water, wetlands may be mossy, grassy, scrubby, or wooded.", ["Depending on many factors", "Many factors depending on", "Factors depending on many", "On many factors depending"], "A"),
    (7, "Duke Ellington's orchestra, _____ his own often complex compositions, made many innovations in jazz.", ["he played", "playing", "that it played", "was playing"], "B"),
    (8, "The term ‘ice age’ refers to any of several periods of time when glaciers covered considerably more of Earth's surface _____.", ["as is today", "than today is", "than they do today", "that today"], "C"),
    (9, "From colonial times, United States property owners agreed to tax themselves on the theory _____ directly from services that the government could provide.", ["property owners benefited so that", "why property owners benefited", "that if property owners benefited", "that property owners benefited"], "D"),
    (10, "Helium is not flammable and, next to hydrogen, is _____.", ["known the lightest gas", "lightest the known gas", "the lightest gas known", "the known gas lightest"], "C"),
    (11, "Wild eagles that survive to adulthood are believed _____ from 20 to 30 years.", ["live", "to live", "they live", "their living"], "B"),
    (12, "Portland, _____, is located primarily on two hilly peninsulas overlooking Casco Bay and its many islands.", ["which Maine's largest city", "Maine's largest city where", "is Maine's largest city", "Maine's largest city"], "D"),
    (13, "_____ widely used in the chemical industry, sodium carbonate is principally consumed by the glass industry.", ["Despite", "Whether", "Though", "Except for"], "C"),
    (14, "Cells, first identified by the early microscopists, began to be considered _____ in the nineteenth century.", ["them as microcosm of living organisms", "the microcosm of living organisms", "the microcosm of living organisms to be", "as which, the microcosm of living organisms"], "B"),
    (15, "Like Jupiter, Saturn is a large, gaseous planet composed _____ of hydrogen and helium.", ["it is mostly", "mostly", "almost", "both are almost"], "B"),
]


GRAMMAR_ERROR = [
    (16, "Bacterial cultures are used commercially in the preparation of food products such that yogurt, sour cream, and vinegar.", ["cultures", "commercially", "preparation", "such that"], "D"),
    (17, "Televisions are now an everyday feature of most households in the United States, and television viewing is the number one activity leisure.", ["an everyday", "most households", "television viewing", "activity leisure"], "D"),
    (18, "Bacteria are one of the most abundant life forms on Earth, growing on and inside another living things, in every type of environment.", ["abundant", "forms", "another", "environment"], "C"),
    (19, "Fluorine is a greenish gas too active that even water and glass burn in it.", ["greenish", "too", "and", "it"], "B"),
    (20, "In general, novels are thought of extended works of prose fiction depicting the inner and outer lives of their characters.", ["of extended", "depicting", "lives", "characters"], "A"),
    (21, "There was at least 2,000 years ago that inhabitants of the Northwest Coast of North America first established trade routes for obsidian.", ["There was", "that inhabitants", "trade", "routes"], "A"),
    (22, "The simplest polymers are created when pressure or heat causes small molecules alter slightly and link together in a long chain.", ["simplest", "are created", "molecules alter", "slightly"], "C"),
    (23, "A Canadian Prime Minister must have the supportive of a majority of the members of the House of Commons to remain in office.", ["the supportive", "a", "members", "remain"], "A"),
    (24, "The Ashcan school of painting concentrated on ordinary—even ugly—city scenes, rendering they in straightforward, conventional styles that bordered occasionally on illustration.", ["concentrated", "they", "styles", "occasionally"], "B"),
    (25, "Although have there been better singers and actresses than Ethel Waters, none typifies the rise from rags to riches more dramatically than she.", ["have there", "none typifies", "more dramatically", "she"], "A"),
    (26, "The college that became Harvard University, the oldest institution of higher learning at the United States, was founded in Cambridge, Massachusetts, in 1636.", ["that", "the oldest", "at", "was founded"], "C"),
    (27, "In a eclipse of the sun, the regions of umbra experience total eclipse and those of penumbra, partial eclipse.", ["a", "regions", "experience", "partial"], "A"),
    (28, "Paleoanthropologists examine fossil remains of extinct primates, while physical anthropologists concern with ethology study the behavior of primates in their natural settings.", ["remains", "concern", "in", "natural settings"], "B"),
    (29, "Although Alaska is the state in the United States with the largest area, Texas is the one that is divide into the largest number of counties.", ["Although", "is", "divide", "number"], "C"),
    (30, "Much of the early European colonists in North America remarked on the profusion of birds, animals, and fish.", ["Much", "the early", "remarked on", "and"], "A"),
    (31, "The dancer and choreographer Twyla Tharp grew up in Los Angeles, California, and hers childhood included comprehensive training in music and dance.", ["grew up", "hers", "included", "training"], "B"),
    (32, "Telecommunication systems involve the transmission of sound, pictures, words, and other types of information by electronic means, training in signals and satellite relays.", ["pictures", "information", "training", "and"], "C"),
    (33, "Water droplets in cloud are very small; they must coagulate or grow before they falling as rain or snow.", ["Water", "are", "before they", "falling"], "D"),
    (34, "One of the most powerful tools available to labor unions has been the ability to strike in order to settle its disputes with management.", ["tools", "has", "settle", "its"], "D"),
    (35, "The velocity of a river is control by the slope, the depth, and the roughness of the riverbed.", ["of", "control", "depth", "roughness"], "B"),
    (36, "By selectively breeding plants, researchers have created strains of plants that are more resistance to disease.", ["selectively", "have created", "that are", "resistance"], "D"),
    (37, "Missouri is a heavily industrialized state whose leading products are transportation equipment, processed food, and chemical.", ["heavily", "whose", "leading", "chemical"], "D"),
    (38, "Seamounts are isolated submarine mountains believed to be the remnants of extinct volcanoes that either formed or sank far beneath of the ocean surface.", ["isolated", "believed to be", "volcanoes", "beneath of"], "D"),
    (39, "Transfusion of plasma or whole blood increases the volume of circulating blood, raises blood pressure and ensures adequate distribution of oxygenated blood among the body.", ["increases", "circulating", "adequate", "among"], "D"),
    (40, "The national debt is the sum total of financial obligations the national government incurs by borrow from foreign governments, international institutions, or its own population.", ["sum", "financial", "borrow", "own"], "C"),
]


def error_item(number: int, prompt: str, choices: list[str]) -> dict:
    tokens: list[dict] = []
    cursor = 0
    for label, choice in zip("ABCD", choices, strict=True):
        index = prompt.find(choice, cursor)
        if index < 0:
            raise ValueError(f"Question {number}: token {choice!r} not found after {cursor}")
        if index > cursor:
            tokens.append({"text": prompt[cursor:index]})
        tokens.append({"text": choice, "choice": label})
        cursor = index + len(choice)
    if cursor < len(prompt):
        tokens.append({"text": prompt[cursor:]})
    return {
        "number": number,
        "prompt": prompt,
        "tokens": tokens,
        "exactTokenSpacing": True,
        "options": dict(zip("ABCD", choices, strict=True)),
        "sourcePage": 0,
    }


READING_PASSAGE_ROWS = [
    (
        "reading-1-8",
        [1, 8],
        "earth-interior.png",
        [
            "When Jules Verne wrote Journey to the Center of the Earth in 1864, there were",
            "many conflicting theories about the nature of the Earth's interior. Some geologists",
            "thought that it contained a highly compressed ball of incandescent gas, while others",
            "suspected that it consisted of separate shells, each made of a different material. Today,",
            "well over a century later, there is still little direct evidence of what lies beneath our feet.",
            "Most of our knowledge of the Earth's interior comes not from mines or boreholes, but",
            "from the study of seismic waves—powerful pulses of energy released by earthquakes.",
            "The way that seismic waves travel shows that the Earth's interior is far from",
            "uniform. The continents and the seabed are formed by the crust—a thin sphere of",
            "relatively light, solid rock. Beneath the crust lies the mantle, a very different layer that",
            "extends approximately halfway to the Earth's center. There the rock is the subject of a",
            "battle between increasing heat and growing pressure.",
            "In its high levels, the mantle is relatively cool; at greater depths, high temperatures",
            "make the rock behave more like a liquid than a solid. Deeper still, the pressure is even",
            "more intense, preventing the rock from melting in spite of a higher temperature.",
            "Beyond a depth of around 2,900 kilometers, a great change takes place and the mantle",
            "gives way to the core. Some seismic waves cannot pass through the core and others are",
            "bent by it. From this and other evidence, geologists conclude that the outer core is",
            "probably liquid, with a solid center. It is almost certainly made of iron, mixed with",
            "smaller amounts of other elements such as nickel.",
            "The conditions in the Earth's core make it a far more alien world than space. Its solid",
            "iron heart is subjected to unimaginable pressure and has a temperature of about",
            "9,000°F. Although scientists can speculate about its nature, neither humans nor",
            "machines will ever be able to visit it.",
        ],
    ),
    (
        "reading-9-19",
        [9, 19],
        "printmaking.png",
        [
            "Printmaking is the generic term for a number of processes, of which woodcut and",
            "engraving are two prime examples. Prints are made by pressing a sheet of paper (or",
            "other material) against an image-bearing surface to which ink has been applied. When",
            "the paper is removed, the image adheres to it, but in reverse.",
            "The woodcut had been used in China from the fifth century A.D. for applying",
            "patterns to textiles. The process was not introduced into Europe until the fourteenth",
            "century, first for textile decoration and then for printing on paper. Woodcuts are",
            "created by a relief process; first, the artist takes a block of wood, which has been sawed",
            "parallel to the grain, covers it with a white ground, and then draws the image in ink. The",
            "background is carved away, leaving the design area slightly raised. The woodblock is",
            "inked, and the ink adheres to the raised image. It is then transferred to damp paper",
            "either by hand or with a printing press.",
            "Engraving, which grew out of the goldsmith's art, originated in Germany and",
            "northern Italy in the middle of the fifteenth century. It is an intaglio process (from Italian",
            "intagliare, ‘to carve’). The image is incised into a highly polished metal plate, usually",
            "copper, with a cutting instrument, or burin. The artist inks the plate and wipes it clean so",
            "that some ink remains in the incised grooves. An impression is made on damp paper in a",
            "printing press, with sufficient pressure being applied so that the paper picks up the ink.",
            "Both woodcut and engraving have distinctive characteristics. Engraving lends itself",
            "to subtle modeling and shading through the use of fine lines. Hatching and cross-",
            "hatching determine the degree of light and shade in a print. Woodcuts tend to be more",
            "linear, with sharper contrasts between light and dark. Printmaking is well suited to the",
            "production of multiple images. A set of multiples is called an edition. Both methods can",
            "yield several hundred good-quality prints before the original block or plate begins to",
            "show signs of wear. Mass production of prints in the sixteenth century made images",
            "available, at a lower cost, to a much broader public than before.",
        ],
    ),
    (
        "reading-20-30",
        [20, 30],
        "clinical-nutrition.png",
        [
            "The history of clinical nutrition, or the study of the relationship between health and",
            "how the body takes in and utilizes food substances, can be divided into four distinct",
            "eras: the first began in the nineteenth century and extended into the early twentieth",
            "century when it was recognized for the first time that food contained constituents that",
            "were essential for human function and that different foods provided different amounts",
            "of these essential agents. Near the end of this era, research studies demonstrated that",
            "rapid weight loss was associated with nitrogen imbalance and could only be rectified by",
            "providing adequate dietary protein associated with certain foods.",
            "The second era was initiated in the early decades of the twentieth century and",
            "might be called ‘the vitamin period.’ Vitamins came to be recognized in foods, and",
            "deficiency syndromes were described. As vitamins became recognized as essential food",
            "constituents necessary for health, it became tempting to suggest that every disease and",
            "condition for which there had been no previous effective treatment might be responsive",
            "to vitamin therapy. At that point in time, medical schools started to become more",
            "interested in having their curricula integrate nutritional concepts into the basic sciences.",
            "Much of the focus of this education was on the recognition of vitamin deficiency",
            "symptoms. Herein lay the beginning of what ultimately turned from ignorance to denial",
            "of the value of nutritional therapies in medicine. Reckless claims were made for effects",
            "of vitamins that went far beyond what could actually be achieved from the use of them.",
            "In the third era of nutritional history in the early 1950's to mid-1960's, vitamin",
            "therapy began to fall into disrepute. Concomitant with this, nutrition education in",
            "medical schools also became less popular. It was just a decade before this that many",
            "drug companies had found their vitamin sales skyrocketing and were quick to supply",
            "practicing physicians with generous samples of vitamins and literature extolling the",
            "virtue of supplementation for a variety of health-related conditions. Expectations as to",
            "the success of vitamins in disease control were exaggerated. As is known in retrospect,",
            "vitamin and mineral therapies are much less effective when applied to health-crisis",
            "conditions than when applied to long-term problems of under nutrition that lead to",
            "chronic health problems.",
        ],
    ),
    (
        "reading-31-41",
        [31, 41],
        "photoflash.png",
        [
            "Most sources of illumination generate light over an appreciable period, and indeed if",
            "an object is lit for a very brief time (less that 1/25 second), the human eye will not react",
            "in time to see the object. A photographic emulsion—that is, a light-sensitive coating on",
            "photographic film, paper, or glass—will, however, record much shorter bursts of light. A",
            "photographic flash can therefore be used to capture high-speed movement on film as well",
            "as to correct deficiencies of the normal surrounding lighting. Photoflash is now generated",
            "electronically, but the earliest form, first used in 1864, was a paper bag containing",
            "magnesium wire and some oxygen-rich substance, such as potassium",
            "chlorate. When the bag was ignited, the metal burned with an intense flash. A",
            "contemporary observer reported that ‘this quite unsafe device seems to have done",
            "nothing worse that engulf the room in dense smoke and lead to pictures of dubious",
            "quality and odd poses.’",
            "The evolution of the photoflash was slow, flashbulbs, containing fine wire made of a",
            "metal, such as magnesium or aluminum, capable of being ignited in an atmosphere of pure",
            "oxygen at low pressure, were introduced only in the 1920's. In the earliest type,",
            "the metal was separated from the oxygen by a thin glass bulb. The flash was fired by",
            "piercing the bulb and allowing the oxygen to come into contact with the metal, which",
            "ignited spontaneously. Later bulbs were fired by an electric battery, which heated the",
            "wire by passing a small current through it. Other combinations, such as the pairing of",
            "oxygen difluoride with zirconium, have also been used. In each case enough energy is",
            "given out to heat the oxidizable metal momentarily to a white-hot emission of visible",
            "light. The smoke particles are so small that they cool rapidly; but since they are white,",
            "they contribute to the brilliance by reflecting the light from their still-glowing neighbors.",
            "A slightly bigger form of the metal will burn for a longer time.",
        ],
    ),
    (
        "reading-42-50",
        [42, 50],
        "historical-archaeology.png",
        [
            "Archaeology has long been an accepted tool for studying prehistoric cultures.",
            "Relatively recently the same techniques have been systematically applied to studies of",
            "the more immediate past. This has been called ‘historical archaeology,’ a term that is",
            "used in the United States to refer to any archaeological investigation into North",
            "American sites that postdate the arrival of Europeans.",
            "Back in the 1930's and 1940's, when building restoration was popular, historical",
            "archaeology was primarily a tool of architectural reconstruction. The role of",
            "archaeologists was to find the foundations of historic buildings and then take a back seat",
            "to architects.",
            "The mania for reconstruction had largely subsided by the 1950's and 1960's. Most",
            "people entering historical archaeology during this period came out of university",
            "anthropology departments, where they had studied prehistoric cultures. They were, by",
            "training, social scientists, not historians, and their work tended to reflect this bias. The",
            "questions they framed and the techniques they used were designed to help them",
            "understand, as scientists, how people behaved. But because they were treading on",
            "historical ground for which there was often extensive written documentation and",
            "because their own knowledge of these periods was usually limited, their contributions to",
            "American history remained circumscribed. Their reports, highly technical and sometimes",
            "poorly written, went unread.",
            "More recently, professional archaeologists have taken over. These researchers have",
            "sought to demonstrate that their work can be a valuable tool not only of science but also",
            "of history, providing fresh insights into the daily lives of ordinary people whose existences",
            "might not otherwise be so well documented. This newer emphasis on archaeology as",
            "social history has shown great promise, and indeed work done in this area has",
            "lead to a reinterpretation of the United States past.",
            "In Kingston, New York, for example, evidence has been uncovered that indicates that",
            "English goods were being smuggled into that city at a time when the Dutch supposedly",
            "controlled trading in the area. And in Sacramento an excavation at the site of a",
            "fashionable nineteenth-century hotel revealed that garbage had been stashed in the",
            "building's basement despite sanitation laws to the contrary.",
        ],
    ),
]


READING_ROWS = [
    (1, 'The word “conflicting” in line 2 is closest in meaning to', ["controlling", "outdated", "opposing", "important"], "C"),
    (2, "What is today's richest source of information about the Earth's interior for geologists?", ["Boreholes", "Shells", "Seismic waves", "Mines"], "C"),
    (3, 'The word “There” in line 11 refers to the', ["mantle", "crust", "seabed", "Earth's center"], "A"),
    (4, "Which of the following is a primary characteristic of the Earth's mantle?", ["Light, solid rock", "Uniformity of composition", "Dramatically increasing pressure", "Compressed, incandescent gas"], "C"),
    (5, 'The phrase “gives way to” in line 17 is closest in meaning to', ["runs along", "rubs against", "turns into", "floats on"], "C"),
    (6, 'The word “it” in line 18 refers to', ["mantle", "core", "change", "depth"], "B"),
    (7, 'Why does the author state in line 22 that the Earth\'s core is “more alien” than space?', ["Government funds are not available to study the Earth's core.", "Scientists are not interested in the characteristics of the Earth's core.", "It is impossible to go to the Earth's core to do research.", "The Earth's core is made of elements that are dangerous to humans."], "C"),
    (8, 'The word “speculate” in line 23 is closest in meaning to', ["report", "learn", "worry", "hypothesize"], "D"),
    (9, "What does the passage mainly discuss?", ["The origins of textile decoration", "The characteristics of good-quality prints", "Two types of printmaking", "Types of paper used in printmaking"], "C"),
    (10, 'The word “prime” in line 2 is closest in meaning to', ["principal", "complex", "general", "recent"], "A"),
    (11, "The author's purpose in paragraph 2 is to describe", ["the woodcuts found in China in the fifth century", "the use of woodcuts in the textile industry", "the process involved in creating a woodcut", "the introduction of woodcuts to Europe"], "C"),
    (12, 'The word “incised” in line 14 is closest in meaning to', ["burned", "cut", "framed", "baked"], "B"),
    (13, "Which of the following terms is defined in the passage?", ['“patterns” (line 5)', '“grain” (line 8)', '“burin” (line 15)', '“grooves” (line 16)'], "C"),
    (14, 'The word “distinctive” in line 18 is closest in meaning to', ["unique", "accurate", "irregular", "similar"], "A"),
    (15, "According to the passage, all of the following are true about engraving EXCEPT that it", ["developed from the art of the goldsmiths", "requires that the paper be cut with a burin", "originated in the fifteenth century", "involves carving into a metal plate"], "B"),
    (16, 'The word “yield” in line 22 is closest in meaning to', ["imitate", "produce", "revise", "contrast"], "B"),
    (17, "According to the passage, what do woodcut and engraving have in common?", ["Their designs are slightly raised.", "They achieve contrast through hatching and cross-hatching.", "They were first used in Europe.", "They allow multiple copies to be produced from one original."], "D"),
    (18, "According to the author, what made it possible for members of the general public to own prints in the sixteenth century?", ["Prints could be made at low cost.", "The quality of paper and ink had improved.", "Many people became involved in the printmaking industry.", "Decreased demand for prints kept prices affordable."], "A"),
    (19, "According to the passage, all of the following are true about prints EXCEPT that they", ["can be reproduced on materials other than paper", "are created from a reversed image", "show variations between light and dark shades", "require a printing press"], "D"),
    (20, "What does the passage mainly discuss?", ["The effects of vitamins on the human body", "The history of food preferences from the nineteenth century to the present", "The stages of development of clinical nutrition as a field of study", "Nutritional practices of the nineteenth century"], "C"),
    (21, "It can be inferred from the passage that which of the following discoveries was made during the first era in the history of nutrition?", ["Protein was recognized as an essential component of diet.", "Vitamins were synthesized from foods.", "Effective techniques of weight loss were determined.", "Certain foods were found to be harmful to good health."], "A"),
    (22, 'The word “tempting” in line 13 is closest in meaning to', ["necessary", "attractive", "realistic", "correct"], "B"),
    (23, "It can be inferred from the passage that medical schools began to teach concepts of nutrition in order to", ["convince medical doctors to participate in research studies on nutrition", "encourage medical doctors to apply concepts of nutrition in the treatment of disease", "convince doctors to conduct experimental vitamin therapies on their patients", "support the creation of artificial vitamins"], "B"),
    (24, 'The word “Reckless” in line 19 is closest in meaning to', ["recorded", "irresponsible", "informative", "urgent"], "B"),
    (25, 'The word “them” in line 21 refers to', ["therapies", "claims", "effects", "vitamins"], "D"),
    (26, "Why did vitamin therapy begin losing favor in the 1950's?", ["The public lost interest in vitamins.", "Medical schools stopped teaching nutritional concepts.", "Nutritional research was of poor quality.", "Claims for the effectiveness of vitamin therapy were seen to be exaggerated."], "D"),
    (27, 'The phrase “concomitant with” in line 23 is closest in meaning to', ["in conjunction with", "prior to", "in dispute with", "in regard to"], "A"),
    (28, 'The word “skyrocketing” in line 25 is closest in meaning to', ["internationally popular", "increasing rapidly", "acceptable", "surprising"], "B"),
    (29, 'The word “extolling” in line 26 is closest in meaning to', ["analyzing", "questioning", "praising", "promising"], "C"),
    (30, "The paragraph following the passage most probably discusses", ["the fourth era of nutrition history", "problems associated with undernutrition", "how drug companies became successful", "why nutrition education lost its appeal"], "A"),
    (31, "What does the passage mainly discuss?", ["The history of the photoflash", "Theories about how the eye reacts to light", "The technology of modern photography", "The dangers of using the early photoflash"], "A"),
    (32, "According to the passage, 1/25 second is the minimum amount of time required for the", ["recording of an image on film", "generation of artificial light", "creation of a photographic emulsion", "human eye to react to light"], "D"),
    (33, "According to the passage, an advantage of using a photoflash is that it", ["can produce repeated bursts of light", "intensifies colors in photographs", "is short enough not to bother human eyes", "supplements existing lighting"], "D"),
    (34, 'The word “ignited” in line 9 is closest in meaning to', ["set on fire", "cut into", "opened", "shaken"], "A"),
    (35, "Which of the following phrases is defined in paragraph 1?", ['“appreciable period” (line 1)', '“photographic emulsion” (line 3)', '“high-speed movement” (line 5)', '“odd poses” (line 11)'], "B"),
    (36, 'The word “evolution” in line 12 is closest in meaning to', ["publicity", "adoption", "development", "manufacture"], "C"),
    (37, "The function of the glass in the first flashbulbs was to", ["produce the spark that initiated the flash", "magnify the light produced by the flash", "protect the photographer from the heat of the flash", "keep the metal and oxygen apart before the flash"], "D"),
    (38, 'The word “it” in line 18 refers to', ["oxygen", "battery", "wire", "current"], "C"),
    (39, 'The word “momentarily” in line 20 is closest in meaning to', ["effortlessly", "briefly", "electronically", "gradually"], "B"),
    (40, "According to the passage, the white color of the smoke particles generated by a flashbulb contributes to", ["rapid cooling", "bright illumination", "electrical conductivity", "intense heat"], "B"),
    (41, "According to the passage, a flashbulb can be made to burn longer by using", ["thicker wire", "more oxygen", "thinner glass", "continuous electricity"], "A"),
    (42, "What does the passage mainly discuss?", ["Why historical archaeology was first developed", "How the methods and purpose of historical archaeology have changed", "The contributions architects make to historical archaeology", "The attitude of professional archaeologists toward historical archaeology"], "B"),
    (43, "According to the first paragraph, what is a relatively new focus in archaeology?", ["Investigating the recent past", "Studying prehistoric cultures", "Excavating ancient sites in what is now the United States", "Comparing ancient sites in what is now the United States"], "A"),
    (44, "According to the passage, when had historical archaeologists been trained as anthropologists?", ["Prior to the 1930's", "During the 1930's and 1940's", "During the 1950's and 1960's", "After the 1960's"], "C"),
    (45, 'The word “framed” in line 13 is closest in meaning to', ["understood", "read", "avoided", "posed"], "D"),
    (46, "In the third paragraph, the author implies that the techniques of history and the techniques of social science are", ["quite different from each other", "equally useful in studying prehistoric cultures", "usually taught to students of archaeology", "both based on similar principles"], "A"),
    (47, 'The phrase “their contributions” in line 16 refers to the contributions of', ["social scientists", "prehistoric cultures", "historians", "documentation and knowledge"], "A"),
    (48, "The author mentions an excavation at the site of a hotel in Sacramento in order to give an example of", ["a building reconstruction project", "the work of the earliest historical archaeologists", "a finding that conflicts with written records", "the kind of information that historians routinely examine"], "C"),
    (49, 'The word “supposedly” in line 26 is closest in meaning to', ["ruthlessly", "tightly", "barely", "seemingly"], "D"),
    (50, 'The word “sanitation” in line 29 is closest in meaning to', ["city", "housing", "health", "trade"], "C"),
]


def reading_passages() -> list[dict]:
    result = []
    paragraph_starts = {
        "reading-1-8": {1, 8, 13, 21},
        "reading-9-19": {1, 5, 13, 19},
        "reading-20-30": {1, 9, 20},
        "reading-31-41": {1, 13},
        "reading-42-50": {1, 6, 10, 20, 27},
    }
    for passage_id, questions, image_name, rows in READING_PASSAGE_ROWS:
        lines = []
        for index, text in enumerate(rows, 1):
            lines.append(
                {
                    "number": index,
                    "text": text,
                    "line": index if index % 5 == 0 else None,
                    "paragraphStart": index in paragraph_starts[passage_id],
                }
            )
        result.append(
            {
                "id": passage_id,
                "questions": questions,
                "sourceImage": image_name,
                "lines": lines,
            }
        )
    return result


def load_text(path: Path) -> str:
    payload = json.loads(path.read_text())
    return " ".join(segment["text"].strip() for segment in payload["segments"] if segment["text"].strip()).strip()


def build_transcript(private_root: Path, listening: list[dict]) -> dict:
    stt = private_root / "r004-audio-derived/stt/native"
    groups = []
    questions = []
    for question in range(1, 31):
        prompt = listening[question - 1]["prompt"]
        text = load_text(stt / f"question-prompts/{question}.json")
        if text.casefold().endswith(prompt.casefold()):
            text = text[: -len(prompt)].strip()
        group_id = f"part-a-{question}"
        groups.append(
            {
                "id": group_id,
                "type": "question",
                "questions": [question, question],
                "segments": [{"speaker": "Speakers (unassigned local-STT draft)", "text": text}],
            }
        )
        questions.append({"question": question, "groupId": group_id, "questionCue": prompt})

    shared = [
        (31, 33, "conversation", "31_33_Dialog.json"),
        (34, 37, "conversation", "34_37_Dialog.json"),
        (38, 41, "talk", "38_41_Talk.json"),
        (42, 46, "talk", "42_46_Talk.json"),
        (47, 50, "talk", "47_50_Talk.json"),
    ]
    for start, end, kind, filename in shared:
        group_id = f"group-{start}-{end}"
        groups.append(
            {
                "id": group_id,
                "type": kind,
                "questions": [start, end],
                "segments": [
                    {
                        "speaker": "Speakers (unassigned local-STT draft)" if kind == "conversation" else "Lecturer (local-STT draft)",
                        "text": load_text(stt / f"shared-passages/{filename}"),
                    }
                ],
            }
        )
        for question in range(start, end + 1):
            questions.append(
                {
                    "question": question,
                    "groupId": group_id,
                    "questionCue": listening[question - 1]["prompt"],
                }
            )
    return {
        "schemaVersion": "teacher-listening-transcript.v1",
        "package": CODE,
        "source": {
            "kind": "local-stt-with-source-reconciliation",
            "label": "Package 1077 native clips with Test A/Test B source reconciliation",
            "note": "All 111 native clips are represented. Local-STT is a navigation aid, not ground truth. Questions 31–50 were reconciled to source-booklet scripts and choices across the documented splice boundaries. Questions 1–30 retain local-STT dialogue and transcript-grounded reconstructed choices where no exact booklet page was recovered.",
            "url": "https://wp.worldwisetutoring.com/wp-content/uploads/2015/07/2003-TOEFL-Practice-Test-vol.-1.pdf",
        },
        "groups": groups,
        "questions": questions,
    }


def build_timing(private_root: Path) -> tuple[dict, list[dict], list[dict], list[dict]]:
    source = private_root / "r004-audio-derived/package-1077-listening-monolith.manifest.json"
    raw = json.loads(source.read_text())
    cursor = 0
    segments = []
    prompt_bounds = {}
    pause_bounds = {}
    number_starts = {}
    shared_starts = {}
    current_shared = None
    for segment in raw["segments"]:
        start = cursor
        duration = round(float(segment["durationSeconds"]) * 1000)
        end = start + duration
        cursor = end
        record = {
            "kind": segment["kind"],
            "question": segment.get("question"),
            "source": segment.get("source"),
            "sourceSha256": segment.get("sha256"),
            "startMs": start,
            "endMs": end,
        }
        segments.append(record)
        kind = segment["kind"]
        question = segment.get("question")
        if kind == "shared-passage":
            label = segment["label"]
            for start_q, end_q in [(31, 33), (34, 37), (38, 41), (42, 46), (47, 50)]:
                if f"{start_q}–{end_q}" in label:
                    current_shared = (start_q, end_q)
                    shared_starts[current_shared] = start
                    break
        elif kind == "number-cue" and question:
            number_starts[question] = start
        elif kind == "question-prompt" and question:
            prompt_bounds[question] = (start, end)
        elif kind == "answer-pause" and question:
            pause_bounds[question] = (start, end)

    expected_duration = round(float(raw["expectedDurationSeconds"]) * 1000)
    if abs(cursor - expected_duration) > 250:
        raise ValueError(f"timing reconstruction drifted: {cursor} vs {expected_duration}")

    questions = []
    pauses = []
    for question in range(1, 51):
        if question <= 30:
            group_id = f"part-a-{question}"
            group_type = "question"
            context_start = number_starts[question]
        else:
            boundary = next(pair for pair in shared_starts if pair[0] <= question <= pair[1])
            group_id = f"group-{boundary[0]}-{boundary[1]}"
            group_type = "conversation" if question <= 37 else "talk"
            context_start = shared_starts[boundary]
        prompt_start, prompt_end = prompt_bounds[question]
        pause_start, pause_end = pause_bounds[question]
        questions.append(
            {
                "question": question,
                "groupId": group_id,
                "groupType": group_type,
                "contextStartMs": context_start,
                "questionAudioStartMs": context_start,
                "spokenQuestionClipStartMs": prompt_start,
                "questionAudioEndMs": prompt_end,
                "answerWindowStartMs": pause_start,
                "answerWindowEndMs": pause_end,
            }
        )
        pauses.append(
            {
                "question": question,
                "answerWindowStartMs": pause_start,
                "answerWindowEndMs": pause_end,
                "durationMs": pause_end - pause_start,
            }
        )
    return raw, segments, questions, pauses


def write_json(root: Path, relative: str, value: object) -> None:
    path = root / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--private-root", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--owner-authorized-inference", action="store_true")
    args = parser.parse_args()
    if not args.owner_authorized_inference:
        raise SystemExit("Requires the 2026-11-26 LFL-161 owner authorization for source-triangulated inference")
    private_root = args.private_root.resolve()
    output = args.output.resolve()
    if output.exists():
        raise SystemExit("Refusing to overwrite an immutable package directory; choose a new revision")

    listening = [item(number, prompt, options, "A" if number <= 30 else "B" if number <= 37 else "C") for number, prompt, options, _ in LISTENING_ROWS]
    structure_completion = [item(number, prompt, options) for number, prompt, options, _ in GRAMMAR_COMPLETION]
    structure_error = [error_item(number, prompt, options) for number, prompt, options, _ in GRAMMAR_ERROR]
    reading = [item(number, prompt, options) for number, prompt, options, _ in READING_ROWS]
    keys = {
        "listening": [key for _, _, _, key in LISTENING_ROWS],
        "structure": [key for _, _, _, key in GRAMMAR_COMPLETION + GRAMMAR_ERROR],
        "reading": [key for _, _, _, key in READING_ROWS],
    }
    assert [len(keys[name]) for name in ("listening", "structure", "reading")] == [50, 40, 50]

    runtime = {
        "listening": listening,
        "structure": {"completion": structure_completion, "errorIdentification": structure_error},
        "reading": {"passages": reading_passages(), "questions": reading},
    }
    write_json(output, "metadata/questions-exercise-v1.json", runtime)
    write_json(
        output,
        "metadata/answer-key-exercise-v1.json",
        {
            "schemaVersion": "1.0.0",
            "status": "owner-authorized-reviewed-reconstruction",
            "source": "Grammar and Reading are carried forward unchanged from the accepted LFL-161 reconstruction. Listening 31–50 uses recovered source-booklet choices/keys. Listening 1–30 incorporates the five recovered ordered choice sets available under LFL-162 and editorially reviewed transcript-grounded distractors for the remaining items. Reconstructed items are practice content, not a claim of historical source fidelity or empirical calibration.",
            "sections": keys,
        },
    )
    write_json(
        output,
        "metadata/instructions-exercise-v1.json",
        {
            "schemaVersion": "1.0.0",
            "source": "Package 1077 native directions, web-adapted for the Test Center.",
            "listening": {
                "overview": "Listen to the conversations and talks, then choose the best answer to each question.",
                "partA": "Questions 1–30: listen to each short conversation and the spoken question. Choose the best of the four options during the response interval.",
                "partB": "Questions 31–37: listen to each complete conversation, then answer its associated questions.",
                "partC": "Questions 38–50: listen to each complete talk, then answer its associated questions.",
            },
            "structure": {
                "overview": "Choose the answer that fits standard written English. The two parts have different tasks.",
                "time": "25 minutes, including directions.",
                "partA": "Questions 1–15: choose the word or phrase that completes the blank in each sentence.",
                "partB": "Questions 16–40: choose the underlined word or phrase that must be changed to make the sentence correct.",
            },
            "reading": {
                "overview": "Read each passage and answer its questions. Passage lineation is retained for line-reference questions.",
                "time": "55 minutes, including directions.",
                "basis": "Choose the best answer based on what is stated or implied in the passage.",
            },
        },
    )
    write_json(
        output,
        "metadata/score-conversion-exercise-v1.json",
        {
            "schemaVersion": "1.0.0",
            "source": "No authenticated score conversion belongs to this mixed-source exercise. Raw section counts only.",
            "ranges": [],
        },
    )

    timing_raw, timing_segments, timing_questions, pauses = build_timing(private_root)
    audio_duration_ms = round(float(timing_raw["expectedDurationSeconds"]) * 1000)
    write_json(
        output,
        "metadata/listening-pauses-v1.json",
        {
            "schemaVersion": "1.0.0",
            "audioDurationMs": audio_duration_ms,
            "source": "Decoded native source clips with exactly 12 seconds of response silence after every numbered question prompt.",
            "nativeAnswerWindowsPreserved": False,
            "pauses": pauses,
        },
    )
    write_json(
        output,
        "metadata/listening-question-map-v1.json",
        {
            "schemaVersion": "1.0.0",
            "source": "Package-1077 monolith assembly clock; complete native clip and shared-passage boundaries.",
            "questions": timing_questions,
        },
    )
    write_json(
        output,
        "metadata/listening-alignment-audit-v1.json",
        {
            "version": 1,
            "status": "assembled-full-decode-human-boundary-review-pending",
            "quietWindowCount": 50,
            "sourceManifestSha256": timing_raw["sourceManifestSha256"],
            "segments": timing_segments,
        },
    )
    write_json(output, "teacher/listening-transcript-v1.json", build_transcript(private_root, listening))
    write_json(
        output,
        "teacher/content-provenance-v1.json",
        {
            "schemaVersion": "content-provenance.v1",
            "authorization": "On 2026-11-26 the owner confirmed all rights to digitize and host package 1077, authorized source-triangulated inference under LFL-161, accepted the recovered Grammar and Reading under LFL-162, and directed revision and deployment of Listening Part A as transparently reconstructed practice content.",
            "publicName": FORM,
            "internalArchiveIdentifier": "1077",
            "listening": {
                "questions1To30": "Native audio/local-STT with five recovered ordered choice sets (package questions 4, 6, 26, 29 and 30) and editorially reviewed transcript-grounded choices for the remaining items. The section is a reconstructed practice form; intended difficulty is editorial and not psychometrically calibrated. LFL-162.",
                "questions31To50": "Source-booklet choices and printed keys recovered across five identified splice blocks: opera internship 31–33, museum 34–37, schedule 38–41, sundogs 42–46, and fish 47–50.",
            },
            "structure": {
                "questions1To15": "October 2003 source-form reconstruction. Local item 16 exactly matches the source form's first Part B item, establishing the 1–15 boundary.",
                "questions16To40": "Direct local source-image transcription with reviewed underline targets.",
            },
            "reading": "Five local passage-image blocks matched to source forms; passage text, A–D choices, and keys were reconciled against source copies. The earlier r005 candidate key map was rejected where its table alignment conflicted with the recovered items.",
            "sources": [
                "https://download.chasedream.com/toefl/grammar/TOEFL_9612NA_0308_0310_0401_GRAMMAR_NOTES.pdf",
                "https://iran-oxford.com/wp-content/uploads/2020/02/TOEFL-PBT-Practice-test.pdf",
                "https://studylib.net/doc/27231455/toefl-course-numerado--5-",
                "https://kienthuctheonamthang.com/trac-nghiem-phan-doc-toefl-itp-de-dinh-duong-108_test-20_23-33/",
                "https://wp.worldwisetutoring.com/wp-content/uploads/2015/07/2003-TOEFL-Practice-Test-vol.-1.pdf",
                "https://tingroom.com/lesson/tftlks/68968.html",
            ],
        },
    )

    audio_source = private_root / "r004-audio-derived/package-1077-listening-monolith.mp3"
    (output / "source").mkdir(parents=True, exist_ok=True)
    shutil.copyfile(audio_source, output / "source/listening.mp3")
    (output / "README.md").write_text(
        "# TOEFL Exercise Package 2 — Reviewed\n\n"
        "Owner-authorized immutable reviewed Test Center exercise package under LFL-162. It contains 50 Listening, 40 Structure and 50 Reading questions. "
        "The public product name intentionally omits the internal source archive identifier. Listening 1–30 includes five recovered ordered choice sets and transparently labelled, editorially reviewed transcript-grounded reconstructions; all other content is unchanged from the accepted LFL-161 package. "
        "No source-backed score conversion is claimed. Corrections require a new immutable revision.\n"
    )

    files = [
        {"path": str(path.relative_to(output)), "bytes": path.stat().st_size, "sha256": sha(path)}
        for path in sorted(output.rglob("*"))
        if path.is_file()
    ]
    find_hash = lambda name: next(row["sha256"] for row in files if row["path"] == name)
    content_hash = hashlib.sha256("\n".join(row["path"] + ":" + row["sha256"] for row in files).encode()).hexdigest()
    write_json(
        output,
        "package-manifest.json",
        {
            "package": CODE,
            "version": 2,
            "form": FORM,
            "scope": "full",
            "pilot": False,
            "sourceOwnerAuthorization": "Owner confirmed all rights and authorized the package-1077 reviewed reconstruction for deployment on 2026-11-26 (LFL-161/LFL-162).",
            "sourceFiles": files,
            "audio": {"path": "source/listening.mp3", "durationMs": audio_duration_ms, "sha256": sha(audio_source)},
            "integrity": {
                "contentHash": content_hash,
                "answerKeyHash": find_hash("metadata/answer-key-exercise-v1.json"),
                "scoreTableHash": find_hash("metadata/score-conversion-exercise-v1.json"),
                "timingMapHash": hashlib.sha256((find_hash("metadata/listening-pauses-v1.json") + ":" + find_hash("metadata/listening-question-map-v1.json")).encode()).hexdigest(),
            },
        },
    )
    print("Materialized immutable 50/40/50 TOEFL Exercise Package 2 reviewed edition; not published")


if __name__ == "__main__":
    main()
# End of package builder.
