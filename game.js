const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
const FRESH = new URLSearchParams(location.search).has("fresh"); // ?fresh skips today's cached opening (testing)
let selectedDay = today;
let dayWords = null; // {verb, noun, adjective}, each {form, reading, meanings}: the same for everyone on this date (loaded from JMdict)
let wordsLoad = 0; // guards against out-of-order loads when the date changes quickly

// ---------- data ----------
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
const MIN_SPELL_MANA = 2; // below this she cannot cast (a spell costs 2-5)

const state = {
  turn: 0,
  mana: 10,
  spell: false, // spellcast toggle
  used: new Set(),
  log: [],
  job: "",
  goal: "",
  file: "", // hidden case file, never displayed
  leads: [], // one planned thing to show the reader per turn, written with the case file
  known: "", // what she has learned so far, rewritten by the model every turn
  stake: "", // hidden, never displayed
  progress: 0, // success +2, partial +1
  sceneLocation: START_LOCATION, // short place name
  layout: "", // where she stands and where everything relevant is (canon for the narrator)
  situation: "",
  battle: false,
  over: false,
};
let busy = false;
let started = false;

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const storyEl = $("story"),
  inputEl = $("wordInput"),
  statusEl = $("status"),
  scenarioEl = $("scenario"),
  dateEl = $("debugDate"),
  startBtn = $("startBtn");
dateEl.value = selectedDay;
inputEl.disabled = true;
$("submitBtn").disabled = true;
function showDayWords() {
  if (!dayWords) return;
  scenarioEl.style.whiteSpace = "pre-line";
  const lines = [
    selectedDay,
    "Daily words:",
    ...[dayWords.verb, dayWords.noun, dayWords.adjective].map(
      (word) => `- ${word.form}: ${word.meanings}`,
    ),
  ];
  if (flavorWords) {
    lines.push(
      "Scene seed words:",
      "Opening:",
      `- ${flavorWords.start.form}: ${flavorWords.start.meanings.split(" / ").slice(0, 3).join(" / ")}`,
      "Motive:",
      `- ${flavorWords.motive.form}: ${flavorWords.motive.meanings.split(" / ").slice(0, 3).join(" / ")}`,
    );
  }
  scenarioEl.textContent = lines.join("\n");
}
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
statusEl.textContent = "Choose a date, then press Start.";
// dice panel (reuses the old backpack panel on the right), drawn by code only
const diceEl = $("inventory");
if (diceEl) {
  const h = diceEl.previousElementSibling;
  if (h && h.tagName === "H3") h.textContent = "Dice";
  diceEl.style.listStyle = "none";
  diceEl.style.paddingLeft = "0";
}
const band = (d) => (d <= 6 ? "fail" : d <= 13 ? "partial" : "success"); // d20 ranges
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

// sentence splitting: the browser's own segmenter, with quoted speech kept whole and a fallback for abbreviations
const SENTENCE_SEG =
  typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("en", { granularity: "sentence" })
    : null;
const ABBREVIATION_END = /\b(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr|vs|etc|No)\.$/i;
function splitSentences(text) {
  // swap quoted speech for placeholders so a quote is never split in the middle
  const quotes = [];
  const masked = text.replace(/["“][^"”]*["”]/g, (q) => {
    quotes.push(q);
    return `\uE000${quotes.length - 1}\uE001`;
  });
  const parts = SENTENCE_SEG
    ? [...SENTENCE_SEG.segment(masked)].map((s) => s.segment.trim())
    : (masked.match(/[^.!?]+(?:[.!?]+|$)/g) || [masked]).map((s) => s.trim());
  // glue back a split that happened right after an abbreviation
  const merged = [];
  for (const part of parts.filter(Boolean)) {
    if (merged.length && ABBREVIATION_END.test(merged[merged.length - 1])) {
      merged[merged.length - 1] += " " + part;
    } else {
      merged.push(part);
    }
  }
  return merged.map((s) =>
    s.replace(/\uE000(\d+)\uE001/g, (_, i) => quotes[Number(i)]),
  );
}
function addStory(text, cls) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.style.whiteSpace = "pre-line"; // one line per sentence inside the paragraph
    p.textContent = splitSentences(paragraph).join("\n");
    storyEl.appendChild(p);
  }
  storyEl.scrollTop = storyEl.scrollHeight;
}
// the three suggested ways to tackle the event. they are only suggestions: the player still types any word
function showChoices(choices) {
  for (const c of Array.isArray(choices) ? choices : [])
    addStory("\u2022 " + c, "next");
}

// spellcast toggle button (created here, so index.html needs no change)
const basePlaceholder = inputEl.placeholder;
const spellBtn = document.createElement("button");
spellBtn.type = "button";
spellBtn.id = "spellBtn";
spellBtn.style.cssText = "font-size:18px;padding:8px 16px;cursor:pointer";
($("inputRow") || inputEl.parentNode).insertBefore(spellBtn, $("submitBtn"));
function refreshSpellBtn() {
  const locked = state.mana < MIN_SPELL_MANA;
  if (locked) state.spell = false;
  const on = state.spell;
  spellBtn.textContent = locked
    ? "Spellcast: no mana"
    : `Spellcast: ${on ? "ON" : "OFF"}`;
  spellBtn.disabled = locked || !started;
  spellBtn.setAttribute("aria-pressed", String(on));
  spellBtn.style.background = on ? "#7a4dff" : "";
  spellBtn.style.color = on ? "#fff" : "";
  inputEl.placeholder = on ? "Type a spell..." : basePlaceholder;
}
spellBtn.addEventListener("click", () => {
  if (busy || state.over) return;
  state.spell = !state.spell;
  refreshSpellBtn();
});

function render() {
  const t = Math.min(state.turn, LAST);
  $("clock").textContent = state.over
    ? "Night"
    : `${timeLabel(t)} ${String(HOURS[t]).padStart(2, "0")}:00 (${state.turn + 1}/${TURNS})`;
  $("hp").textContent = state.mana;
  document.body.style.backgroundImage = `url(${BLOCKS[blockOf(t)].bg})`;
  refreshSpellBtn();
}

const recentJobs = () => {
  try {
    return JSON.parse(localStorage.getItem("recent-goals") || "[]");
  } catch (e) {
    return [];
  }
};

// ---------- llm ----------
const OPENING_TEMPERATURE = 1.2; // the opening call has its own temperature; turns stay at 0.6
function parseLoose(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    /* fall through */
  }
  const fixed = text.replace(/\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g, "");
  try {
    return JSON.parse(fixed);
  } catch (e) {
    return null;
  }
}

async function callLLM(prompt, opts = {}) {
  if (CONFIG.USE_FAKE_LLM) {
    const opt = (n) => ({
      job: "[fake] job " + n,
      stake: "[fake] stake " + n,
      opening: "[fake] opening " + n,
      location: "fake place " + n,
      layout: "[fake] She stands outside. The door is a few steps ahead.",
      situation: "[fake] situation " + n,
      battle: n === 3,
    });
    return {
      word_bonus: 5,
      spell_adjustment: 0,
      narration: "[fake] She tries it and something changes.",
      spell_impact: 2,
      expression: "normal",
      options: [0, 1, 2, 3].map(opt),
      epilogue: "[fake] She goes back to bed.",
      job: "[fake] job",
      goal: "[fake] goal",
      stake: "[fake] stake",
      file: "[fake] case file",
      opening: "[fake] opening",
      situation: "[fake] situation",
      location: "fake place",
      layout: "[fake] She stands outside. The door is a few steps ahead.",
    };
  }
  if (!CONFIG.GEMINI_API_KEY) {
    throw new Error(
      "Set CONFIG.GEMINI_API_KEY in config.js before using Gemini.",
    );
  }
  let lastErr;
  const models = CONFIG.MODELS || [CONFIG.MODEL];
  const retries = CONFIG.RETRIES_PER_MODEL ?? 2;
  for (const model of models) {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: opts.temperature ?? 0.9,
        responseMimeType: "application/json",
      },
    });
    for (let attempt = 0; attempt <= retries; attempt++) {
      statusEl.textContent = `Asking ${model}${attempt ? ` (retry ${attempt})` : ""}...`;
      const url =
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent` +
        `?key=${encodeURIComponent(CONFIG.GEMINI_API_KEY)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (res.ok) {
        const data = await res.json();
        const content =
          data &&
          data.candidates &&
          data.candidates[0] &&
          data.candidates[0].content &&
          data.candidates[0].content.parts &&
          data.candidates[0].content.parts
            .map((part) => part.text || "")
            .join("");
        const parsed = typeof content === "string" ? parseLoose(content) : null;
        if (parsed) return parsed;
        lastErr = new Error(`Gemini returned unparseable JSON (${model})`);
        continue;
      }
      lastErr = new Error(
        `Gemini ${res.status} (${model}): ${await res.text()}`,
      );
      if (res.status !== 503 && res.status !== 429) break;
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  throw lastErr;
}

let jmdictLoad;
function loadJmdict() {
  if (!jmdictLoad) {
    jmdictLoad = fetch("assets/jmdict.json")
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load JMdict (${res.status})`);
        return res.json();
      })
      .then((data) => {
        if (!data || !Array.isArray(data.words))
          throw new Error("JMdict has an invalid format");
        const index = new Map();
        for (const entry of data.words) {
          const kanji = Array.isArray(entry.kanji)
            ? entry.kanji.map((item) => item.text).filter(Boolean)
            : [];
          const kana = Array.isArray(entry.kana)
            ? entry.kana.map((item) => item.text).filter(Boolean)
            : [];
          const forms = [...new Set([...kanji, ...kana])];
          const glosses = [
            ...new Set(
              (Array.isArray(entry.sense) ? entry.sense : []).flatMap((sense) =>
                (Array.isArray(sense.gloss) ? sense.gloss : [])
                  .filter(
                    (gloss) =>
                      gloss.lang === "eng" && typeof gloss.text === "string",
                  )
                  .map((gloss) => gloss.text.trim())
                  .filter(Boolean),
              ),
            ),
          ];
          if (!forms.length || !glosses.length) continue;
          const meaning = glosses.slice(0, 12).join("; "); // English only, no Japanese spelling or reading
          for (const form of forms) {
            const key = form.normalize("NFC");
            const matches = index.get(key) || [];
            if (!matches.includes(meaning)) matches.push(meaning);
            index.set(key, matches);
          }
        }
        return { words: data.words, index };
      })
      .catch((error) => {
        jmdictLoad = null;
        throw error;
      });
  }
  return jmdictLoad;
}
async function lookupJapaneseMeaning(word) {
  const { index } = await loadJmdict();
  const matches = index.get(word.normalize("NFC"));
  if (!matches || !matches.length) {
    throw new Error(`"${word}" was not found in JMdict.`);
  }
  const shown = matches.slice(0, 16);
  if (matches.length > shown.length)
    shown.push(
      `${matches.length - shown.length} more matching entries omitted`,
    );
  return shown.join("\n");
}

// ---------- daily words from JMdict ----------
// seeded random, so everyone gets the same three words on the same date
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}
function mulberry32(a) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const engGlosses = (sense) =>
  (Array.isArray(sense.gloss) ? sense.gloss : [])
    .filter((g) => g.lang === "eng" && typeof g.text === "string")
    .map((g) => g.text.trim())
    .filter(Boolean);
const isCommonEntry = (e) =>
  (e.kanji || []).some((k) => k.common) || (e.kana || []).some((k) => k.common);
function buildPools(words, commonOnly) {
  const pools = { verb: [], noun: [], adjective: [], any: [] };
  for (const e of words) {
    if (commonOnly && !isCommonEntry(e)) continue;
    if (!(e.sense || []).some((s) => engGlosses(s).length)) continue;
    const tags = new Set((e.sense || []).flatMap((s) => s.partOfSpeech || []));
    pools.any.push(e);
    if ([...tags].some((t) => /^(v1|v5|vk|vz)/.test(t))) pools.verb.push(e);
    if (tags.has("n")) pools.noun.push(e);
    if (tags.has("adj-i") || tags.has("adj-na")) pools.adjective.push(e);
  }
  return pools;
}
let jmdictPools;
// one word with all its meanings: {form, reading, meanings: "1) to run, to dash / 2) to flee"}
let flavorWords = null; // two extra random words: one seeds how her day starts, one seeds her motive
function pickFlavorWords(day, random) {
  const pick = (pool, tag) => {
    const rng = random ? Math.random : mulberry32(xmur3(day + tag)());
    return describeEntry(pool[Math.floor(rng() * pool.length)]);
  };
  const p = jmdictPools;
  const loose = [...p.noun, ...p.verb, ...p.adjective];
  return {
    start: pick(p.noun.length ? p.noun : p.any, "|start"),
    motive: pick(loose.length ? loose : p.any, "|motive"),
  };
}
function describeEntry(e) {
  const kanji = (e.kanji || []).map((k) => k.text).filter(Boolean);
  const kana = (e.kana || []).map((k) => k.text).filter(Boolean);
  const senses = (e.sense || [])
    .map((s) => engGlosses(s).slice(0, 4).join(", "))
    .filter(Boolean)
    .slice(0, 8);
  return {
    form: kanji[0] || kana[0],
    reading: kanji.length ? kana[0] || "" : "",
    meanings: senses.map((s, i) => `${i + 1}) ${s}`).join(" / "),
  };
}
async function pickDayWords(day) {
  const { words } = await loadJmdict();
  if (!jmdictPools) {
    // common words only (otherwise the pick is mostly obscure terms); fall back if the file has no common flags
    let pools = buildPools(words, true);
    if (pools.any.length < 100) pools = buildPools(words, false);
    jmdictPools = pools;
  }
  const rng = mulberry32(xmur3(day)());
  const out = { day };
  const used = new Set();
  for (const role of ["verb", "adjective", "noun"]) {
    const pool = jmdictPools[role].length ? jmdictPools[role] : jmdictPools.any;
    let entry;
    for (let i = 0; i < 20 && (!entry || used.has(entry)); i++) {
      entry = pool[Math.floor(rng() * pool.length)];
    }
    used.add(entry);
    out[role] = describeEntry(entry);
  }
  return out;
}

const str = (x) => (typeof x === "string" ? x.trim() : "");
function cleanOptions(arr, opening) {
  return (Array.isArray(arr) ? arr : [])
    .map((x) => ({
      job: str(x && x.job),
      stake: str(x && x.stake),
      goal: str(x && x.goal),
      file: str(x && x.file),
      cast: Array.isArray(x && x.cast)
        ? x.cast.map(str).filter(Boolean).slice(0, 6)
        : [],
      leads: Array.isArray(x && x.leads)
        ? x.leads.map(str).filter(Boolean).slice(0, 8)
        : [],
      opening: str(x && x.opening),
      location: str(x && x.location),
      layout: str(x && x.layout) || str(x && x.location),
      situation: str(x && x.situation),
      battle: !!x && x.battle === true,
    }))
    .filter(
      (x) => x.situation && x.location && (!opening || (x.opening && x.job)),
    );
}
// first call: the model only rates the word, the game decides the outcome
async function rateWord(word, meaning, dice, spell) {
  let err;
  for (let i = 0; i < 2; i++) {
    try {
      const o = await callLLM(ratePrompt(word, meaning, dice, spell));
      if (!Number.isInteger(o.word_bonus))
        throw new Error("no valid word-fit bonus");
      const wordBonus = clamp(o.word_bonus, 0, 10);
      const spellAdjustment = 0; // the model only rates the word fit; the code decides the result
      const baseResult = band(dice + wordBonus);
      const ranks = { fail: 0, partial: 1, success: 2 };
      const result = ["fail", "partial", "success"][
        clamp(ranks[baseResult] + spellAdjustment, 0, 2)
      ];
      return {
        wordBonus,
        score: dice + wordBonus,
        baseResult,
        spellAdjustment,
        result,
        impact: spell ? clamp(parseInt(o.spell_impact) || 0, 0, 4) : 0,
      };
    } catch (e) {
      err = e;
    }
  }
  throw err;
}
// safety net: if the model still writes "After:" or "Known:" lines inside the narration, cut them out (and keep Known)
function splitLeaks(o) {
  let narration = str(o.narration);
  let known = str(o.known);
  const m = narration.search(/(^|\n)\s*(after|known)\s*:/i);
  if (m > 0) {
    const tail = narration.slice(m);
    narration = narration.slice(0, m).trim();
    const k = tail.match(/known\s*:\s*([\s\S]*)$/i);
    if (!known && k) known = k[1].trim();
  }
  return { narration, known };
}
function validate(o, last, rating) {
  const clean = splitLeaks(o);
  if (!clean.narration) throw new Error("no narration");
  const options = last ? [] : cleanOptions(o.options, false);
  if (!last && !options.length) throw new Error("no next scenes");
  if (last && !str(o.epilogue)) throw new Error("no epilogue");
  return {
    ...rating,
    narration: clean.narration,
    known: clean.known,
    expression: EXPRESSIONS[o.expression] ? o.expression : "normal",
    scene: o.scene === "talk" ? "talk" : "action",
    options,
    epilogue: str(o.epilogue),
  };
}
// a success or partial has to hand the reader something new, or the next hook has nothing to build on.
// counts how many words in the new "known" were not in the old one (compared by their first 5 letters)
const newFacts = (before, after) => {
  const pre = (t) =>
    (t.toLowerCase().match(/[a-zà-ÿ]{5,}/g) || []).map((w) => w.slice(0, 5));
  const seen = new Set(pre(before));
  return new Set(pre(after).filter((w) => !seen.has(w))).size;
};
// narration length is enforced here, because the model ignores length rules in the prompt
const wordCount = (t) => (t.match(/\S+/g) || []).length;
const sentenceCount = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean).length;
async function shortenIfLong(text, last, scene) {
  const long = last || scene === "talk";
  const maxWords = long ? 190 : 110,
    maxSentences = long ? 10 : 6;
  if (wordCount(text) <= maxWords && sentenceCount(text) <= maxSentences)
    return text;
  try {
    const res = await callLLM(shortenPrompt(text, last, scene));
    const short = str(res && res.narration);
    return short && wordCount(short) < wordCount(text) ? short : text;
  } catch (e) {
    return text; // keep the original if the call fails
  }
}
// the model writes the candidates, code picks one at random (battles capped)
function chooseNext(options) {
  // a confrontation scene happens only going into turn 7 (index 6); every other scene is not a battle
  const wantBattle = state.turn === 6;
  let pool = options.filter((o) => o.battle === wantBattle);
  if (!pool.length) pool = options;
  return pool[randomInt(pool.length)];
}
// spell cost: 2-5 by impact, more when the spell turned the roll into a better result
function spellCost(impact, result, baseResult) {
  const rank = { fail: 0, partial: 1, success: 2 };
  const up = rank[result] - rank[baseResult];
  let cost = clamp(1 + impact, 2, 5);
  if (up >= 2) cost = 5;
  else if (up === 1) cost = Math.max(cost, 3);
  return Math.min(cost, state.mana);
}

// ---------- turn ----------
async function submit() {
  if (!started || busy || state.over) return;
  const word = inputEl.value.trim();
  if (!word) return;
  if (state.used.has(word)) {
    statusEl.textContent = "You already used that word today.";
    return;
  }
  busy = true;
  statusEl.textContent = "Checking JMdict...";
  try {
    const meaning = await lookupJapaneseMeaning(word);
    const last = state.turn >= LAST;
    const spell = state.spell && state.mana >= MIN_SPELL_MANA;
    const dice = 1 + randomInt(20);
    const anim = rollAnimation(dice);
    const rating = await rateWord(word, meaning, dice, spell);
    let out,
      err,
      shortDraft = null,
      extra = "";
    for (let i = 0; i < 2 && !out; i++) {
      try {
        const draft = validate(
          await callLLM(
            buildPrompt(word, meaning, dice, spell, rating) + extra,
          ),
          last,
          rating,
        );
        // ask once for a better version if the narration is too short or revealed nothing; the second try is accepted as it is
        const problems = [];
        const min = last || draft.scene === "talk" ? 90 : 55;
        if (wordCount(draft.narration) < min)
          problems.push(
            `Your previous narration was too short (${wordCount(draft.narration)} words). Write it again with at least ${min} words, fuller but still plain: what she did, what it led to step by step, and what she learned or lost.`,
          );
        if (draft.result !== "fail" && newFacts(state.known, draft.known) < 3)
          problems.push(
            `Your previous narration gave the reader nothing new about the case ("known" got no new fact). A success or a partial has to uncover at least one new fact (who is involved, what really happened, where something is) or give her real access to it, and "known" must list it.`,
          );
        if (problems.length && i === 0) {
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
    out.narration = await shortenIfLong(out.narration, last, out.scene);
    await anim;
    const cost = spell ? spellCost(out.impact, out.result, out.baseResult) : 0;
    showDice(
      [
        `Roll: <b>${dice}</b> (${band(dice)} range)`,
        `Word fit: <b>+${out.wordBonus}</b>`,
        `Adjusted roll: <b>${out.score}</b> (${out.baseResult} range)`,
        spell && out.spellAdjustment
          ? `Spell adjustment: <b>${out.spellAdjustment > 0 ? "+" : ""}${out.spellAdjustment}</b> step(s)`
          : "",
        `Outcome: <b>${out.result}</b>`,
        spell ? `Spell cost: <b>${cost}</b> mana` : "",
      ].filter(Boolean),
    );

    state.used.add(word);
    state.mana = clamp(state.mana - cost, 0, 10);
    state.progress +=
      out.result === "success" ? 2 : out.result === "partial" ? 1 : 0;
    $("sprite").src = EXPRESSIONS[out.expression];
    const tag = spell ? `spell, -${cost} mana, ` : "";
    addStory(`> ${word} (${tag}${out.result})`, "player");
    addStory(blockLabel(state.turn), "next"); // makes the two-hour block visible
    addStory(out.narration);
    if (out.known) state.known = out.known;
    state.log.push(
      `Turn ${state.turn + 1} (${blockLabel(state.turn)}): scene shown: ${state.situation} Her word (meaning: ${meaning.split("\n")[0].split("; ").slice(0, 3).join("; ")}) (${spell ? "cast as a spell" : "ordinary action"}, ${out.result}). What happened: ${out.narration}`,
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
    inputEl.value = "";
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
// ---------- name introductions ----------
// the reader meets nobody before the opening. the first time a cast name shows up in what they read (job, goal, opening, in that order)
// it has to come with a role: "a herbalist named X", "the herbalist, X", "X, the herbalist", or "I'm X" in a quoted line
const shownText = (o) => [o.job, o.goal, o.opening].filter(Boolean).join("\n");
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function castNames(o) {
  let names = (Array.isArray(o.cast) ? o.cast : [])
    .map((x) => (typeof x === "string" ? x.trim().split(/\s+/)[0] : ""))
    .filter(Boolean);
  if (!names.length && typeof o.file === "string") {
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
  const key = "opening-v50-" + selectedDay;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  const country = pickCountry();
  const prompt = openingPrompt(
    country,
    dayWords,
    pickStart(selectedDay, FRESH),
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
    if (!bad.length) {
      out = cand;
    } else {
      fallback = cand;
      extra = `\nYour previous attempt showed the reader the name ${bad.join(", ")} with no introduction. The reader knows nobody. The first time a name appears in the job, goal or opening (read in that order), write it together with the person's role: "a herbalist named X" or "the herbalist, X". Never a bare name, never a possessive like "X's shop" before that. Write the whole thing again.`;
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
      flavorPrompt(out.job, out.opening, flavorWords.start, flavorWords.motive),
      { temperature: 0.9 },
    );
    const sents = (t) => t.split(/(?<=[.!?])\s+/);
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
    state.stake = o.stake || "";
    state.situation = o.situation;
    state.sceneLocation = o.location || START_LOCATION;
    state.layout = o.layout || o.location || START_LOCATION;
    state.log.push("Opening: " + o.opening + " " + o.situation);
    addStory(selectedDay, "next");
    addStory("Today: " + o.job, "next");
    if (o.goal) addStory("Goal: " + o.goal, "next");
    addStory(o.opening);
    addStory(o.situation, "next");
    showChoices(o.choices);
    if (o.choices && o.choices.length)
      addStory("Or type any word you like.", "next");
    started = true;
    inputEl.disabled = false;
    $("submitBtn").disabled = false;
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
render();
refreshDayWords();
