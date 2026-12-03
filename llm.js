// Groq and Gemini calls (with retries and a forgiving JSON parser)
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

// one object that answers every kind of call when CONFIG.USE_FAKE_LLM is on (offline UI testing)
function fakeReply() {
  const trace = (i) => ({
    id: "t" + i,
    what: "[fake] trace " + i,
    where: "[fake] place " + i,
    shows: "[fake] shows " + i,
    question: "Why does she do the fake thing " + i + "?",
  });
  const lead = (i) => ({
    id: "l" + i,
    action: "Check the fake spot number " + i,
    trace: i <= 4 ? "t" + i : null,
    dead_end: i <= 4 ? "" : "[fake] someone is nervous about the deadline",
  });
  return {
    // case card
    place: "Fake Town, Nowhere",
    headline: "[fake] headline",
    hook: "[fake] hook",
    odd: "[fake] odd thing",
    stake: "[fake] someone loses their shop by tonight",
    assumed: "[fake] assumed",
    truth: "[fake] truth",
    truth_short: "[fake] truth short",
    decoys: ["[fake] decoy a", "[fake] decoy b", "[fake] decoy c"],
    entry: "[fake] entry",
    cast: [
      {
        name: "Ama",
        role: "baker",
        relation: "[fake]",
        wants: "[fake]",
        secret: "[fake]",
      },
      {
        name: "Kofi",
        role: "driver",
        relation: "[fake]",
        wants: "[fake]",
        secret: "[fake]",
      },
    ],
    heart: "Ama",
    traces: [1, 2, 3, 4].map(trace),
    leads: [1, 2, 3, 4, 5, 6, 7, 8].map(lead),
    reveal_moves: [
      "Say it plainly to the baker",
      "Show the baker the proof",
      "Hint and let it sink in",
    ],
    final_moves: [
      "Fix the fake thing herself",
      "Leave a note and go",
      "Make them fix it together",
    ],
    endings: {
      full: "[fake] full",
      partial: "[fake] partial",
      none: "[fake] none",
    },
    // opening
    job: "[fake] job",
    goal: "[fake] goal",
    opening: "[fake] opening",
    buttons: [
      "Ask the nearest person why",
      "Check the spot she just saw",
      "Look around the area first",
    ],
    layout: "[fake] She stands outside. The door is a few steps ahead.",
    // turn
    narration: "[fake] She tries it and something changes.",
    scene: "action",
    after: "[fake] after",
    thought:
      "[fake] I think this is odd. Why would anyone do that with the clock running?",
    found: "",
    expression: "normal",
    epilogue: "[fake] She goes back to bed.",
  };
}

async function callGroq(prompt, opts = {}) {
  if (!CONFIG.GROQ_API_KEY) {
    throw new Error("Set CONFIG.GROQ_API_KEY in config.js before using Groq.");
  }
  const model = CONFIG.GROQ_MODEL || "openai/gpt-oss-120b";
  let retries = CONFIG.RETRIES_PER_MODEL ?? 2;
  let jsonMode = true;
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    statusEl.textContent = `Asking ${model} via Groq${attempt ? ` (retry ${attempt})` : ""}...`;
    const body = {
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: opts.temperature ?? 0.7,
    };
    if (jsonMode) body.response_format = { type: "json_object" };
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CONFIG.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = await res.json();
      const content =
        data &&
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content;
      const parsed =
        typeof content === "string"
          ? parseLoose(
              content.replace(
                /\bledger(s?)\b/gi,
                (m, s) =>
                  (m[0] === "L" ? "Record book" : "record book") + s,
              ),
            )
          : null;
      if (parsed) return parsed;
      lastErr = new Error(`Groq returned unparseable JSON (${model})`);
      continue;
    }
    const errorText = await res.text();
    const errorData = parseLoose(errorText);
    const errorCode = errorData && errorData.error && errorData.error.code;
    lastErr = new Error(`Groq ${res.status} (${model}): ${errorText}`);
    if (res.status === 400 && errorCode === "json_validate_failed" && jsonMode) {
      jsonMode = false;
      retries++;
      continue;
    }
    if (res.status !== 503 && res.status !== 429) break;
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
  throw lastErr;
}

async function callGemini(prompt, opts = {}) {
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
        temperature: opts.temperature ?? 0.7,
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
        const parsed =
          typeof content === "string"
            ? parseLoose(
                content.replace(
                  /\bledger(s?)\b/gi,
                  (m, s) => (m[0] === "L" ? "Record book" : "record book") + s,
                ),
              )
            : null;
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

async function callLLM(prompt, opts = {}) {
  if (CONFIG.USE_FAKE_LLM) return fakeReply();
  const provider = CONFIG.LLM_PROVIDER || "gemini";
  if (provider === "groq") return callGroq(prompt, opts);
  if (provider === "gemini") return callGemini(prompt, opts);
  throw new Error(`Unknown LLM provider: ${provider}`);
}

// ---------- checking model output ----------
// cleaning and checking what the model returns: narration leaks, length and habit limits
const str = (x) => (typeof x === "string" ? x.trim() : "");
// safety net: if the model still writes an "After:" line inside the narration, cut it out
function splitLeaks(o) {
  let narration = str(o.narration);
  const m = narration.search(/(^|\n)\s*after\s*:/i);
  if (m > 0) narration = narration.slice(0, m).trim();
  return narration;
}
function validate(o, last) {
  const narration = splitLeaks(o);
  if (!narration) throw new Error("no narration");
  if (last && !str(o.epilogue)) throw new Error("no epilogue");
  return {
    narration,
    after: str(o.after),
    buttons: Array.isArray(o.buttons) ? o.buttons.map(str) : [],
    thought: str(o.thought), // her two-sentence inner monologue; game.js checks it and falls back to a code line
    found: str(o.found),
    expression: EXPRESSIONS[o.expression] ? o.expression : "normal",
    scene: o.scene === "talk" ? "talk" : "action",
    epilogue: str(o.epilogue),
  };
}
// a single letter used as a person's name ("a herbalist named X", "Y said"). "Generation Z" and "X-ray" are fine.
function placeholderNames(text) {
  const out = [];
  for (const m of text.matchAll(
    /(?<![\p{L}\p{N}'’-])([XYZ])(?![\p{L}\p{N}-])/gu,
  )) {
    const before = text.slice(Math.max(0, m.index - 12), m.index).toLowerCase();
    if (/(generation|gen|vitamin|plan|type|group)\.?\s+$/.test(before))
      continue;
    if (!out.includes(m[1])) out.push(m[1]);
  }
  return out;
}
// hard words a non-native reader would not know. the model copies them from the case card, so the text is sent back once
const HARD_WORDS =
  /\b(?:municipal\w*|subsid\w+|cooperative\w*|bankrupt\w*|liquidat\w+|embezzl\w+|fraud\w*|jurisdiction\w*|negligen\w+|apprehend\w*|clandestine|contraband|surveillance|prosecut\w+|litigation|deceased|legislat\w+|perpetrator\w*|accomplice\w*|procure\w*|ascertain\w*|discrepanc\w+|consortium|indict\w*|arbitrat\w+)\b/gi;
function hardWords(text) {
  return [
    ...new Set(
      (String(text).match(HARD_WORDS) || []).map((w) => w.toLowerCase()),
    ),
  ];
}
// habits the model overuses (winking, toes, grins, "remarked plainly"...): a limit per day across all turns.
// going over sends the narration back once, naming the word
const TIC_LIMITS = [
  [/\bwink(?:s|ed|ing)?\b/gi, 1, "wink"],
  [/\btoes?\b/gi, 1, "toe"],
  [/\bgrin(?:s|ned|ning)?\b/gi, 2, "grin"],
  [/\bshrug(?:s|ged|ging)?\b/gi, 1, "shrug"],
  [/\bsmirk(?:s|ed|ing)?\b/gi, 1, "smirk"],
  [/\bplainly\b/gi, 1, "plainly"],
  [/\bremark(?:s|ed|ing)?\b/gi, 1, "remarked"],
  [/\b(?:lazy|lazily)\b/gi, 2, "lazy"],
  [/(?:^|[.!?]["”]?\s+)So\b/g, 1, "starting a sentence with So"],
];
function overusedTics(before, narration) {
  const out = [];
  for (const [re, limit, name] of TIC_LIMITS) {
    const used = (before.match(re) || []).length;
    const now = (narration.match(re) || []).length;
    if (now && used + now > limit)
      out.push(
        `"${name}" (used ${used} time${used === 1 ? "" : "s"} earlier today, limit ${limit} per day)`,
      );
  }
  return out;
}
// narration length is enforced here, because the model ignores length rules in the prompt
const wordCount = (t) => (t.match(/\S+/g) || []).length;
const sentenceCount = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean).length;
async function shortenIfLong(text, last, scene, reveal) {
  if (reveal) return text;
  const long = last || scene === "talk";
  const maxWords = long ? 190 : 140,
    maxSentences = long ? 10 : 8;
  if (wordCount(text) <= maxWords && sentenceCount(text) <= maxSentences)
    return text;
  try {
    const res = await callLLM(shortenPrompt(text, last, scene));
    const short = str(res && res.narration);
    console.log("shortened", wordCount(text), "->", wordCount(short));
    return short &&
      wordCount(short) < wordCount(text) &&
      wordCount(short) >= maxWords * 0.7
      ? short
      : text;
  } catch (e) {
    return text; // keep the original if the call fails
  }
}
