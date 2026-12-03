// ---------- state ----------
// shared constants and game state. everything here is global; the other files read and write it.
const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
const FRESH = new URLSearchParams(location.search).has("fresh"); // ?fresh skips today's cached case and rolls a random one (testing)
let selectedDay = today;
let dayWords = null; // {verb, noun, adjective}, each {form, reading, meanings}: the same for everyone on this date (loaded from JMdict)
let wordsLoad = 0; // guards against out-of-order loads when the date changes quickly
let busy = false;
let started = false;

// the day has 8 turns of two hours. turns 1-6 follow a lead from the case card, turn 7 is the reveal, turn 8 is the ending
const TURNS = 8; // 4 time blocks of 2 turns
const LAST = TURNS - 1;
const REVEAL = 6; // index of the reveal turn
const HOURS = [7, 9, 11, 13, 15, 17, 19, 21]; // each turn starts about two hours after the last
const BLOCKS = [
  { name: "Morning", bg: "assets/bg.webp" },
  { name: "Noon", bg: "assets/bg.webp" },
  { name: "Afternoon", bg: "assets/bg.webp" },
  { name: "Evening", bg: "assets/bg.webp" },
];
const blockOf = (t) => Math.floor(t / 2);
const timeLabel = (t) => BLOCKS[blockOf(t)].name;
const hh = (h) => String(h).padStart(2, "0") + ":00";
const blockLabel = (t) => `${hh(HOURS[t])} - ${hh(HOURS[t] + 2)}`; // the two hours this turn covers
const clockLabel = (t) => `${timeLabel(t)}, about ${HOURS[t]}:00`;
const phaseOf = (t) =>
  t < REVEAL ? "lead" : t === REVEAL ? "reveal" : "ending";
const EXPRESSIONS = { normal: "assets/eri.png" }; // swap in your own sprite(s)
const MAX_MANA = 10;
const MIN_SPELL_MANA = 2; // below this she cannot cast (a spell costs 2-5)
const IMBUE_COST = 1; // imbue: spend mana to add a bonus to a normal action's roll
const IMBUE_BONUS = 5;
const SPELL_BONUS = 7;

const state = {
  turn: 0,
  mana: MAX_MANA,
  spell: false, // spellcast toggle
  imbue: false, // imbue toggle (normal actions only)
  selectedChoice: null,
  log: [],
  job: "",
  goal: "",
  stake: "", // what is lost if she fails (from the card; hook.js reads it)
  card: null, // hidden case card (see case.js), never displayed
  country: "",
  found: [], // ids of the traces she found, owned by code
  burned: new Set(), // ids of the leads already followed
  offered: [], // [{text, lead}] the buttons on screen right now
  cast: [], // first names of the cast
  situation: "", // the yellow line under the last scene: her inner thought, or a code line in the reveal and ending
  layout: "", // where she stands and where everything relevant is (canon for the narrator)
  over: false,
};

// ---------- dice ----------
// the d20 roll, the dice panel, outcome bands, imbue and spell costs
// d20: 1-3 fail (15%), 4-11 partial (40%), 12-20 success (45%).
// on a lead that points at a trace, success and partial both give her the trace (partial with a cost) and a fail loses it for good.
const FAIL_MAX = 3;
const PARTIAL_MAX = 11;
const band = (d) =>
  d <= FAIL_MAX ? "fail" : d <= PARTIAL_MAX ? "partial" : "success";

// dice panel (reuses the old backpack panel on the right), drawn by code only
const diceEl = $("inventory");
if (diceEl) {
  const h = diceEl.previousElementSibling;
  if (h && h.tagName === "H3") h.textContent = "Dice";
  diceEl.style.listStyle = "none";
  diceEl.style.paddingLeft = "0";
}
function showDice(lines) {
  if (diceEl) diceEl.innerHTML = lines.map((l) => `<li>${l}</li>`).join("");
}
function rollAnimation(final) {
  return new Promise((resolve) => {
    let n = 0;
    const id = setInterval(() => {
      showDice([`Rolling d20... <b>${1 + Math.floor(Math.random() * 20)}</b>`]);
      if (++n >= 8) {
        clearInterval(id);
        showDice([
          `Roll: <b>${final}</b> (${band(final)} range)`,
          "Waiting for the story...",
        ]);
        resolve();
      }
    }, 80);
  });
}
showDice(["No roll yet"]);

function rateWord(dice, spell, imbue) {
  const score = dice + (imbue ? IMBUE_BONUS : 0) + (spell ? SPELL_BONUS : 0);
  const result = band(score);
  return { score, result };
}

const SPELL_COST = { fail: 2, partial: 3, success: 4 };
function spellCost(result) {
  return Math.min(SPELL_COST[result], state.mana);
}

// ---------- the buttons ----------
// the three actions on screen come from the case card, not from the model. turns 1-6: three of the leads not yet followed
// (at least one of them points at a trace she has not found), picked by a seeded shuffle so the day is the same for everyone.
// the reveal and the ending use the card's own moves.
function offerFor(t, burned, found) {
  const card = state.card;
  if (t === REVEAL)
    return card.reveal_moves.map((text) => ({ text, lead: null }));
  if (t > REVEAL) return card.final_moves.map((text) => ({ text, lead: null }));
  const open = card.leads.filter(
    (l) => !burned.has(l.id) && !(l.trace && found.includes(l.trace)),
  );
  const shuffled = seededShuffle(
    open,
    `${selectedDay}|offer|${t}|${[...burned].join(",")}`,
  );
  const pick = shuffled.slice(0, 3);
  const live = shuffled.filter((l) => l.trace);
  if (live.length && !pick.some((l) => l.trace)) {
    if (pick.length) pick[pick.length - 1] = live[0];
    else pick.push(live[0]);
  }
  if (!pick.length)
    pick.push({
      id: "l0",
      action: "Look around the place once more",
      trace: null,
      dead_end: "She finds nothing new.",
    });
  return pick.map((lead) => ({ text: lead.action, lead }));
}

// the buttons are written by the card before any scene exists, so the narrator rewrites their wording after each scene.
// a rewrite is used only if it is a sensible length and uses no cast name the reader has not seen; otherwise the card's wording stays.
const keyOf = (o) => (o.lead ? o.lead.id : o.text);
const targetOf = (o) =>
  o.lead && o.lead.trace
    ? traceOf(o.lead.trace).where
    : "wherever the original wording points";
function withButtons(items, buttons, seenText, names) {
  return items.map((o) => {
    const b = buttons.find((x) => x.key === keyOf(o));
    const ok =
      b &&
      b.text &&
      wordCount(b.text) >= 3 &&
      wordCount(b.text) <= 14 &&
      names.every((n) => !hasName(b.text, n) || hasName(seenText, n));
    return ok ? { ...o, text: b.text } : o;
  });
}

// the yellow line under each scene when the narrator's own thought is not used (reveal, ending, or a thought that failed its checks):
// built by code, so it can never leak. only questions she can still get an answer to are shown (a trace whose lead failed is gone for good)
function notesLine(t) {
  const phase = phaseOf(t);
  if (phase === "reveal")
    return "She has what she is going to get. Now she has to say it.";
  if (phase === "ending")
    return "It is out in the open. What does she do about it?";
  const open = state.card.traces.filter(
    (tr) =>
      !state.found.includes(tr.id) &&
      state.card.leads.some(
        (l) => l.trace === tr.id && !state.burned.has(l.id),
      ),
  );
  return open.length
    ? "Still unanswered: " +
        open
          .slice(0, 2)
          .map((tr) => tr.question)
          .join(" / ")
    : "Nothing here will answer her questions any more.";
}

// her thought is shown only if it is exactly two sentences and not too long
const thoughtOk = (t) => !!t && sentenceCount(t) === 2 && wordCount(t) <= 60;

// when a thought fails the checks, ask for just the thought (a small separate call) instead of showing the old questions line
async function fixThought(sceneText, opening) {
  const prompt = `You write one short inner thought for ${NAME}, the heroine of a mystery story. ${CHARACTER}
The story the reader has read so far:
${state.log.join("\n") || "(nothing yet)"}
The scene they just read: ${sceneText}
${opening ? "" : knownBlock()}${thoughtRule(opening)}
Reply with JSON only in ENGLISH: {"thought":"..."}`;
  for (let i = 0; i < 2; i++) {
    try {
      const o = await callLLM(prompt, { temperature: 0.8 });
      const th = str(o && o.thought);
      if (thoughtOk(th) && !hardWords(th).length) return th;
      console.warn("repaired thought still failed:", th);
    } catch (e) {
      console.warn("thought call failed:", e);
    }
  }
  return "";
}

// ---------- opening ----------
// the opening entry of the day: the case card, the opening text, name-introduction checks, caching
// the reader meets nobody before the opening. the first time a cast name shows up in what they read (job, goal, opening, thought, in that order)
// it has to come with a role: "a herbalist named Kofi", "the herbalist, Lena", "Kofi, the herbalist", or "I'm Teo" in a quoted line
const shownText = (o) =>
  [o.job, o.goal, o.opening, o.thought].filter(Boolean).join("\n");

// a blind reader: sees only the text, lists what it never explained
async function unexplained(seenBefore, newText) {
  const prompt = `You are a first-time reader. You have read only the text below and know nothing else.
TEXT ALREADY READ:
${seenBefore || "(nothing, this is the very start)"}
NEW TEXT, read in this order:
${newText}
List every person, object, place, event or claim in the NEW TEXT that it treats as already known (with "the", "his", "her", a bare name, or by just assuming it) but that nothing before it, in either text, introduced. Also list any conclusion a character draws from a fact the reader was never shown, and anything promised in the first lines that the rest never shows or explains. Ignore ordinary background any reader would assume. Be strict: if you had to guess what something meant, list it.
Reply with JSON only: {"unexplained":["short phrase copied from the text"]}`;
  try {
    const o = await callLLM(prompt, { temperature: 0.1 });
    return arrStr(o && o.unexplained).slice(0, 6);
  } catch (e) {
    return []; // a failed check never blocks the game
  }
}

function cleanOpening(o) {
  const x = {
    job: str(o && o.job),
    goal: str(o && o.goal),
    opening: str(o && o.opening),
    layout: str(o && o.layout),
    buttons: Array.isArray(o && o.buttons) ? o.buttons.map(str) : [],
    thought: str(o && o.thought),
  };
  return x.job && x.opening ? x : null;
}

async function writeJob(card) {
  const people = card.cast
    .map((c) => `${firstNameOf(c.name)}: ${c.role}. ${c.relation}`)
    .join("\n");
  const o = await callLLM(
    `Write the introduction to today's mystery, 4 sentences, following the SAMPLE's shape: where and what happened, who is suspected and why, why that person is in trouble, then ${NAME} stepping in. The SAMPLE only shows how what a good COHERENT premise should be. DO NOT copy verbatim. DO NOT use as gospel. Get creative with your paraphrasing. Write every sentence fresh from the NOTES. Use only the NOTES, in your own words, and leave out anything the reader doesn't need. Say the exact harm from "What is at stake" plainly, never a softer or vaguer version of it. Introduce every name with "named".
SAMPLE:
"In a small motel in Limoges, France, a 60-year-old business owner is found dead in his room with ten stab wounds. His 20-year-old son, named Francis, immediately becomes the prime suspect, as he was the only person inside the locked room with his father, and he has a well-known history of impulsive behavior and bitter family arguments. Though Francis pleads his innocence, no one is willing to listen before his trial begins. Convinced there is far more to the murder than meets the eye, ${NAME} sets out to uncover the truth and clear his name."
NOTES:
Place: ${card.place}
What happened: ${card.odd}
What people believe: ${card.assumed}
What is at stake: ${card.stake}
People:
${people}
Reply with JSON only: {"job":"..."}`,
    { temperature: 0.7 },
  );
  if (!str(o && o.job)) throw new Error("no introduction");
  return str(o.job);
}

async function getOpening() {
  const key = "case-v5-" + selectedDay;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  statusEl.textContent = "Building today's case...";
  const made = await makeCase(selectedDay, { words: dayWords, random: FRESH });
  if (!made.card || made.issues.length)
    throw new Error(
      "Could not build a case: " + (made.issues || []).join("; "),
    );
  const card = made.card;
  state.card = card; // the button helpers read it
  const names = castNames(card);
  const items = offerFor(0, new Set(), []);
  const offers = items.map((o) => ({
    key: keyOf(o),
    text: o.text,
    target: targetOf(o),
  }));
  const morning = pickFlavorWords(selectedDay, FRESH).start.meanings;
  const prompt = openingPrompt(card, made.country, offers, morning);
  const job = await writeJob(card);
  const jobNote = `\nINTRODUCTION: ${JSON.stringify(job)}`;
  let out,
    fallback = null,
    extra = "";
  for (let i = 0; i < 3 && !out; i++) {
    const cand = cleanOpening(
      await callLLM(prompt + jobNote + extra, { temperature: 0.9 }),
    );
    if (!cand) continue;
    cand.job = job;
    const bad = unintroduced(shownText(cand), names);
    const letters = placeholderNames(
      [cand.job, cand.goal, cand.opening, cand.thought].join("\n"),
    );
    const hard = hardWords(
      [cand.job, cand.goal, cand.opening, cand.thought].join("\n"),
    );
    const badThought = !thoughtOk(cand.thought);
    const goalWords = wordCount(cand.goal);
    const badGoal = goalWords < 4 || goalWords > 12;
    const cheapOk =
      !bad.length && !letters.length && !hard.length && !badThought && !badGoal;
    const gaps = cheapOk
      ? await unexplained(
          job,
          [cand.goal, cand.opening, cand.thought].join("\n") +
            "\n" +
            cand.buttons.map((b) => "Possible next action: " + b).join("\n"),
        )
      : [];
    if (cheapOk && !gaps.length) {
      out = cand;
    } else if (letters.length) {
      fallback = cand;
      extra = `\nYour previous attempt used a single letter (${letters.join(", ")}) as a person's name. Every named person needs a real name that fits the country and who they are. Write the whole thing again.`;
    } else if (bad.length) {
      fallback = cand;
      extra = `\nYour previous attempt showed the reader the name ${bad.join(", ")} with no introduction. The reader knows nobody. The first time a name appears in the job, goal, opening or thought (read in that order), write it together with the person's role: "a baker named Kofi" or "the baker, Lena". Never a bare name, never a possessive like "Kofi's shop" before that. Write the whole thing again.`;
    } else if (gaps.length) {
      fallback = cand;
      extra = `\nA first-time reader could not follow these parts, because nothing explained them first: ${gaps.join("; ")}. The job is read first and must make sense alone. Explain each thing in the sentence where it first appears (what it is, where it is), or cut it. The opening must show what the job promises. Write the whole thing again.`;
    } else {
      fallback = cand;
      extra =
        "\nYour previous attempt had problems." +
        (hard.length
          ? ` It used hard words (${hard.join(", ")}): say each one in plain everyday words a reader who learned English as a second language knows, and keep the same length.`
          : "") +
        (badThought
          ? ` The "thought" must be exactly 2 sentences, at most 60 words, in her own first-person voice.`
          : "") +
        (badGoal ? ` The "goal" must be 4 to 12 words.` : "") +
        " Write the whole thing again.";
    }
  }
  if (!out && fallback) {
    // last resort: attach a minimal introduction to the first mention of each unintroduced name
    out = fallback;
    for (const n of unintroduced(shownText(out), names))
      for (const k of ["job", "opening", "thought"]) {
        const re = new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "u");
        if (re.test(out[k])) {
          const c = card.cast.find((x) => firstNameOf(x.name) === n);
          out[k] = out[k].replace(
            re,
            c ? `the ${c.role.toLowerCase()}` : "someone",
          );
          break;
        }
      }
  }
  if (!out) throw new Error("Bad opening");
  if (!thoughtOk(out.thought)) {
    console.warn(
      "opening thought failed the checks, asking again:",
      out.thought,
    );
    out.thought = await fixThought(out.opening, true);
  }
  const buttons = withButtons(
    items,
    out.buttons.map((text, i) => ({ key: items[i] && keyOf(items[i]), text })),
    shownText(out),
    names,
  ).map((o) => o.text);
  const bundle = { ...out, buttons, card, country: made.country };
  try {
    localStorage.setItem(key, JSON.stringify(bundle));
    localStorage.setItem(
      "recent-countries",
      JSON.stringify([...recentCountries(), made.country].slice(-8)),
    );
  } catch (e) {
    /* ignore */
  }
  return bundle;
}

// ---------- turns and startup ----------
// the turn loop and startup. everything else lives in the other files (see index.html for the load order).

// ---------- day words ----------
async function refreshDayWords() {
  const id = ++wordsLoad;
  dayWords = null;
  startBtn.disabled = true;
  scenarioEl.textContent = "Loading words from JMdict...";
  try {
    const words = await pickDayWords(selectedDay);
    if (id !== wordsLoad) return; // the date changed while loading
    dayWords = words;
    startBtn.disabled = false;
    showDayWords();
  } catch (e) {
    if (id !== wordsLoad) return;
    scenarioEl.textContent = "Could not load words: " + e.message;
  }
}
dateEl.addEventListener("change", () => {
  if (started || busy) return;
  if (!dateEl.value) {
    wordsLoad++;
    dayWords = null;
    startBtn.disabled = true;
    scenarioEl.textContent = "Choose a date to preview its words.";
    return;
  }
  selectedDay = dateEl.value;
  refreshDayWords();
});

// ---------- turn ----------
async function submit() {
  if (!started || busy || state.over) return;

  const t = state.turn;
  const phase = phaseOf(t);
  const last = t >= LAST;
  // her thought is only used when the next turn is still an investigation turn (matches scene.js)
  const wantsThought = !last && t + 1 < REVEAL;
  const spell = state.spell;
  const imbue = spell && state.imbue && state.mana >= IMBUE_COST;
  let word = state.selectedChoice;
  let meaning = "";
  let kanji = "";
  let lead = null;

  if (spell) {
    kanji = inputEl.value.trim();

    if (!/^\p{Script=Han}$/u.test(kanji)) {
      statusEl.textContent = "Enter exactly one Kanji character.";
      return;
    }

    try {
      meaning = await lookupKanjiMeaning(kanji);
    } catch (e) {
      statusEl.textContent = e.message;
      return;
    }
    word = `Casts the Kanji ${kanji}`;
  } else if (!word) {
    statusEl.textContent = "Pick one of the actions or Spellcast.";
    return;
  } else {
    const o = state.offered.find((x) => x.text === word);
    lead = o ? o.lead : null;
  }
  busy = true;
  statusEl.textContent = "Writing the story...";
  try {
    const dice = spell ? 1 + randomInt(20) : 0;
    const anim = spell ? rollAnimation(dice) : Promise.resolve();
    const rating = spell
      ? rateWord(dice, spell, imbue)
      : { score: 0, result: "success" };

    // code decides what she gets: a lead that points at a trace gives it on a success or a partial, and a fail loses it for good.
    // a spell may uncover one trace instead, and the model says which (checked below)
    let foundNow =
      phase === "lead" && lead && lead.trace && rating.result !== "fail"
        ? lead.trace
        : null;
    const burnedNext = new Set(state.burned);
    if (lead && phase === "lead") burnedNext.add(lead.id);
    const preview = last
      ? null
      : offerFor(
          t + 1,
          burnedNext,
          foundNow ? [...state.found, foundNow] : state.found,
        );
    const previewOffers =
      preview &&
      preview.map((o) => ({
        key: keyOf(o),
        text: o.text,
        target: targetOf(o),
      }));

    let out,
      err,
      shortDraft = null,
      extra = "";
    for (let i = 0; i < 3 && !out; i++) {
      try {
        const draft = validate(
          await callLLM(
            scenePrompt({
              word,
              meaning,
              spell,
              rating,
              lead,
              foundNow,
              offers: previewOffers,
            }) + extra,
            { temperature: spell ? 1.0 : 0.7 },
          ),
          last,
        );
        // ask once for a better version if the narration is too short or breaks a writing rule; the third try is accepted as it is
        const problems = [];
        const talk = draft.scene === "talk" || phase !== "lead";
        const min = spell ? 130 : last || talk ? 120 : 85;
        if (wordCount(draft.narration) < min)
          problems.push(
            `Your previous narration was too short (${wordCount(draft.narration)} words). Write it again with at least ${min} words, fuller but still plain: what she did, what it led to step by step, and what she learned or lost.`,
          );
        const letters = placeholderNames(draft.narration);
        if (letters.length)
          problems.push(
            `You used a single letter (${letters.join(", ")}) as a person's name. Give each person a real name that fits the country and who they are, or call them by role.`,
          );
        const tics = overusedTics(state.log.join("\n"), draft.narration);
        if (tics.length)
          problems.push(
            `You overused these habits: ${tics.join(", ")}. Write the same events without them. Vary her gestures, and show her personality through what she does or says instead.`,
          );
        // a cast name the reader has not seen yet has to arrive with its role (same rule the opening is held to)
        const strangers = unintroduced(
          [draft.narration, draft.epilogue, draft.thought].join("\n"),
          castList.filter((n) => n !== NAME && !seenPeople.has(n)),
        );
        if (strangers.length)
          problems.push(
            `You used the name ${strangers.join(", ")}, but the reader has never seen it. The first time a name appears it has to come with the person's role in the same sentence ("the manager, Farhad" or "Farhad, the manager"), or the person says it in a quoted line ("I'm Farhad"). Until that moment call the person by role only. This includes her "thought".`,
          );
        const hard = hardWords(
          [draft.narration, draft.epilogue, draft.thought].join("\n"),
        );
        if (hard.length)
          problems.push(
            `You used hard words (${hard.join(", ")}). Say each one in plain everyday words a reader who learned English as a second language knows, and keep the same length by showing more of what people do and say.`,
          );
        if (wantsThought && !thoughtOk(draft.thought))
          problems.push(
            `Your "thought" must be exactly 2 sentences and at most 60 words, in her own first-person voice: sentence 1 puts together what she knows, sentence 2 says what does not fit and ends on an open question, never on what she will do next.`,
          );
        if (last && wordCount(draft.epilogue) < 70)
          problems.push(
            `Your epilogue was too short (${wordCount(draft.epilogue)} words). Write it again with at least 70 words: what happened to the people after, what she took home, and how she spent the rest of her evening until she went to sleep.`,
          );
        if (!problems.length && i < 2 && phase === "lead") {
          const gaps = await unexplained(
            `Today: ${state.job}\nGoal: ${state.goal}\n${state.log.join("\n")}\n${state.situation}`,
            [
              draft.narration,
              draft.thought,
              ...(draft.buttons || []).map((b) => "Possible next action: " + b),
            ]
              .filter(Boolean)
              .join("\n"),
          );
          if (gaps.length)
            problems.push(
              `A first-time reader could not follow these parts of your scene, because nothing before them explained them: ${gaps.join("; ")}. Explain each one where it first appears or cut it, and never draw a conclusion from a fact the reader has not been shown.`,
            );
        }
        if (problems.length && i < 2) {
          shortDraft = draft;
          extra = "\n" + problems.join(" ") + " Keep the same outcome.";
          continue;
        }
        out = draft;
      } catch (e) {
        err = e;
      }
    }
    if (!out && shortDraft) out = shortDraft;
    if (!out) throw err;
    out.narration = fixQuotePunctuation(
      await shortenIfLong(
        out.narration,
        last,
        spell ? "talk" : out.scene,
        phase === "reveal",
      ),
    );
    const strangers = unintroduced(
      [out.narration, out.thought, out.epilogue].join("\n"),
      state.cast.filter((n) => !seenPeople.has(n)),
    );
    for (const k of ["narration", "thought", "epilogue"])
      out[k] = swapNames(out[k], strangers);
    // a spell uncovers a trace only if the model named a trace she has not found and the outcome was not a fail
    if (
      spell &&
      phase === "lead" &&
      rating.result !== "fail" &&
      state.card.traces.some((x) => x.id === out.found) &&
      !state.found.includes(out.found)
    )
      foundNow = out.found;
    await anim;
    const cost = spell
      ? spellCost(rating.result) + (imbue ? IMBUE_COST : 0)
      : 0;
    showDice(
      (spell
        ? [
            `Roll: <b>${dice}</b> (${band(dice)} range)`,
            imbue ? `Imbue: <b>+${IMBUE_BONUS}</b> (-${IMBUE_COST} mana)` : "",
            `Spell bonus: <b>+${SPELL_BONUS}</b>`,
            `Adjusted roll: <b>${rating.score}</b> (${rating.result} range)`,
            `Outcome: <b>${rating.result}</b>`,
            `Spell cost: <b>${cost}</b> mana`,
          ]
        : ["No roll for ordinary actions"]
      )
        .concat(foundNow ? [`Found: <b>${foundNow}</b>`] : [])
        .filter(Boolean),
    );

    state.mana = clamp(state.mana - cost, 0, MAX_MANA);
    if (foundNow) state.found.push(foundNow);
    if (lead && phase === "lead") state.burned.add(lead.id);
    $("sprite").src = EXPRESSIONS[out.expression];
    const tag = spell ? `spell${imbue ? ", imbued" : ""}, -${cost} mana, ` : "";
    addStory(
      `> ${spell ? `Spellcast [Kanji: ${kanji}] (${tag}${rating.result})` : word}`,
      "player",
    );
    addStory(out.narration);
    const learned = foundNow ? traceOf(foundNow) : null;
    state.log.push(
      `Turn ${t + 1} (${blockLabel(t)}): scene shown: ${state.situation} ${spell ? `She cast the Kanji ${kanji} (meaning: ${meaning.split("\n")[0].split("; ").slice(0, 3).join("; ")}) as her whole action` : `Her action: ${word}`} (${rating.result}). What happened: ${out.narration}${learned ? ` She now knows: ${learned.what} (${learned.where}).` : ""}`,
    );

    state.turn++;
    if (last) {
      state.over = true;
      addStory(out.epilogue);
      addStory("The day is over.", "next");
    } else {
      state.layout = out.after || state.layout;
      // her own thought when it passed the checks; otherwise the code-written line
      let thought = wantsThought && thoughtOk(out.thought) ? out.thought : "";
      if (wantsThought && !thought) {
        console.warn("thought failed the checks, asking again:", out.thought);
        statusEl.textContent = "Writing her thoughts...";
        thought = await fixThought(out.narration, false);
        thought = swapNames(
          thought,
          unintroduced(
            thought,
            state.cast.filter((n) => !seenPeople.has(n)),
          ),
        );
      }
      // reveal and ending keep their code-written lines; an investigation turn shows her thought or nothing
      state.situation = wantsThought ? thought : notesLine(state.turn);
      state.offered = withButtons(
        offerFor(state.turn, state.burned, state.found),
        (out.buttons || []).map((text, i) => ({
          key: previewOffers[i] && previewOffers[i].key,
          text,
        })),
        state.log.join("\n"),
        state.cast,
      );
      if (state.situation) addStory(state.situation, "next");
      showChoices(state.offered.map((o) => o.text));
    }
    statusEl.textContent =
      spell && state.mana < MIN_SPELL_MANA
        ? "Out of mana: spells are locked."
        : "";
  } catch (e) {
    statusEl.textContent = "Error: " + e.message;
  }
  busy = false;
  render();
}
$("submitBtn").addEventListener("click", submit);
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing) submit();
});

// ---------- start ----------
async function startGame() {
  if (busy || started) return;
  if (!dateEl.value) {
    statusEl.textContent = "Choose a date first.";
    return;
  }
  selectedDay = dateEl.value;
  if (!dayWords) {
    statusEl.textContent = "The words are still loading.";
    return;
  }
  showDayWords();
  busy = true;
  dateEl.disabled = true;
  startBtn.disabled = true;
  statusEl.textContent = `Writing the story for ${selectedDay}...`;
  try {
    const o = await getOpening();
    state.card = o.card;
    state.country = o.country || "";
    state.job = o.job;
    state.goal = o.goal || "";
    state.stake = o.card.stake || "";
    state.layout = o.layout || o.card.entry;
    state.cast = castNames(o.card); // also covers a cached opening, where getOpening returned early
    setCast(state.cast);
    state.situation = o.thought || "";
    state.log.push("Opening: " + o.opening);
    addStory(selectedDay, "next", true);
    addStory("Today: " + o.job, "next", true, true);
    if (o.goal) addStory("Goal: " + o.goal, "next", true);
    addStory(o.opening);
    if (state.situation) addStory(state.situation, "next");
    state.offered = offerFor(0, state.burned, state.found).map((x, i) => ({
      ...x,
      text: (o.buttons && o.buttons[i]) || x.text,
    }));
    showChoices(state.offered.map((x) => x.text));

    started = true;
    inputEl.disabled = true;
    $("submitBtn").disabled = true;
    statusEl.textContent = "";
  } catch (e) {
    statusEl.textContent =
      "Opening failed: " + e.message + " (press Start to retry)";
    dateEl.disabled = false;
    startBtn.disabled = false;
  }
  busy = false;
  render();
}
startBtn.addEventListener("click", startGame);

dateEl.value = selectedDay;
render();
refreshDayWords();
loadKanji().catch(() => {}); // warm the cache so the first spellcast is instant (errors show when a spell is cast)
