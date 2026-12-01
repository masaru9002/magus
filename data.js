// JMdict: the daily words and the two scene seed words. (spellcast kanji no longer use JMdict, see kanji.js)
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
        return data.words;
      })
      .catch((error) => {
        jmdictLoad = null;
        throw error;
      });
  }
  return jmdictLoad;
}

// seeded random, so everyone gets the same three words on the same date
// (this mulberry32 replaces the one in util.js because it loads later; keep it as is or the daily words change)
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
let flavorWords = null; // two extra random words: one seeds how her day starts, one seeds her motive
function pickFlavorWords(day, random) {
  const pick = (pool, tag) => {
    const rng = random ? Math.random : mulberry32(xmur3(day + tag)());
    return describeEntry(pool[Math.floor(rng() * pool.length)]);
  };
  const p = jmdictPools;
  return {
    start: pick(p.noun.length ? p.noun : p.any, "|start"),
  };
}
// one word with all its meanings: {form, reading, meanings: "1) to run, to dash / 2) to flee"}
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
  const words = await loadJmdict();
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

// spellcast kanji: checked against assets/kanji.json (an object keyed by kanji, with or without a "kanji" wrapper: "一": { meanings: [...], wk_meanings: [...], ... })
let kanjiLoad;
function loadKanji() {
  if (!kanjiLoad) {
    kanjiLoad = fetch("assets/kanji.json")
      .then((res) => {
        if (!res.ok)
          throw new Error(`Could not load kanji.json (${res.status})`);
        return res.json();
      })
      .then((data) => {
        // accepts { "kanji": { "一": {...} } } and a bare { "一": {...} }
        const map =
          data && data.kanji && typeof data.kanji === "object"
            ? data.kanji
            : data;
        if (!map || typeof map !== "object" || Array.isArray(map))
          throw new Error(
            `kanji.json has an invalid format (expected an object keyed by kanji, got ${Array.isArray(map) ? "an array" : typeof map})`,
          );
        return map;
      })
      .catch((error) => {
        kanjiLoad = null;
        throw error;
      });
  }
  return kanjiLoad;
}

// English meanings only (no readings), joined as "a; b; c", which is the shape the prompts and the turn log expect
async function lookupKanjiMeaning(char) {
  const entry = (await loadKanji())[char.normalize("NFC")];
  if (!entry) throw new Error(`"${char}" is not in the kanji list.`);
  const meanings = [
    ...new Set(
      [...(entry.meanings || []), ...(entry.wk_meanings || [])]
        .map((m) => String(m).trim())
        .filter(Boolean),
    ),
  ];
  if (!meanings.length)
    throw new Error(`"${char}" has no meaning in the kanji list.`);
  return meanings.join("; ");
}
