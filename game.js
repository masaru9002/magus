const today = new Date().toLocaleDateString("sv"); // YYYY-MM-DD
const FRESH = new URLSearchParams(location.search).has("fresh"); // ?fresh skips today's cached opening (testing)
const NAME = "Eri"; // placeholder name, change it here
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const v = new Uint32Array(1);
  do crypto.getRandomValues(v);
  while (v[0] >= limit);
  return v[0] % max;
}

// ---------- seeded day scenario ----------
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SCENARIOS = [
  "someone she barely knows asks her for a favor, and it turns out bigger than it sounded",
  "she gets pulled into a contest, like a race, a cook-off or a tournament",
  "she wakes up to something odd in the place she slept, and she wants to know what it is",
  "she has to get somewhere, and the only way there is a ridiculous detour",
  "she ends up in the middle of a festival or public event",
  "she needs something and has to bargain, swap or talk her way into getting it",
  "she is looking for something lost, hers or someone else's",
  "people keep mistaking her for someone else",
  "she wants one specific thing today, like a certain meal, a drink or a good seat",
  "something is broken and she sets out to fix it",
  "an old acquaintance shows up who remembers her from long ago",
  "someone tries to recruit her or rope her into something",
  "the weather or another force of nature, like a flood, a tide or an eruption, shapes the whole day",
  "someone makes a bet or a dare that she gets involved in",
  "a crowd problem breaks out around her, like a long queue, a strike or a protest",
  "she ends up on stage, or helping put on a performance",
  "she has to carry something from one place to another",
  "another person with real skill or magic is after the same thing she is",
  "she only wants a day off, but the place she is in keeps interrupting her",
  "she runs into a local custom or craft she has never seen, and tries to understand it",
  "everyone is talking about a rumor, and she wants to check if it is true",
  "she finds an object that does not belong where it is, and wants to find its owner",
  "a wrong turn leaves her somewhere she never meant to go",
  "she has to deliver a message to someone, or someone is trying to track her down to give her one",
  "there is a shortage of something everyone needs, and she needs it too",
  "someone follows her around or insists on staying close",
  "she sets out to build something from scratch",
  "she stumbles on a secret that someone is hiding",
  "she needs a ride, and getting one turns into its own adventure",
  "it is an important date for someone, and she gets drawn into it",
];
// each month gets its own seeded shuffle, so every day of a month has a different scenario (day 31 repeats the first)
const scenario = (() => {
  const rng = mulberry32(hashStr("scenarios-" + today.slice(0, 7)));
  const order = SCENARIOS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const day = parseInt(today.slice(8, 10), 10);
  return SCENARIOS[order[(day - 1) % SCENARIOS.length]];
})();

// ---------- country: picked by code so the model cannot fall back on the same famous places ----------
const COUNTRIES = [
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Cape Verde",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czechia",
  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Ivory Coast",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kosovo",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Republic of the Congo",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "South Africa",
  "South Korea",
  "Spain",
  "Sri Lanka",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Venezuela",
  "Vietnam",
  "Zambia",
  "Zimbabwe",
];
const recentCountries = () => {
  try {
    return JSON.parse(localStorage.getItem("recent-countries") || "[]");
  } catch (e) {
    return [];
  }
};
function pickCountry() {
  const pool = COUNTRIES.filter((c) => !recentCountries().includes(c));
  return pool[randomInt(pool.length)];
}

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
const CHARACTER = `${NAME} is a thousand-year-old sorceress who has lived through every age. She owns no home and goes wherever she likes, getting from place to place however is easiest (including magic), spending each night wherever she happens to end up. She is a lazy, brilliant bum who would much rather sleep or watch videos on her phone than work. She belongs to no guild or organization, takes no jobs and no payment, and the few people who know what she is leave her alone. She keeps up with the modern world and uses phones, the internet, cars, trains and appliances comfortably, and magic is only one of her tools. She is lazy about everything except her own curiosity about the world and about magic, which she will happily chase for a whole day. She talks little and never explains herself, and what she says is short and plain: she asks for something, answers, bargains, or makes a dry remark. She is blunt and unembarrassed, never too shy to try something other people would find too much.`;

const state = {
  turn: 0,
  mana: 10,
  used: new Set(),
  log: [],
  job: "",
  stake: "", // hidden, never displayed
  progress: 0, // success +2, partial +1
  sceneLocation: START_LOCATION,
  situation: "",
  battle: false,
  battles: 0,
  over: false,
};
let busy = false;

// ---------- dom ----------
const $ = (id) => document.getElementById(id);
const storyEl = $("story"),
  inputEl = $("wordInput"),
  statusEl = $("status");
$("scenario").textContent = scenario;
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
  const p = document.createElement("p");
  if (cls) p.className = cls;
  p.textContent = text;
  storyEl.appendChild(p);
  storyEl.scrollTop = storyEl.scrollHeight;
}
function render() {
  const t = Math.min(state.turn, LAST);
  $("clock").textContent = state.over
    ? "Night"
    : `${timeLabel(t)} ${String(HOURS[t]).padStart(2, "0")}:00 (${state.turn + 1}/${TURNS})`;
  $("hp").textContent = state.mana;
  document.body.style.backgroundImage = `url(${BLOCKS[blockOf(t)].bg})`;
}

// ---------- prompts ----------
const RULES = `STORY RULES
- One continuous story. Everything that happens must follow from events already established. Keep place, people, objects, injuries and conditions the same until an event changes them. Never bring in an object, person or fact as a convenient shortcut, and never mention something the reader has not been told about. Moving to a new place has to be shown.
- Time: each scene starts about two hours after the previous one, within a day that runs from early morning to late evening. Show what changed in the meantime through concrete details (distance covered, light, who is around, progress made) and do not open scene after scene with the same time-skip phrase. Light and activity must match the clock time.
- Setting: the present-day real world with current technology, anywhere on Earth. Magic exists but is rare and hidden, and ordinary people react the way sensible people would. Nothing meta (no interfaces, code, simulations or talk of a game). ${NAME} has only her ordinary clothes and her phone, and uses nothing else unless the scene has already shown it.
- Today's pursuit is her own idea, and nobody hired or pays her. Every scene advances it, complicates it or reveals something about it, and each problem grows out of what just happened. The ending can only use things the story has already shown.
- The player's Japanese word is what ${NAME} does, says, uses or thinks of at that moment: a spell, or just as often an ordinary action, a tool or a trick. Read it by its fullest, most vivid meaning and let it visibly act on a real part of the scene. Be generous: if the word has any plausible way to help, it works, and a clever one works well. A partial result works with a side effect or a cost that fits the scene. A failure makes things harder in an interesting or funny way without breaking established facts. The word never grants unrelated powers or items. Magic costs mana, ordinary actions cost none.
- Vary the problem from scene to scene (practical, social, bureaucratic, travel, technology, nature, a crowd or event, a mystery, a favor, a mishap, a contest). Most problems are not a person standing in her way. People in a scene have business of their own and talk about it: they ask her for help, tell her things, make offers, complain or argue with each other. A fight or a threat should be an occasional event, not the default.
- The situation text describes what is happening right now in plain physical terms, so it is clear what she is up against and a single word could answer it. Never tell her what to do, never ask a question, never end on a prompt.
- The narration says what the word did, what changed, and how people reacted. Open each one differently. In most scenes someone speaks in quotation marks, saying something natural for their own reasons; her own lines are short, plain and different every time, and never a threat or a taunt by habit. She does not cause collateral damage unless the word itself would.
- Style: plain, matter-of-fact telling, like a friend recounting a strange day. Natural flowing prose with sentences linked by ordinary connecting words, and varied sentence length. Concrete words, no similes or metaphors, no piling on sensory detail, and do not reuse the same descriptive word (like "heavy") scene after scene. The humor comes from the situation and what people say.
- Danger can be real (accidents, hostile people, disasters) but stays non-graphic, and she herself is never killed. Charm and romance can be bold, but nothing explicit or sexual.
- Do not repeat an incident type, premise or gimmick used earlier today or in recent days.`;

const pace = (k) =>
  k <= 1
    ? "Setup: the job gets going and the first complications appear."
    : k <= 5
      ? "Rising action: complications grow and the weirdness escalates out of earlier events."
      : k < LAST
        ? "Climax: threads from earlier converge and the stakes peak."
        : "Finale: the day's threads converge in one final situation. The player's idea creates a decisive opening, but the outcome must follow from the pursuit and everything already established. Start no new threads.";

const recentJobs = () => {
  try {
    return JSON.parse(localStorage.getItem("recent-goals") || "[]");
  } catch (e) {
    return [];
  }
};
const NEXT_SCENE_CONTINUITY = `All four candidates continue this exact scene and keep the established people, place, objects and consequences, and each stays relevant to today's pursuit. But they must be four different kinds of development, not four versions of one: for example a problem with the place or a machine, a person who wants something from her, news or a discovery or a change of plan, a step forward that comes with a catch. None may require facts that only another candidate establishes.`;

function buildPrompt(word, dice) {
  const t = state.turn;
  const last = t >= LAST;
  const total = state.progress;
  return `You narrate a daily slice-of-life adventure diary game set in the modern world. ${CHARACTER} The player is not in the story; she never follows commands or advice.
${RULES}
Time of day: ${clockLabel(t)} (turn ${t + 1}/${TURNS}; each turn starts about two hours after the previous one). Current location: ${state.sceneLocation}
Today's pursuit (her own idea): ${state.job}
Pursuit progress: ${total} points (success adds 2, partial adds 1, fail adds 0; about 10 by the end means she gets what she came for).
Mana ${state.mana}/10 (stays 1-10). "mana_change" is 0 for a tiny spell or an ordinary action, -1 to -3 for a big spell, and positive only if she rests or restores it in the story.
Established events (canon):
${state.log.join("\n")}
Recent days' pursuits and places (do not resemble these): ${recentJobs().join(" / ") || "(none)"}
Current situation${state.battle ? " (a battle)" : ""}: ${state.situation}
Player's word: ${word}
Dice roll (d20): ${dice}, in the ${band(dice)} range. The result follows the roll; judge how well the word fits the situation and move it at most one step (up for a very good fit, down for a poor one).
${
  last
    ? `This is the final turn. After this turn's result is added, the ending must match the pursuit and established events: at 10 or more progress points she gets what she came for, at 5 to 9 she gets only part of it, and under 5 she comes back empty-handed. Treat the points as a guide to the outcome, not as an event or shortcut; show how the current situation and prior actions lead to that outcome. Resolve the day's main threads through this final scene, without inventing a sudden solution or ignoring unresolved consequences. Also write "epilogue": 2-3 short sentences stating how the pursuit ended by that rule and what she took home, mentioning only things the story has already shown, ending with ${NAME} heading back to bed. Write no next scene.`
    : `Narration is 3 to 4 sentences. Show the word's concrete effect, the result, and how people react, and if another person is present they say something in quotation marks. A success can be clean; give it a cost only when that follows naturally from what she did. Also write exactly 4 candidate next scenes for ${clockLabel(t + 1)}, about two hours from now, so each shows what changed in the meantime. ${pace(t + 1)} ${NEXT_SCENE_CONTINUITY} Make their immediate complications distinct without breaking continuity. Each has: "location" (short label; keep the current location unless the transition is shown in the situation), "situation" (exactly 3 plain sentences set about two hours after the narration and continuing from it, the last sentence putting one specific thing that is happening in front of her right now, which she can respond to (it need not be a person speaking to her); no question, no forecast), "battle" (true for a fight, chase or contest where ${NAME} must act under pressure; exactly one candidate is true, the rest false).`
}
Reply with JSON only in ENGLISH:
{"result":"fail|partial|success","narration":"...","mana_change":0,"expression":"normal","options":[{"location":"...","situation":"...","battle":false}],"epilogue":""}`;
}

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
      result: "partial",
      narration: "[fake] She tries it and something changes.",
      mana_change: -1,
      expression: "normal",
      options: [0, 1, 2, 3].map(opt),
      epilogue: "[fake] She goes back to bed.",
      job: "[fake] job",
      stake: "[fake] stake",
      opening: "[fake] opening",
      situation: "[fake] situation",
      location: "fake place",
    };
  }
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: "application/json", temperature: 1 },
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
      opening: str(x && x.opening, 900),
      location: str(x && x.location, 120),
      situation: str(x && x.situation, 700),
      battle: !!x && x.battle === true,
    }))
    .filter(
      (x) => x.situation && x.location && (!opening || (x.opening && x.job)),
    );
}
function validate(o, last) {
  if (!str(o.narration, 1)) throw new Error("no narration");
  const options = last ? [] : cleanOptions(o.options, false);
  if (!last && !options.length) throw new Error("no next scenes");
  if (last && !str(o.epilogue, 1)) throw new Error("no epilogue");
  return {
    result: ["fail", "partial", "success"].includes(o.result)
      ? o.result
      : "partial",
    narration: str(o.narration, 900),
    mana: clamp(parseInt(o.mana_change) || 0, -3, 3),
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

// ---------- turn ----------
async function submit() {
  if (busy || state.over) return;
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
    const dice = 1 + randomInt(20);
    const anim = rollAnimation(dice);
    let out, err;
    for (let i = 0; i < 2 && !out; i++) {
      try {
        out = validate(await callLLM(buildPrompt(word, dice)), last);
      } catch (e) {
        err = e;
      }
    }
    if (!out) throw err;
    await anim;
    showDice([
      `Roll: <b>${dice}</b> (${band(dice)} range)`,
      `Outcome: <b>${out.result}</b>${out.result !== band(dice) ? " (adjusted by the word's fit)" : ""}`,
    ]);

    state.used.add(word);
    state.mana = clamp(state.mana + out.mana, 1, 10);
    state.progress +=
      out.result === "success" ? 2 : out.result === "partial" ? 1 : 0;
    $("sprite").src = EXPRESSIONS[out.expression];
    addStory(`> ${word} (${out.result})`, "player");
    addStory(out.narration);
    state.log.push(
      `Turn ${state.turn + 1}: ${word} (${out.result}) - ${out.narration}`,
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
    statusEl.textContent = "";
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
  const key = "opening-v26-" + today;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  const country = pickCountry();
  const prompt = `You write the opening of a daily slice-of-life adventure diary game set in the modern world. ${CHARACTER}
${RULES}
It is ${clockLabel(0)}. ${NAME} wakes up in whatever place she ended up spending the night, with a pursuit she has chosen for herself today. Nobody hired her and nobody will pay her.
Recent days' pursuits and places (do not resemble these): ${recentJobs().join(" / ") || "(none)"}
${pace(0)}
Write one day. Today's scenario is: ${scenario}. The day's pursuit must clearly be an instance of this scenario; invent every detail yourself. The pursuit must not be a heist, a theft or sneaking into a restricted place. The day takes place in ${country}. Choose the specific place yourself, and avoid the capital and the best known tourist spots: pick a smaller town, a rural area or a particular neighborhood. It has: "job" (1 to 2 short sentences in third person about ${NAME}, never first person, what she has decided to do or get today, plus a believable reason that fits the action. The goal and the reason must never contradict each other, and a normal person must be able to understand the reason (she needs it, wants it, owes it, or is simply curious). Anything odd belongs in the circumstances, never in the reason. It must be understandable on its own: explain in plain words any event or situation it mentions, and never refer to something the reader was not told about, like a bare "the impending storm". No sensory detail), "opening" (3-4 plain sentences: she drags herself out of bed and gets started, and the first complication is already underway), "situation" (exactly 3 sentences that sharpen it into a hook, the last sentence putting one specific thing that is happening in front of her right now, which she can respond to (it need not be a person speaking to her); no question, no forecast), "location" (short label).
Reply with JSON only in ENGLISH: {"job":"...","opening":"...","situation":"...","location":"..."}`;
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

(async function start() {
  busy = true;
  addStory(today, "next");
  statusEl.textContent = "Writing today's story...";
  try {
    const o = await getOpening();
    state.job = o.job;
    state.stake = o.stake || "";
    state.situation = o.situation;
    state.sceneLocation = o.location || START_LOCATION;
    state.log.push("Opening: " + o.opening + " " + o.situation);
    addStory("Today: " + o.job, "next");
    addStory(o.opening);
    addStory(o.situation, "next");
    statusEl.textContent = "";
  } catch (e) {
    statusEl.textContent =
      "Opening failed: " + e.message + " (reload to retry)";
    state.over = true;
  }
  busy = false;
  render();
})();
