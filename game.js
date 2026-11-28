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
  "a favor for a stranger that turns out bigger than it looked",
  "a contest she gets pulled into, such as a race, a cook-off or a tournament",
  "a mystery in the place she woke up, which she wants answered",
  "a journey that has to be made by an unreasonably roundabout route",
  "a festival or public event she ends up in the middle of",
  "a trade where she needs something and has to bargain, swap or talk her way into it",
  "a lost thing, hers or someone else's, that she tracks down",
  "a mix-up in which she is mistaken for someone else",
  "a craving for one specific thing, like a food, a drink or a good seat, that the day revolves around",
  "a repair of something broken, whether a machine, a system or a situation",
  "an old acquaintance who turns up and remembers her from long ago",
  "a recruitment, where someone tries to hire, enlist or rope her into something",
  "a force of nature, such as weather, a tide, a migration or an eruption, that shapes the whole day",
  "a bet or dare in which someone has staked something on an outcome",
  "a crowd problem, such as a queue, a strike, a protest or an event getting out of hand around her",
  "a performance she ends up on stage for, or helping put on",
  "a delivery she carries from one place to another for her own reasons",
  "a rival, someone else with magic or skill who is after the same thing",
  "a day off, where she only wants to rest and the place keeps interrupting her",
  "a local custom, craft or piece of technology that is new to her and that she tries to understand",
  "a rumor that everyone around her is talking about, which she wants to check",
  "a found object that does not belong where it is, and whose owner she wonders about",
  "a wrong turn that leaves her somewhere she never meant to be",
  "a message that someone is trying to get to her, or that she needs to get to someone",
  "a shortage of something everyone needs, which she needs too",
  "a guest who follows her around or insists on staying close",
  "a build, where she sets out to make something from scratch",
  "a secret that someone is hiding and that she stumbles on",
  "a ride, where she needs a lift and getting one is its own adventure",
  "an anniversary or date that matters to someone, and she gets drawn into it",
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
const CHARACTER = `${NAME} is a thousand-year-old sorceress who has lived through every age. She owns no home and goes wherever she likes, getting from place to place however is easiest (including magic), spending each night wherever she happens to end up and moving on when she pleases. She is a lazy, brilliant bum who would much rather sleep or watch videos on her phone than work. She belongs to no guild or organization, takes no jobs and no payment, and the few people who know what she is leave her alone. She keeps up with the modern world and uses phones, the internet, cars, trains and appliances comfortably, but she does things her own way, and magic is only one of her tools. She is lazy about everything except her own odd curiosity about the world and about magic, which she will happily chase for a whole day. Once she commits she is efficient: she takes the shortest clever route and wants to wrap things up fast. She talks little and never explains herself, but what she says is one plain, complete sentence that does something: asks, orders, bluffs or answers. She is blunt, bold and shameless, never shy and never too embarrassed to try something other people would find too much.`;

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
- One continuous story. Every new event must be caused by something already established. Established events and the current situation are fact: keep the same place, people, danger and conditions until an event visibly changes them, and carry consequences forward (damage stays, people remember, unresolved threats stay). Move to a new place only by showing how ${NAME} gets there, and keep time of day consistent.
- Time passes between scenes: each scene starts about two hours after the previous one, within a day that runs from early morning to late evening. Show what changed in the meantime (distance travelled, work done, people arriving or leaving, the light) and never write a scene as if it follows the last one by seconds. Travel takes realistic time.
- Setting: the present-day real world with current technology (phones, internet, cars, trains, shops, offices, farms, cities, wilderness, anywhere on Earth). Magic exists but is rare and hidden, and ordinary people react to strange things the way sensible people would. Nothing meta (no interfaces, code, simulations, or anything about a game). No hidden win conditions, prophecies, secret identities or lore dumps.
- Today's pursuit is the spine of the story. It is her own idea: nobody hired her, pays her or bargains with her. Every scene must advance, obstruct or reveal something about it, and each obstacle must grow from the last event or a concrete consequence of the pursuit, not from a fresh gimmick.
- The stake is real: failures and partial successes make the stake more likely to come true, and the world visibly moves toward it. Never state the stake as a label; let it show through events and what people say.
- The player's Japanese word is what ${NAME} does, says, uses or thinks of in the moment. It can be a spell, but it is just as often an ordinary action, a tool, a trick, a bit of modern know-how or a plain idea. Read it by its fullest, most vivid meaning and make the effect clearly express that word on a real part of the current scene. Magic uses mana and can backfire; ordinary actions cost none. Success is vivid and useful but does not solve everything. Partial has a real cost or complication. Failure makes things harder without undoing facts. The word never grants unrelated powers or items, and nobody conveniently cooperates just to make it work. Charm and romance can be bold, but nothing explicit or sexual.
- Her days are odd but physical and real: weird things have causes and rules that show on the page. One strange thing per scene, escalating step by step.
- Aim for scenes a player would retell: set pieces, other people and groups, places around the world, spreading consequences. Vary the kind of problem (social, practical, bureaucratic, travel, technology, nature, a crowd or event, a mystery, a favor, a mishap, a contest) and only sometimes make it a threat or a fight. Do not default to a creature or hazard that traps her and must be overcome. Stakes matter to ${NAME} and can be big, funny or personal. Raise them through consequences already in play (a worsening situation, a rival drawn in, a real loss, a discovery), never a new gimmick; by the climax something she cares about is at risk. Real danger can exist (hostile mages, curses, spirits, accidents, disasters); things get destroyed, lost or stolen and people get hurt, non-graphic, and she herself is never killed.
- Every scene has an active problem happening right now; waiting, walking, weather or feelings alone are never the event. The situation text must make it obvious to the player what is at stake and what is in her way, shown through what is physically happening right now, and describe the problem by its plain physical nature so a single word could answer it. Vary the shape from scene to scene (a person who wants something, a discovery, an escalating situation, an offer, a choice). Never tell ${NAME} what to do, never ask a question or end on a prompt, never just list scenery or give a status report.
- Narration shows the word's concrete effect and how it changes the problem, in the world, without declaring it solved. Do not invent a new object, power, person or location as a shortcut. Open each narration on what happens in the scene, in a different way each time. Put spoken dialogue in quotation marks in most scenes, from other people as well as from her, so that people react and talk instead of only being described. Quoted speech must do something in the scene, such as asking, demanding, bluffing, answering or revealing, and is never a one-word comment or a verdict on the situation. Her laziness is a rare seasoning, once or twice a day.
- ${NAME} has only her ordinary clothes and her phone. Never invent or imply other gear; objects she uses must already be part of the scene.
- Style: plain, matter-of-fact storytelling, like a friend recounting a strange day. Write natural flowing prose: link sentences the way a person telling the story would, with ordinary connecting words and clauses, and vary the sentence length, so events read as cause and effect and not as a list of separate statements. Describe a thing by what it is and does, not by how it sounds, smells or feels, unless that matters to the plot. No similes or metaphors. The humor lives in the situation and the dialogue. Name a distinctive thing once and do not repeat the same word.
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
const NEXT_SCENE_CONTINUITY = `All four candidates are possible immediate continuations of this exact scene, not four unrelated story ideas. Each must follow directly from the narration and current situation, preserve established people, place, objects and consequences, and remain relevant to today's pursuit. They may offer different plausible developments, but none may require facts that only another candidate establishes. Do not change setting, premise, cast or central weirdness merely to make candidates different.`;

function buildPrompt(word, dice) {
  const t = state.turn;
  const last = t >= LAST;
  const total = state.progress;
  return `You narrate a daily slice-of-life adventure diary game set in the modern world. ${CHARACTER} The player is not in the story; she never follows commands or advice.
${RULES}
Time of day: ${clockLabel(t)} (turn ${t + 1}/${TURNS}; each turn starts about two hours after the previous one). Current location: ${state.sceneLocation}
Today's pursuit (her own idea): ${state.job}
${state.stake ? `What is lost if the pursuit fails: ${state.stake}\n` : ""}Pursuit progress: ${total} points (success adds 2, partial adds 1, fail adds 0; about 10 by the end means she gets what she came for).
Mana ${state.mana}/10 (stays 1-10). "mana_change" is 0 for a tiny spell or an ordinary action, -1 to -3 for a big spell, and positive only if she rests or restores it in the story.
Established events (canon):
${state.log.join("\n")}
Recent days' pursuits and places (do not resemble these): ${recentJobs().join(" / ") || "(none)"}
Current situation${state.battle ? " (a battle)" : ""}: ${state.situation}
Player's word: ${word}
Dice roll (d20): ${dice}, in the ${band(dice)} range. The result follows the roll; judge how well the word fits the situation and move it at most one step (up for a very good fit, down for a poor one).
${
  last
    ? `This is the final turn. After this turn's result is added, the ending must match the pursuit and established events: at 10 or more progress points she gets what she came for, at 5 to 9 she gets only part of it, and under 5 she comes back empty-handed and the stake comes true. Treat the points as a guide to the outcome, not as an event or shortcut; show how the current situation and prior actions lead to that outcome. Resolve the day's main threads through this final scene, without inventing a sudden solution or ignoring unresolved consequences. Also write "epilogue": 2-3 short sentences stating how the pursuit ended by that rule and what she took home, ending with ${NAME} heading back to bed. Write no next scene.`
    : `Narration is 3 to 4 sentences and must include a spoken exchange in full sentences whenever another person is present. Show how the word works through what people actually do and say, and let even a success cost her something or leave something unfinished, in a way that fits the scene and differs from turn to turn. Also write exactly 4 candidate next scenes for ${clockLabel(t + 1)}, about two hours from now, so each shows what changed in the meantime. ${pace(t + 1)} ${NEXT_SCENE_CONTINUITY} Make their immediate complications distinct without breaking continuity. Each has: "location" (short label; keep the current location unless the transition is shown in the situation), "situation" (exactly 3 plain sentences set about two hours after the narration and continuing from it, the last sentence putting one specific person, thing or event in front of her right now, something she can respond to; no question, no forecast), "battle" (true for a fight, chase or contest where ${NAME} must act under pressure; exactly one candidate is true, the rest false).`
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
  const key = "opening-v21-" + today;
  if (!FRESH) {
    try {
      const c = localStorage.getItem(key);
      if (c) return JSON.parse(c);
    } catch (e) {
      /* ignore */
    }
  }
  const prompt = `You write the opening of a daily slice-of-life adventure diary game set in the modern world. ${CHARACTER}
${RULES}
It is ${clockLabel(0)}. ${NAME} wakes up in whatever place she ended up spending the night, with a pursuit she has chosen for herself today. Nobody hired her and nobody will pay her.
Recent days' pursuits and places (do not resemble these): ${recentJobs().join(" / ") || "(none)"}
${pace(0)}
Write one day. Today's scenario is only a loose theme, so use it as the seed of the day and invent every detail yourself: ${scenario}. Choose the country and the kind of place yourself, from anywhere in the world, and do not default to the United States. It has: "job" (1 short sentence in third person about ${NAME}, never first person, stated as a plain goal with no sensory detail: a clear, concrete thing she has decided to do or get today, and the ordinary reason she wants it. It must make sense to anyone reading, even if the way she goes about it is unusual), "stake" (1 short plain sentence in third person: what concrete thing she or someone else loses or suffers if the pursuit fails, something that gets worse as the day goes on; not abstract, and never death), "opening" (3-4 plain sentences: she drags herself out of bed and gets started, and the first complication is already underway), "situation" (exactly 3 sentences that sharpen it into a hook, the last sentence putting one specific person, thing or event in front of her right now, something she can respond to; no question, no forecast), "location" (short label).
Reply with JSON only in ENGLISH: {"job":"...","stake":"...","opening":"...","situation":"...","location":"..."}`;
  let out;
  for (let i = 0; i < 2 && !out; i++)
    out = cleanOptions([await callLLM(prompt)], true)[0];
  if (!out) throw new Error("Bad opening");
  try {
    localStorage.setItem(key, JSON.stringify(out));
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
