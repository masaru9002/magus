const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
const FRESH = new URLSearchParams(location.search).has("fresh"); // ?fresh skips today's cached opening (testing)
let selectedDay = today;
let dayWords = dailyWords(selectedDay); // the same three words for everyone on this date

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
const clockLabel = (t) => `${timeLabel(t)}, about ${HOURS[t]}:00`;
const START_LOCATION = "the place she spent the night";
const EXPRESSIONS = { normal: "assets/eri.png" }; // swap in your own sprite(s)
const MAX_BATTLES = 2;
const MIN_SPELL_MANA = 2; // below this she cannot cast (a spell costs 2-5)

const state = {
  turn: 0,
  mana: 10,
  spell: false, // spellcast toggle
  used: new Set(),
  log: [],
  job: "",
  goal: "",
  beats: [], // hidden plan, one line per turn
  stake: "", // hidden, never displayed
  progress: 0, // success +2, partial +1
  sceneLocation: START_LOCATION,
  situation: "",
  battle: false,
  battles: 0,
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
  scenarioEl.textContent = `${selectedDay}: ${dayWords.verb} / ${dayWords.noun} / ${dayWords.adjective}`;
}
dateEl.addEventListener("change", () => {
  if (started || busy) return;
  if (!dateEl.value) {
    startBtn.disabled = true;
    scenarioEl.textContent = "Choose a date to preview its words.";
    return;
  }
  selectedDay = dateEl.value;
  dayWords = dailyWords(selectedDay);
  startBtn.disabled = false;
  showDayWords();
});
showDayWords();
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
function addStory(text, cls) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.textContent = paragraph;
    storyEl.appendChild(p);
  }
  storyEl.scrollTop = storyEl.scrollHeight;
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

async function callLLM(prompt) {
  if (CONFIG.USE_FAKE_LLM) {
    const opt = (n) => ({
      job: "[fake] job " + n,
      stake: "[fake] stake " + n,
      opening: "[fake] opening " + n,
      location: "fake place " + n,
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
      opening: "[fake] opening",
      situation: "[fake] situation",
      location: "fake place",
    };
  }
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.9,
    },
  });
  let lastErr;
  const models = CONFIG.MODELS || [CONFIG.MODEL];
  const retries = CONFIG.RETRIES_PER_MODEL ?? 2;
  for (const model of models) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      statusEl.textContent = `Asking ${model}${attempt ? ` (retry ${attempt})` : ""}...`;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (res.ok) {
        const data = await res.json();
        const parsed = parseLoose(data.candidates[0].content.parts[0].text);
        if (parsed) return parsed;
        lastErr = new Error(`Model returned unparseable JSON (${model})`);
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

const str = (x, n) => (typeof x === "string" ? x.trim().slice(0, n) : "");
function cleanOptions(arr, opening) {
  return (Array.isArray(arr) ? arr : [])
    .map((x) => ({
      job: str(x && x.job, 300),
      stake: str(x && x.stake, 250),
      goal: str(x && x.goal, 250),
      beats: (Array.isArray(x && x.beats) ? x.beats : [])
        .map((b) => str(b, 220))
        .filter(Boolean)
        .slice(0, 8),
      opening: str(x && x.opening, 900),
      location: str(x && x.location, 120),
      situation: str(x && x.situation, 700),
      battle: !!x && x.battle === true,
    }))
    .filter(
      (x) => x.situation && x.location && (!opening || (x.opening && x.job)),
    );
}
function validate(o, last, dice, spell) {
  if (!str(o.narration, 1)) throw new Error("no narration");
  if (!Number.isInteger(o.word_bonus))
    throw new Error("no valid word-fit bonus");
  if (!Number.isInteger(o.spell_adjustment))
    throw new Error("no valid spell adjustment");
  const options = last ? [] : cleanOptions(o.options, false);
  if (!last && !options.length) throw new Error("no next scenes");
  if (last && !str(o.epilogue, 1)) throw new Error("no epilogue");
  const wordBonus = clamp(o.word_bonus, 0, 10);
  const baseResult = band(dice + wordBonus);
  const spellAdjustment = spell ? clamp(o.spell_adjustment, -1, 2) : 0;
  const ranks = { fail: 0, partial: 1, success: 2 };
  const result = ["fail", "partial", "success"][
    clamp(ranks[baseResult] + spellAdjustment, 0, 2)
  ];
  return {
    result,
    wordBonus,
    score: dice + wordBonus,
    baseResult,
    narration: str(o.narration, 900),
    spellAdjustment,
    impact: clamp(parseInt(o.spell_impact) || 0, 0, 4),
    expression: EXPRESSIONS[o.expression] ? o.expression : "normal",
    options,
    epilogue: str(o.epilogue, 900),
  };
}
// the model writes the candidates, code picks one at random (battles capped)
function chooseNext(options) {
  let pool = options.filter((o) => !(o.battle && state.battles >= MAX_BATTLES));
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
  statusEl.textContent = "...";
  try {
    const last = state.turn >= LAST;
    const spell = state.spell && state.mana >= MIN_SPELL_MANA;
    const dice = 1 + randomInt(20);
    const anim = rollAnimation(dice);
    let out, err;
    for (let i = 0; i < 2 && !out; i++) {
      try {
        out = validate(
          await callLLM(buildPrompt(word, dice, spell)),
          last,
          dice,
          spell,
        );
      } catch (e) {
        err = e;
      }
    }
    if (!out) throw err;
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
    addStory(out.narration);
    state.log.push(
      `Turn ${state.turn + 1}: ${word} (${spell ? "cast as a spell" : "ordinary action"}, ${out.result}) - ${out.narration}`,
    );

    state.turn++;
    if (last) {
      state.over = true;
      addStory(out.epilogue);
      addStory("The day is over.", "next");
    } else {
      const next = chooseNext(out.options);
      state.sceneLocation = next.location;
      state.situation = next.situation;
      state.battle = next.battle;
      if (next.battle) state.battles++;
      addStory(next.situation, "next");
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
async function getOpening() {
  const key = "opening-v38-" + selectedDay;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  const country = pickCountry();
  const prompt = openingPrompt(country, dayWords);
  let out;
  for (let i = 0; i < 2 && !out; i++)
    out = cleanOptions([await callLLM(prompt)], true)[0];
  if (!out) throw new Error("Bad opening");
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
  dayWords = dailyWords(selectedDay);
  showDayWords();
  busy = true;
  dateEl.disabled = true;
  startBtn.disabled = true;
  statusEl.textContent = `Writing the story for ${selectedDay}...`;
  try {
    const o = await getOpening();
    state.job = o.job;
    state.goal = o.goal || "";
    state.beats = o.beats || [];
    state.stake = o.stake || "";
    state.situation = o.situation;
    state.sceneLocation = o.location || START_LOCATION;
    state.log.push("Opening: " + o.opening + " " + o.situation);
    addStory(selectedDay, "next");
    addStory("Today: " + o.job, "next");
    if (o.goal) addStory("Goal: " + o.goal, "next");
    addStory(o.opening);
    addStory(o.situation, "next");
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
