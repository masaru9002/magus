// scene.js: the opening prompt and the per-turn prompt. code owns the structure (which lead she follows, what she found,
// how it ends); the model only writes one scene at a time around facts the code hands it, plus the wording of the 3 buttons
// and her short inner monologue ("thought") that replaces the old "still unanswered" line.
// needs: state, clockLabel, blockLabel, HOURS, TURNS, LAST, REVEAL, phaseOf (game.js), NAME, CHARACTER, RULES, WORLD, WRITING, VOICE,
// SPACE, SPELL (prompts.js), castList, seenPeople (ui.js), castNames (names.js)

const traceOf = (id) => state.card.traces.find((t) => t.id === id);
// how many of the 4 traces she found decides the ending: all four, most (one missed), or little
const tierOf = (n) => (n >= 4 ? "full" : n >= 2 ? "partial" : "none");

// the hidden truth, for the narrator only
function cardBlock(card) {
  return [
    `PLACE: ${card.place}`,
    `THE ODD THING (what happens in front of her): ${card.odd}`,
    `THE STAKE (who loses what by when if she does not work it out): ${card.stake}`,
    `WHAT PEOPLE BELIEVE: ${card.assumed}`,
    `THE KEY FACT: ${card.fact}`,
    `TRUTH: ${card.truth}`,
    `THE CULPRIT: ${card.culprit.name}. Did: ${card.culprit.act}. Why: ${card.culprit.why}`,
    `HEART (the person the case is really about): ${card.heart}`,
    "CAST:",
    ...card.cast.map(
      (c) =>
        `- ${c.name}, ${c.role}. ${c.relation} Wants: ${c.wants} Secret or fear: ${c.secret}`,
    ),
    "TRACES:",
    ...card.traces.map(
      (t) => `- ${t.id} [found at: ${t.where}] ${t.what} => shows: ${t.shows}`,
    ),
    `ENDING IF SHE FOUND ALL 4 TRACES: ${card.endings.full}`,
    `ENDING IF SHE FOUND 2 OR 3: ${card.endings.partial}`,
    `ENDING IF SHE FOUND 0 OR 1: ${card.endings.none}`,
  ].join("\n");
}

function truthBlock() {
  return `Hidden case card (narrator only; never state it before the story reaches it, never contradict it; see rules):\n${cardBlock(state.card)}\n`;
}

// what she knows, owned by code (not rewritten by the model)
function knownBlock() {
  const got = state.found.map(traceOf);
  const lost = state.card.traces.filter((t) => !state.found.includes(t.id));
  return `What she has found so far (she knows exactly these facts):\n${got.length ? got.map((t) => `- ${t.what} (${t.where})`).join("\n") : "- nothing yet"}\nNot found yet (she does not know these; never show or hint at them unless this turn finds one): ${lost.length ? lost.map((t) => t.id).join(", ") : "none"}\n`;
}

const unnamedCast = () =>
  castList.filter((n) => n !== NAME && !seenPeople.has(n));

function nameLine() {
  const names = unnamedCast();
  return names.length
    ? `NAMES NOT YET SHOWN to the reader: ${names.join(", ")}. If one of them is in this scene, introduce them with their role (see the name rules); otherwise leave them out.\n`
    : "";
}

function castingMode(spell) {
  return spell
    ? `Casting mode: SPELLCAST ON. The kanji is a spell she deliberately casts, acting through its meaning on the current scene. She never announces or explains the spell, the story only shows what she does and what happens. A spell that does not fit helps little or backfires, and it can only reveal what its meaning could reach.`
    : `Casting mode: SPELLCAST OFF. The action is ordinary and she uses no magic; never write that she did not or could not cast.`;
}

// the 3 buttons. the card wrote them before any scene existed, so the narrator rewrites them to follow the scene it just wrote.
// offers: [{key, text, target}] in the order they will appear
function buttonsRule(offers) {
  return `"buttons": exactly ${offers.length} strings, in this order, one per choice the reader will see next:
${offers.map((o, i) => `${i + 1}) "${o.text}" (goes to: ${o.target})`).join("\n")}
Rewrite each one as what ${NAME} does next, 4 to 12 words, starting with a verb. The original only tells you the target and what she is after, so don't just reword it. Give it her own method: something a polite, normal person wouldn't think of or wouldn't dare, but that makes practical sense for learning something there. The reader should think "can she do that?" and then see why it might work. Use a clearly different kind of method for each choice, such as testing something herself, working on a person with nerve or charm, or taking a cheeky shortcut. Plain asking, inspecting, walking over or following is not enough. No magic, nothing gross or random just to seem odd, nobody gets hurt. Name only a person, place or object already in the story or your narration (by role, or by a name already shown), or something small anyone might carry. Never say what she will find, and never mention the key fact. Plan the scene (or opening) BEFORE writing it so all three targets show up in it: say who or what each one is, where it is compared to ${NAME}, and why it might matter. Showing a place or person is fine, never what she would find there. This beats the limits on new people and on describing places. A first-time reader must know exactly which person or place every button means. Never write "the" plus a thing the story has not shown.`;
}

// her inner monologue, shown in yellow under each scene. two sentences, first person, only what the reader has seen
// plus the traces she actually found. opening: true means nothing has been found yet.
function thoughtRule(opening) {
  return `"thought": exactly 2 sentences, 25 to 50 words in total, plain text with no quote marks, ${NAME}'s own thoughts in the first person ("I"), the way a person mutters while thinking things over, in everyday words. Sentence 1 puts together what she knows right now: only what the reader has seen ${opening ? "in the opening" : "in the story so far, plus the facts she has found (listed above)"}, never a trace she has not found. Sentence 2 says what still does not fit or who is in trouble if she gets it wrong, and ends on an open question she cannot answer yet. It never says where she will go or what she will do next, because the reader picks that. Do not retell the scene: draw something out of it. She may guess, but a guess is never the full truth and the stake is never solved here. People are called by role, or by name only if the reader has already seen that name. Dry, curious, a little lazy. Vary the shape every time (a doubt, a guess she is about to test, a contradiction she just spotted, a grumble about the clock), and never start two thoughts the same way.`;
}

// ---------- the opening ----------
// what exists at the start of the day, with no key fact, truth, traces or secrets
function openingBlock(card) {
  return [
    `PLACE: ${card.place}`,
    `HEADLINE (what a stranger can be told right away): ${card.headline}`,
    `THE STRANGE THING (already worded for a stranger): ${card.hook}`,
    `WHAT HAPPENS IN FRONT OF HER: ${card.odd}`,
    `WHO LOSES WHAT BY WHEN: ${card.stake}`,
    `WHAT PEOPLE BELIEVE: ${card.assumed}`,
    `THE PERSON AT THE HEART: ${card.heart}`,
    "PEOPLE:",
    ...card.cast.map((c) => `- ${c.name}, ${c.role}. ${c.relation}`),
  ].join("\n");
}
// returns JSON {job, goal, opening, layout, buttons, thought}. the reader sees: Today (job), Goal, the opening, then her thought.
function openingPrompt(card, country, offers, morning) {
  return `You write the opening entry of a diary that a third-party narrator keeps of one day in ${NAME}'s life, a daily mystery-flavoured episode set in the modern world. The tone is dry and curious, with real tension underneath. ${CHARACTER}
${RULES}
${WORLD}
${WRITING}
${VOICE}
${SPACE}
It is ${clockLabel(0)}, in ${country}. Here is today's hidden case card. The opening shows what ${NAME} can see and hear at the very start: the odd event, the person in trouble, and the pressure of the clock. It never reveals the truth, a trace or the heart's secret.
${openingBlock(card)}
HOW SHE ENTERS (the card's entry idea): ${card.entry}

NAMES: the reader knows nobody yet and reads the job, then the goal, then the opening, then the thought. The first time a CAST name appears in any of them it must come with the person's role: "a baker named Kofi" or "the baker, Lena", never a bare name and never a possessive like "Kofi's shop" first. Where the text can say "the baker" without the name, do that.

"job": 3 or 4 plain sentences in the present tense, written like the back-cover blurb of a mystery, for a stranger who knows nothing. Build it ONLY from the HEADLINE and THE STRANGE THING, plus the name and role of THE PERSON AT THE HEART. Start with that person: say who they are, with their name and role the first time ("a ... named ..."), and what is about to happen to them. Then say what happened and how it puts a person in danger. Then say the one thing about it that does not make sense, as a doubt, with nothing explained. The sentences must lean on each other ("because", "so", "but", "and now"), never read as a list of separate facts. Say what the person stands to lose in a way that makes the reader care, in plain words. The last sentence is in the third person: ${NAME} decides to find out the answer to the doubt just raised, naming the actual people or things in it. No reason or saying after it. Everything in the job must make literal sense: objects never act like people, and if a stranger would ask "how do they know that?", the text answers it. Every other person is a role label. Every object, place or group appears first as "a" or "an" plus what it is and where it is, never as "the". Use nothing from anywhere else in this prompt, and give no cause, answer or suspect.
"goal": a quest objective, like the line in a quest log: 4 to 12 words, starting with a verb. It is the one question the job leaves open, and it only mentions people and things the job already introduced.
"opening": 5 or 6 plain sentences in the simple past. The reader has just read the job, so never repeat its sentences: show the same events happening in front of her, with new concrete detail. Sentence 1 shows ${NAME} waking at a named spot in a named town or area (the card's entry). Sentence 2 is her casually starting her day: one small thing she does that is cute and shamelessly self-assured, like someone who treats the whole world as her bedroom and gets her little comforts her own way. No magic, nothing about the case. The reader should smile. Loose inspiration, skip it if it doesn't fit: ${morning}. Sentence 3 shows the odd event, with the person at the heart named and given a role. Sentence 4 says how the people around explain it and how they react (calling, filming, arguing). Sentence 5 is one thing somebody says or does that makes the stake and deadline clear, without giving the reason. An optional sentence 6 says what nags her. Do NOT reveal the truth. Use at most one short quoted line.
OBJECTS AND PLACES: the reader has seen nothing. The first time any object, place or group is mentioned, it gets "a" or "an" plus what it is and where it is, in the same sentence. After that first mention you may say "the". Before you write each "the", check that the same thing was already introduced with "a" earlier in the job, goal or opening. Do not copy the card's wording for things: say what the thing is.
"layout": 2 or 3 plain sentences (see SPACE): where she stands and what she holds, where the person at the heart and the nearest other people are compared to her and how far, and the nearest door or obstacle between them.
${buttonsRule(offers)}
${thoughtRule(true)}

FINAL CHECK: the only names allowed anywhere are ${castNames(card).join(", ")}, each introduced with a role the first time. Everyone else is a role label. Reply with JSON only in ENGLISH: {"job":"...","goal":"...","opening":"...","layout":"...","buttons":["...","...","..."],"thought":"..."}`;
}

// ---------- a turn ----------
// ctx: {word, meaning, spell, rating, lead, foundNow, offers}
//   lead      the lead she follows this turn (null on a spell turn or in the reveal and ending)
//   foundNow  id of the trace this turn gives her (null if none), decided by code from the dice
//   offers    [{key, text, target}] for the buttons she will see next turn (null on the last turn)
function actionBlock(ctx, phase) {
  const { word, meaning, spell, rating, lead, foundNow } = ctx;
  const res = rating.result;
  if (spell) {
    const open = state.card.traces.filter((t) => !state.found.includes(t.id));
    const spellFind =
      phase === "lead"
        ? `The spell may expose one thing she has not found yet, but ONLY if the kanji's own effect, acting on something already in the scene (a person, an object, the place, or herself), makes that thing show up at the place where it would be found: ${open.map((t) => `${t.id} (${t.what}, ${t.where})`).join("; ") || "none left"}. If it does, show it as the direct result of the effect, say where it was, and put its id in "found". A trace never arrives as a lucky object, document or message that nobody has been shown. If the kanji's effect cannot do that, or the outcome is a fail, leave "found" empty: the spell then changes the people and the situation, forces someone to act or to say out loud something they were holding back (only from the case card or the story so far), and the case moves because of it.`
        : `The scene's job is still the ${phase === "reveal" ? "reveal" : "ending"} below: the spell is how she does it. Leave "found" empty.`;
    return `This turn she picks no ordinary action. Her whole action is casting one Kanji as a spell, aimed at the current situation.
The Japanese Kanji she casts (${word.replace("Casts the Kanji ", "")}):
${meaning}
Interpret the Kanji using its supplied meaning, choosing its most vivid, extreme meaning (see SPELL TURN). In the story, never name the Kanji or say it is a kanji. The gesture is one quick, different motion, but the effect is big and concrete: what changed, how large, who or what it hit, and what the crowd did.
${spellFind}
${castingMode(true)}
Outcome of this turn, already decided by the game: ${res.toUpperCase()}. Never change it or hint that it was decided. ${res === "success" ? "The spell lands hugely and goes a little overboard." : res === "partial" ? "The spell works but hits too much or the wrong thing." : "The spell backfires spectacularly."}`;
  }
  const outcome =
    res === "success"
      ? "The action works cleanly."
      : res === "partial"
        ? "The action works only partly, with a small cost she pays right away (time, a lost thing, someone's trust, a scrape)."
        : "The action goes wrong and costs her something real (time, a tool, trust, an injury), and the story still moves on.";
  const head = `The player's selected action:\n${word}\nShe performs it without magic.\n${castingMode(false)}\nOutcome of this turn, already decided by the game: ${res.toUpperCase()}. Never change it or hint that it was decided. ${outcome}`;
  if (phase === "reveal") {
    const n = state.found.length;
    const missed = state.card.traces.filter((t) => !state.found.includes(t.id));
    return `${head}
REVEAL TURN. She has found ${n} of the 4 traces. The person at the heart (${state.card.heart}), the person in danger, and the culprit (${state.card.culprit.name}) are all in the room, plus whoever is about to act on the blame. The action above is how she starts talking. Whatever the outcome, she then says the answer out loud, in this order, one or two plain sentences each: what really happened, how it was done (tie in each found trace by what it showed), who did it by name, and why. The outcome only changes how it lands (the culprit's reaction, a cost, a crowd turning on her), never whether she says it. For any part that needs a trace she missed (${missed.map((t) => t.id).join(", ") || "none"}), she says she is guessing or gets that detail wrong. The culprit reacts last: denies, breaks down, runs or admits. Never invent facts the card does not hold. This is a TALK scene.`;
  }
  if (phase === "ending") {
    const tier = tierOf(state.found.length);
    return `${head}
ENDING TURN. She found ${state.found.length} of the 4 traces, so the ending tier is "${tier}": ${state.card.endings[tier]}
Follow that ending: the action above is what she does about it, it changes something for the person at the heart and settles the stake (fully, mostly or only a little, as the ending says), it costs someone something that stays lost, and it closes on one small human beat. Use only people, objects and facts shown earlier. Do not restate the reveal. This is a TALK scene.`;
  }
  // phase === "lead"
  if (lead && lead.trace) {
    const t = traceOf(lead.trace);
    if (foundNow)
      return `${head}
This action goes after one thing she can actually get here: ${t.what} (found at: ${t.where}). This turn she GETS it: show it plainly as something she sees, hears, reads or is told, with where it is, and she reacts with one dry line or action that shows what it does not fit. Do not explain the whole answer; it points toward: ${t.shows}. Do not show or hint at any other trace.`;
    return `${head}
This action goes after something she could have found here (${t.where}), but this turn she does NOT get it: it is gone, hidden, refused or misread. Show what goes wrong and what it costs, and do not reveal the thing in any way, not even in part. She leaves with nothing new about the case.`;
  }
  const side = lead ? lead.dead_end : "She finds nothing new.";
  return `${head}
This action does not turn up any proof. What she finds instead: ${side} Show it as one small, human, concrete detail that shows the pressure on someone or how people feel about what happened. It is not a trace and it tells her nothing about the cause. Do not show or hint at any trace.`;
}

function scenePrompt(ctx) {
  const { spell, offers } = ctx;
  const t = state.turn;
  const phase = phaseOf(t);
  const last = t >= LAST;
  // the thought is only shown when the next turn is still an investigation turn; reveal and ending use code-written lines
  const wantsThought = !last && t + 1 < REVEAL;
  const nextRule = last
    ? ""
    : ` "after": one plain sentence with the exact state at the last moment of your narration (where she stands, who and what is where, what she holds, and where each other key person is right now, including people who are not here). ${buttonsRule(offers)}${wantsThought ? " " + thoughtRule(false) : ""}`;
  const lengthRule = last
    ? `This is the final turn. Narration: 6 to 9 sentences, with 3 to 6 short quoted lines for whoever matters in the ending, and set "scene" to "talk". Also write "epilogue": 3 to 5 sentences, about 80 to 120 words, plain and in order, as the quiet after the case. Start with what happens to the people the case touched, using only people and facts already shown. Then say what she takes home and what it cost her. Then show the rest of her evening: where she goes, what she eats or does, and where she ends up for the night, doing something small that is clearly her. At most 2 short quoted lines. ${state.found.length < 4 ? `The last sentence of the epilogue is a plain narrator note telling the reader the one piece of the truth she never found out (use the traces she missed). ` : ""}Do not restate the ending scene. No next scene.`
    : phase === "reveal"
      ? `Narration: a TALK scene, 8 to 11 sentences, about 170 to 220 words, with 5 to 8 short quoted lines that sound like the people speaking. Set "scene" to "talk".${nextRule}`
      : `${spell ? 'Spell turn: set "scene" to "action" but follow SPELL TURN for length and style instead of ACTION. ' : ""}Narration, in one of two modes (put your choice in the JSON field "scene"). Use "talk" when someone who matters (the person at the heart, a key witness, a farewell) speaks with her at length. Otherwise use "action". ACTION: 5 to 7 sentences (never fewer than 5), about 90 to 120 words, 2 to 4 quoted lines: what she did, what that led to (each event caused by the one before), and the result. No describing places or objects beyond the one odd detail, no walking directions, and if she moves one short clause is enough. TALK: 6 to 9 sentences, about 120 to 170 words, with 3 to 6 short quoted lines that sound like the people speaking, so the reader meets who they are, what they want and what the case did to them; the rest is a plain report of what she did and what changed. Do not solve the case early. The narration ends at one clear moment, and it holds only story text, never labels like After:. Paragraph breaks inside "narration" are written \\n\\n.${nextRule}`;
  return `You write one entry of a diary that a third-party narrator keeps of one day in ${NAME}'s life, a daily mystery-flavoured episode set in the modern world. ${CHARACTER} The player is not in the story; she never follows commands or advice.
${RULES}
${WORLD}
${WRITING}
${VOICE}
${SPACE}
${spell ? SPELL : ""}Time: ${clockLabel(t)} (turn ${t + 1}/${TURNS}). This turn covers ${HOURS[t]}:00 to ${HOURS[t] + 2}:00. Layout right now (fact, see SPACE): ${state.layout}
Today's pursuit (her own idea): ${state.job}
${state.goal ? `Goal: ${state.goal}\n` : ""}${truthBlock()}${knownBlock()}Established events (canon):
${state.log.join("\n")}
${nameLine()}What she was thinking at the end of the last scene (the reader read this): ${state.situation}
${actionBlock(ctx, phase)}
${lengthRule}
Reply with JSON only in ENGLISH:
{"narration":"...","scene":"action","after":"","buttons":[],"thought":"","found":"","expression":"normal","epilogue":""}`;
}
