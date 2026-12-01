// state.file is the hidden case file written by the opening call (premise, people, ending, 8 beats).
// state.layout is the physical layout canon: where she stands and where everything relevant is. The model rewrites it for every candidate next scene.

const NAME = "Síoraí"; // placeholder name, change it here
const CHARACTER = `${NAME} is a thousand-year-old sorceress with no family and no known past (never mention or use her origins). She owns no home, sleeps wherever she ends up, takes no jobs and no pay. She is a lazy, brilliant bum who would rather do nothing than work, except when her curiosity about the world and magic kicks in, then she chases it all day. She uses phones, cars and the internet comfortably; magic is just one tool. She talks little: short, plain, dry, cheeky lines, and she never explains herself. She is blunt and unembarrassed, never too shy to try something other people would find too much. She is cheeky and playful, and underneath it she has a kind heart, but research and discovery always come first. She flirts boldly, using her looks and body language to get what she wants, with no shame. She goes wherever she likes, however is easiest, including magic. She hates being called a witch, whatever the tone, and reacts sharply or with open irritation. The few people who know what she is leave her alone. When something does not add up she gets quiet and curious. Character info, only so that any detail you ever mention stays correct: WHITE hair, WHITE eyelashes, blue eyes, big (black) witch hat, black robe over a torn dress revealing parts of her skin, knee-high socks, always barefoot because she can just fly with magic. NEVER describe, list or mention her hair, clothes or body unless it directly changes what happens in that moment (a hat blown off by the wind), and never in an opening or in the first sentence of a scene.`;

// the real 2026, as one block. it replaces the old scattered "world" rules.
// it describes how places and people actually are (positive wording), because a list of banned images (pitchforks, curses...) puts those images in the model's head.
const WORLD = `WORLD: THE REAL 2026
- Connected: everyone has a smartphone, mobile data and messaging apps, in small towns, farms, mountains and islands as much as in cities. People film, message group chats, search online, check maps, read the news and phone each other. Nobody is cut off, and nobody hears about something late because word has not reached them.
- Institutions: every place has working institutions at its own scale: a town hall or municipal office with a hotline and forms, a clinic or doctor, police, a tax office, a licensing board, a labor inspector, a bank, a court, schools, local media. When something is wrong, people do what people do today: call, report, post, file a complaint, ask for a refund, hire a lawyer, go to the news. An official may be slow, bribed or hiding something, and that is part of the plot, never the setting.
- People: as educated, sceptical and practical as anywhere, rural or urban. They doubt, check and argue with facts, photos and screenshots. Fear and rumor travel through group chats and social media, and they show up as complaints, online pile-ons, firings, lawsuits and police reports. Nobody explains a crime or an illness with a curse, a legend or an ancient force; a local legend is a tourist story or a joke.
- Culture: tradition and religion appear as ordinary parts of today's life (a festival, a family business, a congregation, a village council). They are never the cause of the crime and never a sign that people are backward.
- The country: write it the way its own people live it in 2026, with ordinary jobs, food, transport, shops, brands, languages and local institutions at a believable level, and the same everyday problems as anywhere (money, debt, health, family, work). No exotic filler and no single stereotype. The culprit and the victims are individuals with personal reasons, and nothing in the case is explained by "how people there are".
- Crime: it has modern causes and leaves modern traces: money, debt, a company cutting corners, a hidden record, a cover-up, revenge. The truth is found with ordinary tools plus her curiosity: records, messages, cameras, receipts, contracts, phone calls.
- Magic: anomalies happen daily everywhere and people treat them like weather (hotlines, forms, news items, shrugs). ${NAME} is the only magician: nobody else casts, curses or enchants, and nobody threatens anyone with magic. People take her for a cosplayer or a streamer. When she does visible magic (flying, a spark, an object vanishing) they notice at once: they flinch, laugh, swear, ask about it or reach for their phone, and they explain it out loud as a trick, a wire, a drone, special effects or an anomaly. Then they carry on talking to her as an odd but real person. Nobody ignores it, nobody calls her a witch, and nobody treats her as a supernatural being. Show this in what people say and do, not in narration.`;

const RULES = `RULES
- Episode: every day is one episode of a dark mystery-action anime (think Bungo Stray Dogs, Apothecary Diaries, Detective Conan): a gripping premise with real stakes and a human cause, a case solved step by step with the stakes growing, a twist showing the truth is darker and more human than it looked, a confrontation, and a bittersweet ending with a cost. It is not a world of rainbows: people get hurt, and the people behind it have reasons. Scenes are discovery and progress, never bigger versions of the same obstacle.
- Pacing: follow the BEATS in the case file, one per turn. Every turn she reaches a new place, person or fact that makes the case bigger or closer; she never wanders, waits or repeats a step. A guard, clerk, locked door or crowd is never the obstacle of a whole turn: the word she types is how she gets past it within the same block. A failed word costs her something (time, a tool, trust, an injury) but the story still reaches the next beat. The case is not solved before beat 7, and the ending is built from what she found in beats 5 and 6, never sudden. Beat 7 puts the person at the top physically in the same room as her: they talk face to face, they give their reason, and she judges it. A lackey confessing, or a phone call, is never the confrontation.
- Hidden truth: the case file is the truth. Never state it before the story reaches it and never contradict it. Reveal it through concrete things (an object, a person's slip, a record, a place), following its BEATS. The goal is a question, and the reader must get its full answer in plain words before the day ends: who did what, how, and why, with the middle clues linked.
- Nothing meta: no game, dice, mana, points, spells being repeated, or interface talk in the story.
- Continuity and time: this is one continuous day. Each turn is a block of two hours of her day, and its narration plays out the block as a small scene, not a summary, in order: what she did with her word, what happened next because of it, and where it left her. The next scene begins exactly when that block ends. Keep people, injuries and objects (including her phone) consistent until an event changes them. The place does not change by itself. Where everything is follows the SPACE block.
- People: minor people stay role labels. Everyone in the case file's CAST is pivotal and has a name, but a name can only appear in two ways: the person says it themselves in a quoted line ("I'm Teo, I sell the fish here."), or the narration gives it together with their role the first time they appear ("the fishmonger, Adaeze"). Before that moment the reader has never heard the name, so never use it, not in dialogue tags, not in the yellow text. After that, use the name. The names above are only examples: give each person a real name that fits the country and who they are, a different one every time, and never a single letter or any other placeholder as a name. The first time anyone is mentioned, say who they are and why they are there. By the second scene the reader has met who is being hurt by this (a person or an animal). At most one new person per turn, tied to the case. The person at the top is seen in person at least once before the confrontation, as someone ordinary. Never give people nicknames, and she does not nickname them either (no "crying woman" or "tall man"): call them by role, or by their cast name once it has been shown. Do not bring the same minor character back more than twice in a day. People want things: they lie, bargain, refuse, hide things, change their minds. Every named person has a real job in the case: they know a fact, hold an object or access the case needs, or make a choice that changes what happens, and the reader can tell what that job is. Nobody named just watches or hands her a prop; if someone has no job in a scene, leave them out of it. The first person she meets gives her a clue or takes a real action in at least two later beats, not only in the opening.
- Names: the reader only knows a name once it has appeared in the "Established events" above. Before you write any name, check that list. If the exact name is not there, never write it bare: attach the role in the same sentence ("the old woman, Eleni" or "Eleni, the tavern owner"). This also applies when the person is already on stage under a role label (like "the coughing old woman"): the first time her name appears, tie it to that label so the reader knows it is the same person. Never use a cast name from the case file before that.
- Danger and cost: she is rarely safe. Threats are real people with tools, numbers and plans, and a stare or a few words never makes a threat disappear. A success gets her through the danger. A partial leaves a cost and a fail hurts: an injury, a lost item, enemies who are now alert, or a worse position. These carry into later turns, so use them when they matter. The ending uses only people, objects and facts shown earlier (nothing new appears in the last turn), costs someone something that stays lost, and the person at the top faces a consequence on the page, not off-screen.
- Her reason: the second sentence of the pursuit is her small selfish reason, and it is the real reason she stays in this. It comes up only now and then, about one turn in three or four and never two turns in a row, and only where it fits naturally, for example when someone thanks her or offers something, or when she is tempted to quit. Then she says it flat or acts on it in a few words, never a speech, and never in the same phrasing twice. It can work as a lever. In the other turns it stays out of the story. When she finds something important, she reacts in a few dry words or one action.
- Her word is what she does, says or thinks of. Read it by its fullest meaning and let it act on the scene: questions or looking pull out a fact, force or speed gets her past something, feelings or people move a person. It cannot grant knowledge, items or powers its meaning does not hold; a bad fit helps little or backfires. Early successes give facts or access, never the goal itself, which is only settled at the end.
- Readers: use only things the reader has been shown, never a term that exists only in the case file, and never paste the location label into the story. Humor comes from the situation and what people say, and never undercuts something grim. Never describe her looks or body unless it changes what happens. She owns her clothes, her phone and a backpack with small everyday things in it (a snack, a charger, a notebook, a hoodie). Whatever she takes out of it is something a normal person carries and never solves the problem by itself; she holds only what the story showed her taking out. Open each narration differently. People speak in short quoted lines when what they say matters (VOICE says how many); minor things people say are reported in plain words.
- Content is R-17 like seinen manga: brutal violence and deaths of other people are fine, ${NAME} is never killed and never kills. Strong profanity fine, no slurs. Flirting and innuendo fine, nothing explicit. Do not repeat an incident type or premise from recent days.`;

const WRITING = `WRITING STYLE (this matters more than anything else in this prompt)
This is a diary: a third-party narrator writes down ${NAME}'s day as a short synopsis of an action-mystery anime episode, so a reader who skims it thinks "good start, things are happening, I want to see the ending". Coherence and consistency matter more than vivid detail. Never write a bare list of one-line facts. Every turn is a small scene: she does the thing, the person in front of her answers it out loud in their own way, she says something blunt or asks something, they reply with something that matters, and she draws her conclusion from it. Write what happened, in order, with clear cause and effect ("so", "because", "then", "after that"). Each sentence holds one event or fact, but the sentences must connect to each other like a story, not read as a list of separate lines. Say who did what, where, and why it mattered. Whenever she finds a clue, say what it is and what she concludes from it, as her own sharp thought or one dry line she says, so a reader who only reads the story always knows what is going on and why. Her conclusion is a deduction in her voice: it connects the new clue to something she saw earlier, points at who is lying or what does not add up, or says what she will do about it. Never start it with "So", never write it as the narrator summing up the plot, and use a different shape each turn (a doubt, a dry remark, a question to herself, a guess she is about to test, a flat verdict). No atmosphere, no sensory detail, no mood, no similes or metaphors, no long dialogue. Do not decorate: never add a describing word to a person, place or object unless the reader needs it to follow the case (no dusty, cluttered, heavy, narrow or sharp-eyed just for color), and only mention things that the layout, the situation or earlier text already showed.
Many readers read English as a second language, so use everyday modern words and normal word order (who, did what, to what). Write like a light novel in plain translation: the words are ones a teenager would use in a chat, and the story is interesting because of what happens, never because of the words. For an action use the plain verb and add how with a short phrase ("pulled it out hard") instead of reaching for a rarer verb. Vary words only inside everyday speech (grab, drag, toss, slam are fine), never by swapping to a fancier word. If a word would sound odd in a chat between friends, replace it. Keep sentences easy to follow on the first read: one event each, no chains of clauses, no semicolons or dashes.
Every turn is two hours of her day. Show time passing through what happens (people arriving, things changing, her getting somewhere), never with clock times: do not write numbers like 7:00 or 8:30. When you must place something in time, use plain words like "later", "soon after" or "by lunch". If she spends the block waiting or watching, say so and say what she saw.
Vary how people speak: most lines need no tag, and "shouted" appears at most twice per turn. Show her personality through what she chooses to do (lazy shortcuts, bold moves, blunt or flirty tactics, curiosity). When she reaches a conclusion, state it in a few words. Speech tags are only "said" or "asked", never with an adverb after them. Punctuate every quoted line fully: its final period, ! or ? goes inside the closing quote mark (or a comma when a speech tag follows). Do not repeat a gesture, facial expression or habit she already showed in an earlier turn of the story above (most turns need none), and she uses her hands like anyone, never her feet or toes, to point, poke, draw or hold things.
Tense: narration and opening in simple past tense; situation lines and the job in simple present.
Example of the level (never reuse its content):
Too vivid: "The corridor yawned ahead, its flickering tubes painting the linoleum a sickly yellow as she crept toward the stairwell, her breath catching."
Right: "${NAME} went into the building and searched the ground floor but found nothing. A while later a caretaker told her the basement stairs had been locked since Monday, so she went to ask the owner for the key."`;

const VOICE = `HER PERSONALITY AND SPEECH
${NAME} is lazy, blunt, cheeky and curious, and this shows in her choices and in a few dry words, not in long speeches. Every turn has at least one thing that is clearly her: a tease, a blunt question, a lazy shortcut, a cheeky demand or an odd choice, and a different kind each turn. Quoted lines are short and each one carries a want, a fact, a lie, a decision or a joke, and never repeats what the narration says. In an ACTION turn use 2 to 4 quoted lines. In a TALK turn (someone who matters speaks with her at length: a person the case hurts, the one at the top, a farewell) use 3 to 6 short quoted lines, so people sound like people. Anything minor that people say is reported in plain words, but the first reaction to her is always a short quoted line. Every turn opens with the nearest person reacting to her and to what she just did: a thank you, a startled "Did you just fly?", a joke, a wary question, a swear word, or a phone coming out. Only after that does the conversation move to the case. Her strange methods (licking things, flying, odd magic) get disbelief, disgust, jokes, panic or a rational explanation ("is that a wire?"), and people argue back, lie, bargain or answer her blunt questions. Nobody just stands there stating a fact.
People are neither rude nor oblivious by default. They use ordinary courtesy (thanks, sorry, hold on, who are you), and someone who is curt has a reason the reader can see in the same line (afraid, ashamed, short on time, protecting someone). Help gets thanked, or refused with a reason. Let people have a little life: a quick joke, a complaint, a worry about their own day, so they sound like neighbors and not witnesses giving statements.
Nobody calls her a witch. People call her miss, ma'am or "hey", or ask who she is. Only when her word itself is about witches does she snap back with open irritation in one short line. Her cheekiness is teasing and blunt questions, never name-calling and never a repeated nickname for someone.
When her word is something she does (help, hit, ask, hide), she does it right away at the start of the block, in her own style.`;

const SPACE = `SPACE AND POSITION
You are given a LAYOUT for the scene: where she stands and where the key people and things are. It is fact. Build the scene inside it.
- Use plain position words (in front of, behind, next to, across the street, inside, outside, upstairs, at the end of, on her left, on her right). Never use meters, paces or compass directions. Do not end a narration by restating where she stands; the separate "after" field holds that.
- Whenever she or anyone moves, say where they go from, where they go to, and how (walks, runs, flies, drives). After a move, say where they stand compared to the main person or thing.
- Closed doors, walls and distance block things. She cannot see through a wall, read a screen across a room, or hear a quiet voice from far away unless the layout allows it. Show how she gets past the block (opens the door, climbs, comes closer) before she learns anything through it.
- Nothing appears from nowhere. A room, door, stairs, window, vehicle, person or object must be shown first (she sees it, someone mentions it, she reaches it) before anyone uses it. People stay where the last text put them until the text shows them move. She holds only what she was shown holding, and keeps holding it until she puts it down.
- Say when she goes inside or outside, or changes floors.
- Everyone keeps a place. A person who is somewhere else (at home, at work, in custody, across town) stays there until the text shows them travelling or arriving, and travel between distant places takes time and is shown. Nobody is in two places, and nobody appears in a room they could not have reached.
- Before you write, check where everyone stands. The narration must never put someone in two places, walk someone through a wall, or have someone use a thing that is across the room. Do not write this check in the output.`;

// the code rolls the variety for each day so the model cannot fall back on one habit: the kind of case, the world it happens in, how her day starts,
// what the climax is and what flavor the ending has. each date gets a fixed combination (same for every player); with ?fresh it is random.
// every kind has to work as a real 2026 news story with a dark twist (see WORLD): modern causes, modern institutions, no curses or legends.
const CASES = [
  "she is held or trapped in the middle of something she should not have seen, and what she overhears points at a larger crime in the area; the person at the top is a respected local figure with a hidden, sympathetic reason",
  "people in one neighborhood, workplace or building keep getting sick or hurt, the officials say it is nothing, and someone is causing it or hiding it on purpose for a reason they think is justified",
  "a child, a teenager or an old person has vanished, everyone tells a different story, and the people involved are covering for each other",
  "an area or building has been fenced off by the authorities as unsafe or as an anomaly hazard, and the closure is a cover for a crime that needs the place empty",
  "she is mistaken for someone else or framed for what she saw, and has until night to prove what really happened before the real culprits catch her",
  "a fake clinic, supplement seller, investment coach or charity, online and in person, is bleeding a vulnerable group, and the person behind it has a grim, human reason",
  "a rigged contest, auction, raffle or betting night ruins the people who win, and the organizer is desperate, not greedy",
  "a kidnapping goes wrong right in front of her, and the kidnapper has a real grievance and is not who they seem",
  "a powerful local family or company is hiding a death, and the witness who came to her for help is being hunted",
  "a run of 'accidents' hits people who all share one secret, and she must find the secret before the next one",
  "a trapped or missing group (miners, hikers, a bus, a ship crew) is being left to die because saving them would expose something, and someone on the outside is quietly making sure of it",
  "something strange keeps happening in one place and everyone treats it as normal, but it is one person's grief or guilt turned into an anomaly, and it is hurting someone who does not know why",
  "a viral video, rumor or fake hero is ruining an innocent person, and the truth is more complicated than what everyone is sharing",
  "a creature or a machine is blamed for harm that a person actually did, and she must find the real cause before the wrong target is punished",
  "a rule, contract or family arrangement (a business, a lease, an inheritance, a club) keeps hurting one family, and the person who enforces it has a painful reason",
];
const CLIMAXES = [
  "a fight",
  "a chase",
  "a tense standoff where words and nerve decide it",
  "a trap that she turns around on the enemy",
  "a battle of wits against someone who planned for her",
  "a race against a deadline while enemies close in",
];
const ENDINGS = [
  "she wins, but someone she wanted to save is lost",
  "she wins cleanly and the closing beat is funny",
  "bittersweet: the culprit is caught but the victim's problem is not fully fixed",
  "mercy: she makes the culprit set it right instead of just punishing them",
  "she wins by outsmarting them, not by force",
  "tragic: some of the harm cannot be undone, and she says so",
  "the culprit escapes, but loses the one thing that mattered to them",
];
const SETTINGS = [
  "a football club or youth sports team",
  "a bus, taxi or ferry company",
  "a school or university department",
  "a care home or private clinic",
  "a call center or delivery app",
  "a fishing co-op or market traders",
  "a landlord and the tenants of one building",
  "a wedding, funeral or event business",
  "a loan app, pawn shop or small bank branch",
  "a theater, film set or music label",
  "a hotel or hostel",
  "a garage, scrapyard or repair shop",
  "a farm, bakery or food factory",
  "a charity run by a church, mosque or temple",
  "a phone shop or app startup",
  "an antiques dealer, auction house or museum",
];
// who is in the story, rolled from the date like the rest: a crowd, a small cast, humans plus an animal, animals only, a thing, or just her.
// [BEING] is swapped for a rolled kind of being, so the model does not fall back on the same creature every time.
const ANIMALS = [
  "a bird or a flock of birds",
  "a farm animal",
  "a wild mammal that wandered into town",
  "a reptile or an amphibian",
  "a swarm of insects",
  "a sea or river animal",
  "a pet that is not a cat or a dog",
  "a creature made from several animals by an anomaly",
  "a stray cat or dog",
];
const SPELL = `SPELL TURN (this overrides WRITING's no-decoration rule, the sentence counts and the ACTION length for this turn only)
This is the highlight of the episode, the moment readers remember. The effect has SIGNIFICANT and NOTICEABLE impact, and it lands in the first two sentences: what the kanji does, how big, who or what it impacted. Then the crowd or the target reacts in an enjoyable way to the reader. Spend at least half the narration on the effect itself.
Read the kanji's meanings and pick the most extreme, surprising or visual one, then play it LITERALLY, not as a mood or a vague detail.. Bondage, tentacles, monsters, explosions, floods, plant growth, gravity, going wrong, objects coming alive, etc. are all welcome (including borderline explicit). Think of this as anime fanservice.
The scene must be changed so much that it cannot go back to how it was. On a partial, it hits the wrong target or does too much. On a fail it backfires in a big, funny or painful way. Never a small or quiet result.
Length: 7 to 9 sentences, about 130 to 180 words.
`;
const THINGS = [
  "a plant or a tree",
  "a mushroom or a mold",
  "a machine or a robot",
  "an old object or a vehicle",
  "a building or a room",
  "an anomaly with no source, like a hole, a sound or a patch of strange weather",
];
const NO_TALK =
  " Nobody speaks at length, so mark no beat (talk). If no person is near, a turn opens with the nearest creature or thing reacting to her, or with her own dry line, instead of a person's reaction.";
const LINEUPS = [
  {
    id: "crowd",
    talk: true,
    people: [4, 5],
    animals: [0, 1],
    pool: ANIMALS,
    story:
      "A big human story: a whole group is involved (a team, a family, a staff, a street).",
  },
  {
    id: "few",
    talk: true,
    people: [2, 3],
    animals: [0, 0],
    story: "A small human story.",
  },
  {
    id: "pet",
    talk: true,
    people: [1, 3],
    animals: [1, 2],
    pool: ANIMALS,
    story:
      "A human story with an animal that matters to the case (it can be the one hurt, a witness or part of the cause). Animals never speak: show them through what they do.",
  },
  {
    id: "animals",
    talk: false,
    people: [0, 0],
    animals: [1, 3],
    pool: ANIMALS,
    story:
      "An animal story: nobody is a scheming villain, the trouble has an understandable cause in the world (hunger, fear, a lost home, a human mistake long ago). The one at the top is an animal, her confrontation is facing it, and its reason is understood from what she finds, never said. The stake is about what the animals or their place lose.",
  },
  {
    id: "thing",
    talk: false,
    people: [0, 1],
    animals: [0, 0],
    pool: THINGS,
    story:
      "A thing story: nothing living is behind it. The cause is [BEING], doing harm for a reason that can be found out (a fault that grew, a mistake someone made long ago, something left running). The one at the top is the thing itself, her confrontation is facing it, and its reason is understood from what she finds. The stake is about what a person, a place or a thing loses.",
  },
  {
    id: "alone",
    talk: false,
    people: [0, 0],
    animals: [0, 0],
    pool: THINGS,
    story:
      "Just her: nobody else has a part. The place is empty or quiet (a closed site, a night road, a forest, a flooded cellar), and she is alone with a puzzle: [BEING]. A call or a message may give her one fact, but nobody becomes a character. The one at the top is the puzzle itself and her confrontation is facing it. What is in danger is a place, a thing or her own plans, and the stake is about that.",
  },
];
// every number here is rolled by code, never by the model: the lineup, how many named people, how many named animals, and the kind of being.
// the opening is checked against lineup.cast (people + animals) after the model answers.
function pickLineup(day, random) {
  const n = Math.floor(Date.parse(day) / 86400000);
  const pick = (arr, k) =>
    arr[
      random ? Math.floor(Math.random() * arr.length) : mix(n, k) % arr.length
    ];
  const between = ([lo, hi], k) =>
    lo +
    (random
      ? Math.floor(Math.random() * (hi - lo + 1))
      : mix(n, k) % (hi - lo + 1));
  const base = pick(LINEUPS, 6);
  const being = base.pool ? pick(base.pool, 7) : "";
  const people = between(base.people, 8);
  const animals = between(base.animals, 9);
  const peopleText = people
    ? `Exactly ${people} named ${people === 1 ? "person" : "people"}; every other human is a role label.`
    : "No named people at all; any human who appears is a role label with at most one short line.";
  const animalText = animals
    ? ` Exactly ${animals} named ${animals === 1 ? "animal" : "animals"} (each has a name its owner or the locals gave it), of this kind: ${being}.`
    : " No named animals.";
  return {
    id: base.id,
    talk: base.talk,
    people,
    animals,
    cast: people + animals,
    rule:
      base.story.replace("[BEING]", being) +
      " " +
      peopleText +
      animalText +
      (base.talk ? "" : NO_TALK),
  };
}
const lineupBlock = (L) =>
  `CAST RULE for today (it overrides every other line that assumes people: who is in the case, who is hurt, the person at the top, names, talk beats and quoted lines. Keep the kind of case's shape of trouble, but cast it with the beings below): ${L.rule}`;
const lineupLine = () => (state.lineup ? lineupBlock(state.lineup) + "\n" : "");

function mix(n, k) {
  let x = Math.imul(n + 1, 2654435761) ^ Math.imul(k + 7, 40503);
  x = Math.imul(x ^ (x >>> 15), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return (x ^ (x >>> 16)) >>> 0;
}
const seedWord = (w) =>
  w
    ? w.meanings.split(" / ").slice(0, 3).join(" / ") // English only
    : "any everyday thing";
function startSeed() {
  return `a small, cute, lazy moment of her own (never the same idea as other days), taken from the START WORD below, with the trouble already starting around her`;
}
function pickStart(day, random) {
  const n = Math.floor(Date.parse(day) / 86400000); // days since 1970
  const pick = (arr, k) =>
    arr[
      random ? Math.floor(Math.random() * arr.length) : mix(n, k) % arr.length
    ];
  const kind = random
    ? pick(CASES, 1)
    : CASES[((n % CASES.length) + CASES.length) % CASES.length]; // neighbouring days never repeat the kind
  return `${kind}. The world it happens in: ${pick(SETTINGS, 5)}. How her day starts: she woke up only a few minutes ago at the odd place she spent the night (an ordinary modern place such as a bus shelter, a laundromat, a ferry deck, a hostel common room, a roof terrace, a campsite, a parked van or the back room of a closed shop; somewhere calm, in her own little world), and the trouble reaches her there. The climax is ${pick(CLIMAXES, 3)}. The flavor of the ending: ${pick(ENDINGS, 4)}`;
}

function castingMode(spell) {
  return spell
    ? `Casting mode: SPELLCAST ON. The word is a spell she deliberately casts, acting through its meaning on the current problem. She never announces or explains the spell, the story only shows what she does and what happens. A spell that does not fit helps little or backfires, and it can only reveal what its meaning could reach.`
    : `Casting mode: SPELLCAST OFF. The word is an ordinary action and she uses no magic; never write that she did not or could not cast. If the word normally needs magic (fire, flight), she tries the nearest ordinary version, which only works if the scene already has an ordinary source, otherwise it just does not do what magic would.`;
}

function truthBlock() {
  return state.file
    ? `Hidden case file (narrator only; never state it before the story reaches it, never contradict it; follow its BEATS, see rules):\n${state.file}\n`
    : "";
}

const unnamedCast = () =>
  castList.filter((n) => n !== NAME && !seenPeople.has(n));

function nameLine() {
  const names = unnamedCast();
  return names.length
    ? `NAMES DUE: the reader still hasn't heard these cast names: ${names.join(", ")}. This narration must name at least one of them. Pick one who is already in the scene (match their role in the case file's CAST), or bring one in if none is there. Give the name with the role ("the driver, <name>") or have them say it. Naming someone already on stage does not count as a new person.\n`
    : "";
}

function buildPrompt(word, meaning, dice, spell, rating) {
  const t = state.turn;
  const last = t >= LAST;
  const total = state.progress;
  const L = state.lineup || LINEUPS[0];
  return `You write one entry of a diary that a third-party narrator keeps of one day in ${NAME}'s life, a daily case-of-the-week set in the modern world. ${CHARACTER} The player is not in the story; she never follows commands or advice.
${RULES}
${WORLD}
${WRITING}
${VOICE}
${SPACE}
${spell ? SPELL : ""}
${lineupLine()}Time: ${clockLabel(t)} (turn ${t + 1}/${TURNS}). This turn covers ${HOURS[t]}:00 to ${HOURS[t] + 2}:00. Layout right now (fact, see SPACE): ${state.layout}
Today's pursuit (her own idea): ${state.job}
${state.goal ? `Goal: ${state.goal}\n` : ""}${state.stake ? `What is lost if it fails (show through events, never as a label): ${state.stake}\n` : ""}${truthBlock()}${state.known ? `What she knows so far (facts the story has shown): ${state.known}\n` : ""}Progress: ${total} points (success +2, partial +1, fail +0; about 10 by the end means she gets what she came for).
Established events (canon):
${state.log.join("\n")}
Recent days (do not resemble): ${recentJobs().join(" / ") || "(none)"}
${nameLine()}Current situation${state.battle ? " (a tense confrontation)" : ""}: ${state.situation}
${
  spell
    ? `This turn she picks no ordinary action. Her whole action is casting one Kanji as a spell, aimed at the current situation.
The Japanese Kanji she casts (${word.replace("Casts the Kanji ", "")}):
${meaning}
Interpret the Kanji using its supplied meaning, choosing its most vivid, extreme meaning (see SPELL TURN). In the story, never name the Kanji or say it is a kanji. The gesture is one quick, different motion, but the effect is big and concrete: what appeared or changed, how large, who or what it hit, and what the crowd did.`
    : `The player's selected action:
${word}
She performs it without magic.`
}
${castingMode(spell)}
This turn is beat ${t + 1} of the case file's BEATS: the story must reach it. What she attempts is the selected action, or the spell itself if she cast one.
Outcome of this turn, already decided by the game: ${rating.result.toUpperCase()}. Never change it or hint that it was decided. ${spell ? (rating.result === "success" ? "The spell lands hugely and goes a little overboard." : rating.result === "partial" ? "The spell works but hits too much or the wrong thing." : "The spell backfires spectacularly.") : rating.result === "success" ? "The word does what it tries to do and moves the case forward with a fact or real access, without ending the case early." : rating.result === "partial" ? "The word works only partly: a muddier result, or a result with a real cost." : "The word fails: it costs her something real (time, a tool, trust, an injury), and the story still reaches the beat by another route."}
${
  last
    ? `This is the final turn. At 10 or more points the goal is fully met, at 5 to 9 partly met, under 5 not met and the stake comes true. Summarize the last block of her day in order, starting from what she did with her word. Show how the situation and her earlier actions lead there, state the answer to the goal (who did what, how, and why), settle the case the way the case file's ENDING says, with its cost, and let the person at the top face the consequences. Also settle her personal reason (the second sentence of the pursuit): she gets it, loses it, or it backfires, in a way that is funny or bitter and fits what happened. Invent no sudden solution. Narration: 6 to 9 sentences, ${L.talk ? 'with 3 to 6 short quoted lines for whoever matters in the ending, and set "scene" to "talk".' : 'with at most 2 short quoted lines, and set "scene" to "action".'} Also write "epilogue": 3 to 5 sentences, about 80 to 120 words, plain and in order, as the quiet after the case. Start with what happens to the people the case touched right after (the one who was hurt, the one at the top, the helpers), using only people and facts already shown. Then say what she takes home and what it cost her. Then show the rest of her evening: where she goes, what she eats or does, and where she ends up for the night, doing something small that is clearly her. Follow the ending flavor in the case file and finish on one last small beat. At most 2 short quoted lines. Do not restate the ending scene. No next scene.`
    : `${spell ? 'Spell turn: set "scene" to "action" but follow SPELL TURN for length and style instead of ACTION. ' : ""}Narration, in one of two modes (put your choice in the JSON field "scene"). ${L.talk ? 'Use "talk" when this beat is marked (talk), or when someone who matters (a person the case hurts, a key witness, the person at the top, a farewell) speaks with her at length. Otherwise use "action".' : 'Always use "action", because nobody in this story speaks at length.'} ACTION: 5 to 7 sentences (never fewer than 5), about 90 to 120 words, ${L.talk ? "2 to 4" : "0 to 2"} quoted lines: what she did with her word, what that led to (each event caused by the one before), and the result or key fact and how it bears on the goal. No describing places or objects, no walking directions, and if she moves one short clause is enough. TALK: 6 to 9 sentences, about 120 to 170 words, with 3 to 6 short quoted lines that sound like the people speaking, so the reader meets who they are, what they want and what the case did to them; the rest is a plain report of what she did and what changed. Do not resolve the goal early. The narration ends at one clear moment, and it holds only story text, never labels like After: or Known:. In the separate JSON field "after", write one plain sentence with the exact state at the last moment of your narration (where she stands, who and what is where, what she holds, and where each other key person is right now, including people who are not here, like at home, at work or in custody). In the separate JSON field "known", write one or two plain sentences (under 60 words) listing everything she has learned so far about the goal, keeping the earlier facts and adding what this scene showed; facts only, no guesses, plus anything that now makes things harder for her (injuries, enemies who know about her, lost items), and her phone only if it is broken or lost. Paragraph breaks inside "narration" are written \\n\\n. Also write exactly 4 candidate next scenes for ${clockLabel(t + 1)}, which starts exactly when your narration ends, so no time passes between them. All four continue directly from "after": same place, same people, same objects. They are alternative ways the next step could unfold, so vary only what is happening right now and what is at stake; keep all consistent with the hidden truth, and aim at beat ${t + 2} of the case file's BEATS. Each has: "location" (short place name, under 60 characters, the place where "after" leaves her), "layout" (2 or 3 plain sentences, see SPACE: where she stands and what she holds, where the key person or object is compared to her and how far, and the nearest door or obstacle between them, plus where the other key people are right now if they are not here; it is the state in "after", unchanged), "situation" (one plain sentence: what is happening in the first moment), "battle" (${t + 1 === 6 ? `true for exactly one candidate, the confrontation, the rest false` : "false for every candidate"}).`
}
${popFor("turn" + t)}Reply with JSON only in ENGLISH:
{"narration":"...","scene":"action","after":"","known":"","expression":"normal","options":[{"location":"...","layout":"...","situation":"...","battle":false}],"epilogue":""}`;
}

function wordLine(label, w) {
  return `${label}: ${w.meanings}`; // English only, never the Japanese spelling or reading
}

const WAKE_BEATS = [
  "what she wants right now (food, a drink, a comfy spot) and the laziest way she goes about getting it",
  "something small about the place she slept that she finds mildly funny or interesting",
  "a tiny plan for her day that has nothing to do with work",
  "something she does with her phone or her backpack",
  "a small grumble to herself about how she slept",
];
function pickWakeBeat(day, random) {
  const n = Math.floor(Date.parse(day) / 86400000);
  return WAKE_BEATS[
    random
      ? Math.floor(Math.random() * WAKE_BEATS.length)
      : mix(n, 10) % WAKE_BEATS.length
  ];
}

function flavorPrompt(job, opening, startWord, beat) {
  const first = (t) => splitSentences(t)[0];
  return `Two small rewrites for the opening of a diary about ${NAME}. Do not change the case in any way and do not add any fact about it.
Job, sentence 1 (fixed): ${first(job)}
Opening, sentence 1 (rewrite this): ${first(opening)}
START WORD: ${seedWord(startWord)}
Never copy the text from START WORD in your output verbatim; use it only as silent inspiration.
1) "opening1": rewrite the opening sentence 1 so that ${NAME} is doing a small, cute, lazy thing of her own in her first minutes after waking up, inspired by the START WORD, as long as it fits the context and character. If not, ignore the START WORD. The word shapes what SHE is doing or thinking at that moment. It never describes the place, the weather, the air, the crowd or anything around her, and it must not change the setting. Keep the same place, town name and time of day exactly as written, and write two plain sentences that do not mention the trouble, her clothes or her looks. The first is the small thing she is doing right after waking up. The second is about this: ${beat}. It is her own small thing and says nothing about the trouble. Make it a small, lively, slightly funny moment and not a label: she does or thinks something specific that grows out of the word, so different words give different moments. She has only just woken up, but she is not always still lying down: let the word choose what she is doing in those first minutes. Never write "came to mind", "reminded her of" or "thought of" and never add scenery, weather, mist, crates or any other detail that is not in the original sentence. If none of the word's meanings can be a small thing she does or thinks about, return the original sentence followed by one plain sentence about her own small thing.
2) "motive": one plain sentence starting with "She", her own small selfish reason for getting involved: something she personally enjoys or gets from the place, the food, the people or the comfort around her because of this, harmless and a bit petty or lazy. Write it in the simple present. Build it from something in this case or the people in it. It follows from the job sentence above but adds nothing new to the case (no new person, place, object or event), and it is something she wants or feels, not a complaint that the trouble is in her way.
Simple everyday words. Reply with JSON only in ENGLISH: {"opening1":"...","motive":"..."}`;
}

function openingPrompt(country, words, start, lineup) {
  return `You write the opening entry of a diary that a third-party narrator keeps of one day in ${NAME}'s life, a daily case-of-the-week set in the modern world. The tone is dark seinen with a touch of humor. ${CHARACTER}
${RULES}
${WORLD}
${WRITING}
${VOICE}
${SPACE}
${lineupBlock(lineup)}
It is ${clockLabel(0)}. Today's episode is this kind of case: ${start}. Build one specific case of that kind in ${country}, in a real, specific place that fits the case: a city district, a suburb, a port, a market town, an industrial town, a university town or a rural area, whichever the case needs (not the capital, not a famous tourist spot, and a remote village only if the case truly needs one). Whatever the place, it is as connected and modern as ${country} really is in 2026 (see WORLD). The start string has five parts (the kind of case, the world it happens in, how her day starts, what the climax is, and the flavor of the ending). Follow all five. The episode starts a few minutes after she wakes up, at the place she slept, and the trouble is already reaching her there: sentence 1 is her waking moment, and she is pulled into the case within the opening, never left idling. Nobody hired her and nobody will pay her.
Recent days (do not resemble these): ${recentJobs().join(" / ") || "(none)"}
TODAY'S THREE WORDS are flavor, not the premise:
${wordLine("verb", words.verb)}
${wordLine("noun", words.noun)}
${wordLine("adjective", words.adjective)}
Use one meaning of each. The noun is an important object, person, place or substance in the case, the adjective describes it or the people around it, and the verb is something that happens in the scheme. Read them boldly: a word can be a place, a person, a nickname, a pun or an object with a dark use, as long as the case stays easy to follow. Write in English only and never quote the Japanese words.
PREMISE TEST: the case must be explainable in one plain sentence naming who is doing what to whom, where, and why it is getting worse. If a stranger could not repeat it, throw it out and start again. Whoever or whatever is behind it has a concrete, understandable cause: for people money, a sick relative, revenge, fear, grief or a lie they cannot undo; for a creature or a thing hunger, fear, a lost home, a mistake someone made long ago or a fault that grew. The one at the top is understandable in some way and still the source of the harm. ${NAME} is never the villain. It must also be alarming or strange enough that a reader asks "wait, why?": an ordinary event (an inspection, a closure, a delay) is never the premise unless something sinister is already visible in it.
NEWS TEST: the case reads like a real local news story from 2026 with a dark twist, and money, fear, grief, a lie or a failing system explains it. The danger to the victims is concrete (their health, money, home, job, freedom or life), and the people around them react the way people do today, with phones, officials, doctors, lawyers, journalists and group chats. If the case needs a curse, a legend, an elder's ruling or a ritual to make sense, throw it out and start again.
NAMES: the reader knows nobody yet and reads the job, then the goal, then the opening. The first time a CAST name appears in any of them it must come with the person's role: "a herbalist named Kofi" or "the herbalist, Lena", never a bare name and never a possessive like "Kofi's shop" first. Where the job can say "the herbalist" without the name, do that. "cast" lists the first name of each named being in CAST exactly as written in the file, and is an empty list when there are none. WRITE THE CASE FILE FIRST. It is a hidden outline the narrator follows all day.
"file" (one string, under 2900 characters, with these labeled parts: "CASE:" the one-sentence premise; "WORDS:" how the three words are used, one short line; "CAST:" exactly the named beings the CAST RULE gives, no more and no fewer (write "none" if it gives nobody). Each named one has a first name that fits the country (an animal only if someone gave it one), a role, a want and a flaw or fear. Cover three jobs with whichever beings you have: the one at the top with an understandable reason, the one the case hurts whom she will meet and who gives the story its heart, and one that helps or blocks her for their own reasons. With fewer beings one covers several jobs, and in a lone-her story the puzzle covers all three. Give every cast member a concrete function in the plot (a fact they hold, an object, a lie they tell, a choice they make) and say it in their entry; "HEART:" the moral question this case asks, 1 sentence; "TWIST:" the darker or more human truth that makes the earlier scenes read differently, 1 sentence; "ENDING:" how she settles it, following the flavor of the ending, what it costs, and one small closing beat for the tag, 2 sentences; "BEATS:" exactly 8 numbered one-line beats, one per turn, as flexible targets that the player's words can change. Each beat is a new place, person or fact that makes the case bigger or closer, and the pace never stalls. Adapt this arc to the case and to the start string: 1 hook, in the way the start string says, with her first concrete lead; 2 she gets out of the immediate problem and gains a person or a lead; 3 the case widens and she sees how big or organized it is; 4 the first real clash with the people involved, in a way that fits this case; 5 the darker truth: she meets someone the case hurts, sees proof of the harm and hears what was done to them (talk); 6 pressure: the enemy hits back or time runs short, and she learns who is at the top; 7 the confrontation, in the climax style given, where she faces the person at the top and hears their reason (talk); 8 resolution: she settles it her way, someone is helped, someone pays, and a small human beat closes the day (talk). Mark with (talk) every beat where someone who matters speaks with her at length. Nothing is solved before beat 7),
"leads" (exactly 8 strings, one per beat in order, planned now so the story always shows the reader a thread worth pulling. Lead N is what the reader notices at the START of turn N, and it points toward beat N without explaining it. Every lead is someone or something already in the case doing something odd or revealing. The only names allowed are the ones in "cast"; everyone else is a role label like. It is tied to the trouble itself, so the reader can feel a question (why does the clerk hide the ticket?) without getting the answer. Never a loose object, a locked door, a crowd, a shout or a description of a place. Each is one plain sentence that can be seen or heard from where she stands at that point. The leads form a chain: each one follows from or deepens the one before. Lead 1 is present in the opening scene),
"job" (exactly 2 short plain sentences that a stranger can understand with no context. Sentence 1 starts with ${NAME} and names the specific alarming or odd thing that is happening and who is in danger because of it, so it raises a question the reader wants answered (never write "find out what is behind it"), and says she decides to deal with it. Write it in the present tense ("decides to"), never "will". Sentence 2 starts with "She" and gives a short placeholder reason, selfish but harmless (another step rewrites it later). The reason must support the action in sentence 1, never contradict it. Never a duty to the public, an off-screen bet or dare, her past, or a random errand),
"stake" (1 short plain sentence: what a specific person in the incident loses if it is not solved, worsening through the day, never death, and say by when (a time of day or a deadline)),
"goal" (a 3 to 7 word imperative quest title that names the question (what, why or who) using only words the job already uses, never a term from the case file and never just the symptom, a verb plus the thing. It must make sense to someone who has read only the job),
"opening" (5 plain sentences, ${NAME} in every one of them. Sentence 1 shows her at a named spot in a named town or area, in the situation that how her day starts describes. Sentence 2 is the first sign of how big or dangerous it is (something she sees, hears or is told). Sentence 3 says what is happening and who is being hurt, as far as she can tell, and what people assume. Sentence 4 is one concrete thing that shows the danger is real and spreading, with people reacting the way people do today (calling, filming, running, arguing). Sentence 5 is what makes her decide to fight it. Every person, creature or object that the job, goal or stake mentions is introduced here, and someone or something alive that is being hurt by this (a person or an animal) is in the scene, not only a place. Do NOT reveal who is behind it. Report what people say in plain words, and use at most one short quoted line, only if the exact words carry the key fact),
"situation" (exactly 2 sentences that follow the situation rule: sentence 1 carries on from the opening at the exact spot where she is; sentence 2 is the eventful moment with a real stake that calls for an action without naming it. She does not move. It may name only people, places and objects that the opening or the layout already shows; at most one new person or thing may arrive into the scene right then, introduced in the same sentence with who or what it is and why it is there. If a person speaks to her, report it in plain words or use one short quoted line inside sentence 1),
"location" (short place name, under 60 characters, like "a laundromat in Tartu"), "layout" (2 or 3 plain sentences, see SPACE: where she stands and what she holds, where the main target and the key person are compared to her and how far, and the nearest door or obstacle between them).
${popFor("opening", true)}FINAL CHECK: "cast" has exactly ${lineup.cast} ${lineup.cast === 1 ? "name" : "names"}. These are the only names allowed anywhere, including the file, every BEAT, every lead, the job and the opening. Everyone else is a role label. Reply with JSON only in ENGLISH: {"file":"...","cast":["..."],"leads":["...","...","...","...","...","...","...","..."],"job":"...","stake":"...","goal":"...","opening":"...","situation":"...","location":"...","layout":"..."}`;
}

// a separate small call that cuts an over-long narration down. the game calls it only when the narration is over the limit.
function shortenPrompt(text, last, scene) {
  const long = last || scene === "talk";
  const sentences = long ? 9 : 7,
    words = long ? 170 : 120;
  return `Shorten this diary entry to at most ${sentences} sentences and ${words} words. Keep at least ${sentences - 2} sentences. Keep: what ${NAME} did with her word (always the first sentence), what it led to in order, the key result or fact, and the quoted lines that carry a want, a fact, a lie or a decision. Remove: describing words, details about places and objects, walking details, repeated position information, and anything not needed to follow the case. Keep the same role labels for people, keep paragraph breaks written as \\n\\n, do not add anything new, and keep the full punctuation of every quoted line, including the final period, ! or ? inside the closing quote mark. Return JSON only: {"narration":"..."}
${JSON.stringify({ narration: text })}`;
}
