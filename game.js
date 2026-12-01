// ---------- state ----------
// shared constants and game state. everything here is global; the other files read and write it.
const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
const FRESH = new URLSearchParams(location.search).has("fresh"); // ?fresh skips today's cached opening (testing)
let selectedDay = today;
let dayWords = null; // {verb, noun, adjective}, each {form, reading, meanings}: the same for everyone on this date (loaded from JMdict)
let wordsLoad = 0; // guards against out-of-order loads when the date changes quickly
let busy = false;
let started = false;

const TURNS = 8; // 4 time blocks of 2 turns
const LAST = TURNS - 1;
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
const START_LOCATION = "the place she spent the night";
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
  used: new Set(),
  log: [],
  job: "",
  goal: "",
  file: "", // hidden case file, never displayed
  leads: [], // one planned thing to show the reader per turn, written with the case file
  cast: [], // first names of the cast, used by the hook to catch names the reader has not seen
  known: "", // what she has learned so far, rewritten by the model every turn
  stake: "", // hidden, never displayed
  progress: 0, // success +2, partial +1
  sceneLocation: START_LOCATION, // short place name
  layout: "", // where she stands and where everything relevant is (canon for the narrator)
  situation: "",
  battle: false,
  over: false,
};

// ---------- dice ----------
// the d20 roll, the dice panel, outcome bands, imbue and spell costs
// d20: 1-3 fail (15%), 4-11 partial (40%), 12-20 success (45%).
// tuned so the average progress (success +2, partial +1) is about 1.3 per turn, i.e. about 10 over 8 turns, which is what the story needs for a good ending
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

function rateWord(word, meaning, dice, spell, imbue) {
  const score = dice + (imbue ? IMBUE_BONUS : 0) + (spell ? SPELL_BONUS : 0);
  const result = band(score);
  return { score, baseResult: result, result };
}

const SPELL_COST = { fail: 2, partial: 3, success: 4 };
function spellCost(result) {
  return Math.min(SPELL_COST[result], state.mana);
}

// ---------- opening ----------
// the opening entry of the day: generation, name-introduction checks, caching
const recentJobs = () => {
  try {
    return JSON.parse(localStorage.getItem("recent-goals") || "[]");
  } catch (e) {
    return [];
  }
};

// the reader meets nobody before the opening. the first time a cast name shows up in what they read (job, goal, opening, in that order)
// it has to come with a role: "a herbalist named Kofi", "the herbalist, Lena", "Kofi, the herbalist", or "I'm Teo" in a quoted line
const shownText = (o) => [o.job, o.goal, o.opening].filter(Boolean).join("\n");
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function castNames(o) {
  let names = (Array.isArray(o.cast) ? o.cast : [])
    .map((x) => (typeof x === "string" ? x.trim().split(/\s+/)[0] : ""))
    .filter(Boolean);
  if (!names.length && !Array.isArray(o.cast) && typeof o.file === "string") {
    // the model skipped the "cast" field: read the CAST part of the case file instead
    const sec =
      (o.file.match(/CAST:([\s\S]*?)(?:HEART:|TWIST:|ENDING:|$)/) || [])[1] ||
      "";
    names = sec
      .split(/\n|;|\d\)/)
      .map((c) => (c.match(/\p{Lu}[\p{L}'’-]+/u) || [])[0])
      .filter(Boolean);
  }
  return [...new Set(names)];
}
function unintroduced(text, names) {
  const bad = [];
  for (const n of names) {
    const m = new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "u").exec(text);
    if (!m) continue; // never shown to the reader, nothing to introduce
    const before = text.slice(Math.max(0, m.index - 45), m.index);
    const after = text.slice(m.index + n.length, m.index + n.length + 30);
    const ok =
      /\b(?:named|called)\s+(?:\p{Lu}[\p{L}.]*\s+)?$/u.test(before) || // a herbalist named X
      /\b(?:I['’]m|I am|my name is|call me)\s+$/i.test(before) || // "I'm X"
      /\b(?:the|a|an|her|his|their)\s+(?:\p{L}+[ -]){0,2}\p{L}+,\s*$/u.test(
        before,
      ) || // the herbalist, X
      /^,\s+(?:the|a|an|her|his|their)\s/.test(after); // X, the herbalist
    if (!ok) bad.push(n);
  }
  return bad;
}

async function getOpening() {
  const key = "opening-v52-" + selectedDay;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  const country = pickCountry();
  const lineup = pickLineup(selectedDay, FRESH);
  const prompt = openingPrompt(
    country,
    dayWords,
    pickStart(selectedDay, FRESH),
    lineup,
  );
  let out,
    fallback = null,
    extra = "";
  for (let i = 0; i < 3 && !out; i++) {
    const cand = cleanOptions(
      [await callLLM(prompt + extra, { temperature: OPENING_TEMPERATURE })],
      true,
    )[0];
    if (!cand) continue;
    const bad = unintroduced(shownText(cand), castNames(cand));
    const letters = placeholderNames(
      [cand.file, cand.job, cand.goal, cand.opening].filter(Boolean).join("\n"),
    );
    const wrongCount = castNames(cand).length !== lineup.cast;
    console.log(
      "opening try",
      i + 1,
      "want",
      lineup.cast,
      "got",
      castNames(cand),
    );
    const noName =
      castNames(cand).length &&
      !castNames(cand).some((n) => hasName(cand.opening, n));
    if (!bad.length && !letters.length && !wrongCount && !noName) {
      out = cand;
    } else if (letters.length) {
      fallback = cand;
      extra = `\nYour previous attempt used a single letter (${letters.join(", ")}) as a person's name. Every named person needs a real name that fits the country and who they are, a different one for each. Write the whole thing again.`;
    } else if (wrongCount) {
      fallback = cand;
      extra = `\nYour previous attempt had ${castNames(cand).length} named beings in "cast", but the CAST RULE gives exactly ${lineup.cast}. Write the whole thing again with exactly ${lineup.cast}.`;
    } else if (!bad.length && noName) {
      fallback = cand;
      extra = `\nYour opening named nobody. In sentence 2, 3, 4 or 5, name at least one cast member who is there, with their role. Write the whole thing again.`;
    } else {
      fallback = cand;
      extra = `\nYour previous attempt showed the reader the name ${bad.join(", ")} with no introduction. The reader knows nobody. The first time a name appears in the job, goal or opening (read in that order), write it together with the person's role: "a herbalist named Kofi" or "the herbalist, Lena". Never a bare name, never a possessive like "Kofi's shop" before that. Write the whole thing again.`;
    }
  }
  if (!out && fallback) {
    // last resort: attach a minimal introduction to the first mention of each unintroduced name
    out = fallback;
    for (const n of unintroduced(shownText(out), castNames(out)))
      for (const k of ["job", "opening"]) {
        const re = new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "u");
        if (re.test(out[k])) {
          out[k] = out[k].replace(re, `someone named ${n}`);
          break;
        }
      }
  }
  if (!out) throw new Error("Bad opening");
  const names = castNames(out);
  const draft = { opening: out.opening, job: out.job };
  // the hook call reads the case file from state, so fill it in first
  try {
    const f = await callLLM(
      flavorPrompt(
        out.job,
        out.opening,
        flavorWords.start,
        pickWakeBeat(selectedDay, FRESH),
      ),
      { temperature: 0.9 },
    );
    const sents = splitSentences;
    if (typeof f.opening1 === "string" && f.opening1.trim())
      out.opening = [f.opening1.trim(), ...sents(out.opening).slice(1)].join(
        " ",
      );
    if (typeof f.motive === "string" && f.motive.trim())
      out.job = sents(out.job)[0] + " " + f.motive.trim();
    // the rewrite must not remove a name's introduction or add a bare name: if it does, keep the draft
    if (unintroduced(shownText(out), names).length) {
      out.opening = draft.opening;
      out.job = draft.job;
    }
  } catch (e) {
    console.warn("flavor call failed, keeping the draft:", e);
  }
  state.goal = out.goal;
  state.stake = out.stake;
  state.file = out.file;
  state.leads = out.leads;
  state.lineup = lineup;
  state.cast = names; // the hook checks these against what the reader has read
  out.lineup = lineup;
  const hook = await writeHook(
    out.situation,
    `${out.opening} Where she stands now: ${out.layout || out.location}`,
  );
  out.situation = hook.event;
  out.choices = hook.choices;
  try {
    localStorage.setItem(key, JSON.stringify(out));
    localStorage.setItem(
      "recent-countries",
      JSON.stringify([...recentCountries(), country].slice(-8)),
    );
    localStorage.setItem(
      "recent-goals",
      JSON.stringify(
        [
          ...recentJobs(),
          out.job.slice(0, 160) + " (at " + out.location + ")",
        ].slice(-6),
      ),
    );
  } catch (e) {
    /* ignore */
  }
  return out;
}

// ---------- turns and startup ----------
// the turn loop and startup. everything else lives in the other files (see index.html for the load order).

// ---------- day words ----------
async function refreshDayWords() {
  const id = ++wordsLoad;
  dayWords = null;
  flavorWords = null;
  startBtn.disabled = true;
  scenarioEl.textContent = "Loading words from JMdict...";
  try {
    const words = await pickDayWords(selectedDay);
    if (id !== wordsLoad) return; // the date changed while loading
    dayWords = words;
    flavorWords = pickFlavorWords(selectedDay, FRESH);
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
// the model writes the candidates, code picks one at random (battles capped)
function chooseNext(options) {
  // a confrontation scene happens only going into turn 7 (index 6); every other scene is not a battle
  const wantBattle = state.turn === 6;
  let pool = options.filter((o) => o.battle === wantBattle);
  if (!pool.length) pool = options;
  return pool[randomInt(pool.length)];
}

async function submit() {
  if (!started || busy || state.over) return;

  const spell = state.spell;
  const imbue = !spell && state.imbue && state.mana >= IMBUE_COST;
  let word = state.selectedChoice;
  let meaning = "";
  let kanji = "";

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
  } else if (state.used.has(word)) {
    statusEl.textContent = "You already used that one today.";
    return;
  }
  busy = true;
  statusEl.textContent = "Writing the story...";
  try {
    const last = state.turn >= LAST;
    const dice = 1 + randomInt(20);
    const anim = rollAnimation(dice);
    const rating = await rateWord(word, meaning, dice, spell, imbue);
    let out,
      err,
      shortDraft = null,
      extra = "";
    for (let i = 0; i < 3 && !out; i++) {
      try {
        const draft = validate(
          await callLLM(
            buildPrompt(word, meaning, dice, spell, rating) + extra,
            { temperature: spell ? 1.0 : 0.9 },
          ),
          last,
          rating,
        );
        // ask once for a better version if the narration is too short or revealed nothing; the second try is accepted as it is
        const problems = [];
        const min = spell ? 130 : last || draft.scene === "talk" ? 120 : 85;
        if (wordCount(draft.narration) < min)
          problems.push(
            `Your previous narration was too short (${wordCount(draft.narration)} words). Write it again with at least ${min} words, fuller but still plain: what she did, what it led to step by step, and what she learned or lost.`,
          );
        if (
          draft.result !== "fail" &&
          !spell &&
          newFacts(state.known, draft.known) < 3
        )
          problems.push(
            `Your previous narration gave the reader nothing new about the case ("known" got no new fact). A success or a partial has to uncover at least one new fact (who is involved, what really happened, where something is) or give her real access to it, and "known" must list it.`,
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
          draft.narration + "\n" + draft.epilogue,
          castList.filter((n) => n !== NAME && !seenPeople.has(n)),
        );
        if (strangers.length)
          problems.push(
            `You used the name ${strangers.join(", ")}, but the reader has never seen it. The first time a name appears it has to come with the person's role in the same sentence ("the manager, Farhad" or "Farhad, the manager"), or the person says it in a quoted line ("I'm Farhad"). Until that moment call the person by role only.`,
          );
        const due = unnamedCast();
        if (due.length && !due.some((n) => hasName(draft.narration, n)))
          problems.push(
            `You named nobody new. Name at least one of these with their role: ${due.join(", ")}.`,
          );
        if (last && wordCount(draft.epilogue) < 70)
          problems.push(
            `Your epilogue was too short (${wordCount(draft.epilogue)} words). Write it again with at least 70 words: what happened to the people after, what she took home, and how she spent the rest of her evening until she went to sleep.`,
          );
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
      await shortenIfLong(out.narration, last, spell ? "talk" : out.scene),
    );
    await anim;
    const cost = spell ? spellCost(out.result) : imbue ? IMBUE_COST : 0;
    showDice(
      [
        `Roll: <b>${dice}</b> (${band(dice)} range)`,
        imbue ? `Imbue: <b>+${IMBUE_BONUS}</b> (-${cost} mana)` : "",
        spell ? `Spell bonus: <b>+${SPELL_BONUS}</b>` : "",
        imbue || spell
          ? `Adjusted roll: <b>${out.score}</b> (${out.result} range)`
          : "",
        `Outcome: <b>${out.result}</b>`,
        spell ? `Spell cost: <b>${cost}</b> mana` : "",
      ].filter(Boolean),
    );

    state.mana = clamp(state.mana - cost, 0, MAX_MANA);
    state.progress +=
      out.result === "success" ? 2 : out.result === "partial" ? 1 : 0;
    $("sprite").src = EXPRESSIONS[out.expression];
    const tag = spell
      ? `spell, -${cost} mana, `
      : imbue
        ? `imbued, -${cost} mana, `
        : "";
    addStory(
      `> ${spell ? `Spellcast [Kanji: ${kanji}]` : word} (${tag}${out.result})`,
      "player",
    );
    addStory(out.narration);
    if (out.known) state.known = out.known;
    state.log.push(
      `Turn ${state.turn + 1} (${blockLabel(state.turn)}): scene shown: ${state.situation} ${spell ? `She cast the Kanji ${kanji} (meaning: ${meaning.split("\n")[0].split("; ").slice(0, 3).join("; ")}) as her whole action` : `Her action: ${word} (ordinary action)`} (${out.result}). What happened: ${out.narration}`,
    );

    state.turn++;
    if (last) {
      state.over = true;
      addStory(out.epilogue);
      addStory("The day is over.", "next");
    } else {
      const next = chooseNext(out.options);
      statusEl.textContent = "Writing the next hook...";
      const hook = await writeHook(
        next.situation,
        `${out.narration} Where she stands now: ${next.layout}`,
      );
      state.sceneLocation = next.location;
      state.layout = next.layout;
      state.situation = hook.event;
      state.battle = next.battle;
      addStory(hook.event, "next");
      showChoices(hook.choices);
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
    state.job = o.job;
    state.goal = o.goal || "";
    state.file = o.file || "";
    state.leads = o.leads || [];
    state.lineup = o.lineup || null;
    state.stake = o.stake || "";
    state.situation = o.situation;
    state.sceneLocation = o.location || START_LOCATION;
    state.layout = o.layout || o.location || START_LOCATION;
    state.cast = castNames(o); // also covers a cached opening, where getOpening returned early
    setCast(state.cast);
    state.log.push("Opening: " + o.opening + " " + o.situation);
    addStory(selectedDay, "next", true);
    addStory("Today: " + o.job, "next", true);
    if (o.goal) addStory("Goal: " + o.goal, "next", true);
    addStory(o.opening);
    addStory(o.situation, "next");
    showChoices(o.choices);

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
