// the Gemini call (with retries and model fallback) and a forgiving JSON parser
const OPENING_TEMPERATURE = 1; // the opening call has its own temperature; turns stay at 0.6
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

// ---------- checking model output ----------
// cleaning and checking what the model returns: option cleanup, narration leaks, length and habit limits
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
