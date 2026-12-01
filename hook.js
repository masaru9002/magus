// the yellow text at the end of each turn, light-novel style: ONE sentence about a new event that hooks the reader,
// then 3 short choices for how she could tackle it. the choices are only suggestions: the player still types any word.
// returns {event, choices}.

// content words compared by their first 5 letters, so "alley" and "alleyway" count as the same word
const hookWords = (t) => [
  ...new Set(
    (t.toLowerCase().match(/[a-zà-ÿ]{5,}/g) || []).map((w) => w.slice(0, 5)),
  ),
];
const oneSentence = (t) =>
  t.split(/(?<=[.!?])\s+/).filter(Boolean).length === 1;
const hookStr = (x) => (typeof x === "string" ? x.trim() : "");
const wordsIn = (t) => (t.match(/\S+/g) || []).length;

// names the reader has never seen: capitalized words in the event (not the sentence start, not right after a quote mark)
// that appear nowhere in the text the reader has actually read
const normName = (w) => w.toLowerCase().replace(/['’]s$/, "");
function unseenNames(event, seenText) {
  const known = new Set((seenText.match(/[\p{L}'’-]+/gu) || []).map(normName));
  known.add(normName(NAME));
  const out = [];
  for (const m of event.matchAll(/\p{Lu}[\p{L}'’-]+/gu)) {
    if (m.index === 0) continue; // sentence start is always capitalized
    if (/[.!?]\s+$/.test(event.slice(0, m.index))) continue; // so is the start of any later sentence
    if (/["“‘']/.test(event[m.index - 1] || "")) continue; // start of a quoted line
    if (!known.has(normName(m[0])) && !out.includes(m[0])) out.push(m[0]);
  }
  return out;
}

// cast names from the case file that appear in the text but not in what the reader has read.
// unseenNames can't catch these when the name opens a sentence, so check the cast directly
const hasName = (t, n) =>
  new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "u").test(t);
const unseenCast = (text, seenText) =>
  (state.cast || []).filter((n) => hasName(text, n) && !hasName(seenText, n));
const allStrangers = (text, seenText) => [
  ...new Set([...unseenNames(text, seenText), ...unseenCast(text, seenText)]),
];

function hookPrompt(seed, narration, standing, lead, history) {
  return `You write the hook that ends one scene of a mystery story about ${NAME}. The player reads it, then types one word for what ${NAME} does. The hook is ONE new event plus 3 suggested ways to tackle it, like in a light novel.
${CHARACTER}
${truthBlock()}Today's pursuit: ${state.job || "(none)"}
Goal (the reader has seen this title): ${state.goal || "(none)"}
${state.stake ? `What is lost if it fails: ${state.stake}\n` : ""}${state.known ? `What she knows so far: ${state.known}\n` : ""}Everything the reader has read so far, in order (this is ALL the reader knows; the case file above and the planned thread below are hidden from them):\n${history || "(nothing yet)"}\nThe scene they have just read: ${narration}
Where she stands now: ${standing}
Rough idea from the narrator (use it only for who stands where): ${seed}
${lead ? `A thread planned for this scene (material for the event; it was planned before the player's word, so fit it to how things stand now): ${lead}\n` : ""}
${lineupLine()}
"event": exactly TWO sentences (35 to 60 words in total). Sentence 1 is a NEW event that has just happened or is just about to happen: someone is in danger, something is slipping away, a secret is coming out. It has to make the reader want to react right now. It is news (never restate the story above), it follows from the story, it ties to the case (the goal, the person in trouble or the person behind it), and it is a bridge to what comes next. Sentence 2 says who this hits or why it matters right now, tied to a person, place or object the reader has already read about. Dramatic, simple present tense, simple everyday words, one clear physical thing happening to one person or object that a reader can picture at once (in sentence 1), people called by their role, and a person's name may be used ONLY if that exact name already appears in what the reader has read above (names in the case file, the planned thread or the rough idea are unknown to the reader: call those people by role instead). Never nicknamed. Use only people, places and objects from the story so far or from where she stands; at most one new person may arrive, with where from said in the same sentence. Do not ask a question.
"choices": exactly 3 lines, 4 to 12 words each, in this order, each what ${NAME} does (never an order or "you"), doable from where she stands:
1) heart: what her kind heart makes her do before she thinks.
2) brain: what her wits make her do.
3) chaos: what her sense of humor makes her do.
Use different words and shapes per line, don't write the labels, and none may solve the case or reveal the truth.
Reply with JSON only in ENGLISH: {"event":"...","choices":["...","...","..."]}`;
}

async function writeHook(seed, context) {
  // both call sites pass `${narration} Where she stands now: ${layout}`
  const [narration, standing = ""] = context.split(" Where she stands now: ");
  const lead = (state.leads && state.leads[state.turn]) || ""; // state.turn is already the scene this hook opens
  const seen = new Set(hookWords(narration));
  const history = state.log.join("\n"); // same canon the turn prompt gets
  const seenText = history + " " + narration; // what the reader has read (not the hidden file, lead, seed or layout)
  let feedback = "";
  let best = null; // a usable event that missed a check; better than the raw seed if nothing passes
  for (let i = 0; i < 3; i++) {
    try {
      const o = await callLLM(
        hookPrompt(seed, narration, standing, lead, history) + feedback,
        {
          temperature: 0.8,
        },
      );
      const event = hookStr(o && o.event);
      const choices = (Array.isArray(o && o.choices) ? o.choices : [])
        .map(hookStr)
        .filter(Boolean)
        .slice(0, 3);
      const issues = [];
      const sc = event.split(/(?<=[.!?])\s+/).filter(Boolean).length;
      const eventOk =
        event &&
        sc >= 2 &&
        sc <= 3 &&
        wordsIn(event) >= 28 &&
        wordsIn(event) <= 65 &&
        !event.includes("?");
      if (!eventOk)
        issues.push(
          "The event has to be two sentences, 35 to 60 words in total, and not a question.",
        );
      const choicesOk =
        choices.length === 3 &&
        choices.every((c) => wordsIn(c) <= 16) &&
        new Set(choices.map((c) => c.toLowerCase())).size === 3;
      if (!choicesOk)
        issues.push("Give exactly 3 different choices, each at most 12 words.");
      const ew = hookWords(event);
      if (
        eventOk &&
        ew.length &&
        ew.filter((w) => seen.has(w)).length / ew.length >= 0.65
      )
        issues.push(
          "Your event repeated the story above. It has to be news: something new that just happened.",
        );
      const strangers = eventOk ? allStrangers(event, seenText) : [];
      if (strangers.length)
        issues.push(
          `You used the name ${strangers.join(", ")}, which the reader has never seen. Call that person by their role instead (for example "the clerk"), or leave the name out.`,
        );
      if (!issues.length) return { event, choices };
      if (eventOk && !strangers.length)
        best = { event, choices: choicesOk ? choices : [] };
      feedback =
        "\nYour previous attempt had problems: " +
        issues.join(" ") +
        " Write it again.";
    } catch (e) {
      console.warn("hook call failed:", e);
    }
  }
  if (best) return best;
  // last resort: the raw seed, with any name the reader has never seen swapped for "someone"
  let safe = seed;
  for (const n of allStrangers(seed, seenText))
    safe = safe.split(n).join("someone");
  return { event: safe, choices: [] };
}
