// case.js: the daily case card, built backward from one true fact.
// one call writes the card: something that looks impossible or alarming, a person in real trouble, a stake with a deadline today,
// and a hidden "how" (the true fact). code checks its shape, then two blind solver calls check that the traces really point
// at the truth (and that the setup alone does not give it away).
// needs: callLLM, str, wordCount, placeholderNames (llm.js), hashStr, mulberry32, randomInt (util.js),
// COUNTRIES, pickCountry (countries.js), MECHANISMS (mechanisms.js), NAME (prompts.js), hasName, firstNameOf, castNames (names.js)

const CASE_TRIES = 3;
const CASE_TEMPERATURE = 0.9;

// seeded shuffle, so the order is fixed but looks random
function seededShuffle(arr, seed) {
  const rng = mulberry32(hashStr(seed));
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const modulo = (a, m) => ((a % m) + m) % m;

// same country and fact for everyone on a date; neighbouring days never repeat either one. with random (?fresh) it is a free roll
// the kind of wrong behind each case, picked by the date like the country and the fact, so no day drifts back to something gentle.
// the prompt lets the model switch to the closest kind if the fact cannot work with it
const CRIME_TYPES = [
  "a death that looks like an accident or a suicide but is not (it happened before she arrived, nothing graphic)",
  "a murder that someone is hiding",
  "a person who has disappeared, and someone is lying about when they were last seen",
  "a robbery or theft where what was taken is something a person needs to stay safe or to keep someone else safe",
  "smuggling: someone is moving something illegal through an ordinary business or an ordinary trip",
  "forced work: someone is being kept working against their will in an ordinary-looking place (nothing graphic)",
  "harassment or stalking: someone is being followed, scared or threatened, and nobody believes them",
  "blackmail: someone is being forced to pay or to obey so that a secret stays hidden",
  "poisoning: someone was made sick on purpose and it looks like bad luck",
  "arson or sabotage that put a person in danger",
  "a kidnapping: a person was taken or hidden by someone they trust",
  "a hit-and-run",
];

const STAKE_TYPES = [
  "a person will die or be badly hurt tonight because the wrong is still happening to them",
  "the culprit is going to strike again tonight, at a second person",
  "a missing person is somewhere they cannot survive for long",
  "a sick or poisoned person is being treated for the wrong thing and is getting worse",
  "a person held against their will is going to be moved tonight, maybe for good",
  "a person is going to walk into serious danger tonight because they believe the lie",
  "a child or old person will be left alone tonight with the one who did it",
];

function caseSeed(day, random) {
  if (random)
    return {
      country: pickCountry(),
      mechanism: MECHANISMS[randomInt(MECHANISMS.length)],
      crime: CRIME_TYPES[randomInt(CRIME_TYPES.length)],
      danger: STAKE_TYPES[randomInt(STAKE_TYPES.length)],
    };
  const n = Math.floor(Date.parse(day) / 86400000);
  const pick = (list, key) =>
    seededShuffle(list, key)[modulo(n, list.length)];
  return {
    country: pick(COUNTRIES, "case-countries-v1"),
    mechanism: pick(MECHANISMS, "case-mechanisms-v1"),
    crime: pick(CRIME_TYPES, "case-crimes-v1"),
    danger: pick(STAKE_TYPES, "case-stakes-v1"),
  };
}

function wordsBlock(words) {
  if (!words) return "";
  const line = (label, w) => `${label}: ${w.meanings}`; // English only, never the Japanese spelling
  return `TODAY'S THREE WORDS DECIDE the setting of the case:
${line("noun", words.noun)}
${line("adjective", words.adjective)}
${line("verb", words.verb)}
Use one meaning of each. Use one meaning of each, and pick the meaning that gives the most specific world. The setting of the case (the kind of place and the kind of people) must come from the words, and the true fact below must work inside that setting. The noun is the central object, place or thing in the case, the adjective describes it or someone in it, and the verb is something people do in it. Read them boldly (a word can be a nickname, a pun or a family habit) as long as the case stays easy to follow. Write in English only and never quote the Japanese words.
`;
}

function casePrompt(country, mechanism, words, crime, danger) {
  return `You design one case for a daily story game about ${NAME}, a thousand-year-old sorceress who wanders the world, stumbles into other people's lives and works out what is going on. Think of a good, simple episode of a classic detective series: an ordinary place, one person who did a wrong thing for an ordinary reason, a lie that covers it, a person in serious danger because of that lie, and a clock running today. The case is never a puzzle box. When the reader hears the answer they should think "of course", not "wow".

BUILD THE CASE IN THIS ORDER.
STEP 1, THE WRONG: ${crime}. One person from the cast did it on purpose, for one ordinary human reason (money, fear, anger, love, shame). One act, one reason, one person. No accomplice, no second crime, no secret identity, no twist. Something bad may have happened before she arrives (even a death), and it stays off screen and is never graphic. If the true fact below cannot work with this kind of wrong, switch to the closest kind of wrong it can work with, but keep a real wrong that hurts a real person. ${NAME} never fights and never kills. She works out what happened, then does one thing that changes the outcome: the one who did it may be caught, may run, may confess or may be forgiven.
STEP 2, THE COVER STORY: the culprit hides the wrong behind a believable explanation, by telling it or by letting it grow by itself. This is the card's "assumed" idea, and it keeps people from seeing the danger.
STEP 3, THE TELL: the true fact below is not the plot. It is the one thing that breaks the cover story: something a person can see, touch, smell, hear or read that does not fit the cover story, or that shows how the wrong was really done. The fact does not have to be clever. It only has to be true and visible.

WORDS: write every field of the card in plain, everyday English that a reader who learned English as a second language knows. Never use office or law words like "municipal", "subsidy", "cooperative", "bankruptcy" or "inspector": say "the town gives money", "the club", "lose everything", "an official". Use short, concrete words and say what a thing does instead of its formal name. Plain words do not mean less detail.

Country: ${country}. The case happens in a real, specific, ordinary place there (a town, district, port or village; not the capital and not a famous tourist spot), in 2026, where everyone has a smartphone and working institutions. Nothing supernatural is involved. People have real, ordinary names for their age and place, with variety (never the most famous example name of the country), and nobody is named with a single letter or a placeholder.

${wordsBlock(words)}THE TRUE FACT (area: ${mechanism.area}): ${mechanism.fact}
Do not repeat it word for word. Show what it does. If it cannot hurt, endanger or mislead anyone, build the case on the closest part of it that can.

THE CARD
- place: "town or district, ${country}".
- headline: ONE plain sentence a stranger understands: who is in danger (by role or relation, never a name), what the danger is, and that it comes tonight. It names no object, room or odd detail from the case.
- hook: 1 or 2 plain sentences that tell a stranger what looks impossible, wrong or frightening about what happened. Every object, place or group is introduced as new, with what it is and where it is, never as "the ..." first. It names no person, gives no cause and hints at no answer.
- odd: the event that opens the case, in 1 or 2 plain sentences: a wrong that has just come to light (a body found, something stolen, a person gone, a person who is scared and will not say why), with someone visibly in trouble because of it. A reader asks "wait, what happened here?". A person is behind it, never an object behaving strangely for no reason.
- stake: 1 sentence naming the person and what happens to them tonight if she does not work it out. The kind of danger is: ${danger}. If that cannot fit the wrong, use the closest kind that can. Prison, arrest, debt, jobs and reputation are never the stake.
- assumed: the cover story people believe, and why it stops people from helping. A reasonable thing to believe, and wrong.
- truth: what is really going on, in 2 or 3 sentences: what the culprit did, how, and why, and how the true fact gives it away.
- truth_short: the real cause in one plain sentence.
- decoys: an array of exactly 3 plain strings, each a one-sentence explanation a reader could believe. They are plausible and all wrong, and none of them repeats truth_short. One of the three is the "assumed" idea in short form.
- entry: 1 or 2 sentences on where ${NAME} is when the trouble happens in front of her (she is passing through and spent the night nearby) and why she cannot walk away. Nobody hires her.
- cast: 3 or 4 named people who already know each other (family, neighbours, coworkers, old friends). Each has a role, a relation to at least one other person, something they want, and a secret or fear ("secret"). One of them is the heart: the person the case is really about, either the one in trouble or the one whose secret is behind it. Their "wants" is something concrete they are visibly trying to do or keep doing. The reader should feel something for them. One of them is the culprit, and the reader should not be able to tell who too early. The culprit is still a real person with a reason, not a monster.
- heart: the first name of the person at the heart.
- culprit: an object with "name" (a first name from cast), "act" (one concrete thing they did on purpose) and "why" (their reason, in plain words). The act is a choice made knowingly, or a lie or cover-up chosen afterwards. "Forgot", "did not notice" and "was careless" are never allowed as the act or the reason. If the true fact is naturally an accident, the culprit is the person who knew about it and used it, sold it or hid it anyway.
- traces: exactly 4 things she can find today by looking, asking or checking. Each is concrete (an object, a record, a sentence someone says, a photo, a timing, a smell) and is found at a stated person or place. Chain them like a detective. t1 shows the cover story cannot be right. t2 shows HOW it was really done (the true fact at work, something a person can see or touch). t3 shows WHO had the chance (a person, a record, a time, access). t4 shows WHY, or catches the culprit in a lie. Each "shows" says in one sentence what it rules in or out. No single trace gives the whole answer, and all four together do. Fields: "id" (t1 to t4), "what", "where", "shows", and "question" (the question this trace answers, as the reader would ask it, 6 to 14 words, calling people by role or "she" or "he" and never by name; t1 is the question the reader asks first).
- leads: exactly 8 things ${NAME} can choose to do next, each about one place or person. Fields: "id" (l1 to l8), "action" (4 to 12 words, starting with a verb, what ${NAME} does; call people by role, such as "the baker" or "the neighbour", and never by name; say whose each thing is or where each place is, so a stranger knows which one is meant; never say what she will find), "trace" (the id of the trace this lead finds, or null), "dead_end" (for leads with null trace: one plain sentence about what she finds instead. It is a small, concrete human detail that shows the pressure on someone or how people feel about what happened (a worried call, a deadline someone mentions, a person avoiding someone) and gives no clue to the truth and no trace; for the others an empty string). Exactly 4 leads point at the 4 traces, one each, and exactly 4 are side leads. Side leads must look as worth trying as the real ones.
- reveal_moves: exactly 3 ways (4 to 12 words each, people by role) she could bring what she has worked out to the person at the heart: different in manner, each small and concrete.
- final_moves: exactly 3 small, concrete things she could do about it in the end (fix it, move it, say it, leave it alone), people by role.
- endings: an object with "full" (she worked out all of it, and the stake is lifted), "partial" (she worked out most of it and missed one piece, and the stake is mostly lifted) and "none" (she only understood a corner, and the stake is only eased). Each is 1 or 2 sentences: what she does or what changes, what happens to the one who did wrong (caught, confessing, running or forgiven), what it costs someone, and one small human beat. In "none" a piece of the truth stays unknown to her.

Reply with JSON only in ENGLISH:
{"place":"...","headline":"...","hook":"...","odd":"...","stake":"...","assumed":"...","truth":"...","truth_short":"...","decoys":["...","...","..."],"entry":"...","cast":[{"name":"...","role":"...","relation":"...","wants":"...","secret":"..."}],"heart":"a first name from cast","culprit":{"name":"a first name from cast","act":"...","why":"..."},"traces":[{"id":"t1","what":"...","where":"...","shows":"...","question":"..."}],"leads":[{"id":"l1","action":"...","trace":"t1","dead_end":""}],"reveal_moves":["...","...","..."],"final_moves":["...","...","..."],"endings":{"full":"...","partial":"...","none":"..."}}`;
}

// one line of text, or the first text inside an object if the model wrapped it ({"text": "..."})
const textOf = (x) =>
  typeof x === "string"
    ? x.trim()
    : x && typeof x === "object"
      ? str(Object.values(x).find((v) => typeof v === "string"))
      : "";
const arrStr = (a) => (Array.isArray(a) ? a.map(textOf).filter(Boolean) : []);
const CARD_TEXT = [
  "place",
  "headline",
  "odd",
  "stake",
  "assumed",
  "truth",
  "truth_short",
  "entry",
  "heart",
];

function normalizeCase(o, mechanism) {
  o = o || {};
  const p = { fact: mechanism.fact, area: mechanism.area };
  for (const k of CARD_TEXT) p[k] = str(o[k]);
  // the model often adds the "assumed" idea as a 4th decoy or repeats the truth: drop repeats and keep the first 3
  p.decoys = [...new Set(arrStr(o.decoys))]
    .filter((d) => d !== p.truth_short)
    .slice(0, 3);
  p.cast = (Array.isArray(o.cast) ? o.cast : []).map((c) => ({
    name: str(c && c.name),
    role: str(c && c.role),
    relation: str(c && c.relation),
    wants: str(c && c.wants),
    secret: str(c && c.secret),
  }));
  // ids are set by position, so the code never depends on the model numbering things the same way twice
  p.traces = (Array.isArray(o.traces) ? o.traces : []).map((t, i) => ({
    id: "t" + (i + 1),
    what: str(t && t.what),
    where: str(t && t.where),
    shows: str(t && t.shows),
    question: str(t && t.question),
  }));
  p.leads = (Array.isArray(o.leads) ? o.leads : []).map((l, i) => {
    const tr = str(l && l.trace);
    return {
      id: "l" + (i + 1),
      action: str(l && l.action),
      trace: /^t[1-9]$/.test(tr) ? tr : null,
      dead_end: str(l && l.dead_end), // for a side lead: a small human detail about the pressure, never a trace
    };
  });
  p.reveal_moves = arrStr(o.reveal_moves).slice(0, 3);
  p.final_moves = arrStr(o.final_moves).slice(0, 3);
  const e = (o && o.endings) || {};
  p.endings = { full: str(e.full), partial: str(e.partial), none: str(e.none) };
  const cu = (o && o.culprit) || {};
  p.culprit = { name: str(cu.name), act: str(cu.act), why: str(cu.why) };
  return p;
}

// cheap checks done by code, before any solver call
function caseIssues(p) {
  const issues = [];
  for (const k of CARD_TEXT) if (!p[k]) issues.push(`"${k}" is empty`);
  if (p.cast.length < 2 || p.cast.length > 4)
    issues.push("cast must have 3 or 4 people");
  if (p.cast.some((c) => !c.name || !c.role || !c.relation || !c.wants))
    issues.push("every cast member needs a name, role, relation and wants");
  const names = p.cast.map((c) => firstNameOf(c.name).toLowerCase());
  if (new Set(names).size !== names.length)
    issues.push("two people share a first name");
  if (!names.includes(firstNameOf(p.heart).toLowerCase()))
    issues.push("heart must be the first name of one of the cast");
  if (p.decoys.length !== 3) issues.push("decoys must be exactly 3");
  if (
    p.traces.length !== 4 ||
    p.traces.some((t) => !t.what || !t.where || !t.shows || !t.question)
  )
    issues.push(
      "traces must be exactly 4, each with what, where, shows and question",
    );
  if (p.traces.some((t) => castNames(p).some((n) => hasName(t.question, n))))
    issues.push("trace questions must call people by role, never by name");
  if (p.leads.length !== 8) issues.push("leads must be exactly 8");
  else {
    const used = p.leads.map((l) => l.trace).filter(Boolean);
    if (
      used.length !== 4 ||
      new Set(used).size !== 4 ||
      used.some((id) => !p.traces.some((t) => t.id === id))
    )
      issues.push(
        "exactly 4 leads must point at the 4 traces, one each, and the other 4 must have trace null",
      );
    if (p.leads.some((l) => !l.trace && !l.dead_end))
      issues.push("every side lead needs a dead_end sentence");
  }
  if (p.reveal_moves.length !== 3 || p.final_moves.length !== 3)
    issues.push("reveal_moves and final_moves must have exactly 3 lines each");
  const cast = castNames(p);
  const shown = [
    ...p.leads.map((l) => l.action),
    ...p.reveal_moves,
    ...p.final_moves,
  ];
  const badLines = shown.filter(
    (a) => !a || wordCount(a) < 3 || wordCount(a) > 14,
  );
  if (badLines.length)
    issues.push(
      `every action line must be 4 to 12 words (these are not: ${badLines.map((a) => `"${a}"`).join(", ")})`,
    );
  if (shown.some((a) => cast.some((n) => hasName(a, n))))
    issues.push("action lines must call people by role, never by name");
  if (!p.endings.full || !p.endings.partial || !p.endings.none)
    issues.push("endings needs full, partial and none");
  if (
    !p.culprit.act ||
    !p.culprit.why ||
    !names.includes(firstNameOf(p.culprit.name).toLowerCase())
  )
    issues.push(
      "culprit needs a name from the cast, a concrete act and a reason",
    );
  const letters = placeholderNames(JSON.stringify(p));
  if (letters.length)
    issues.push(`a single letter (${letters.join(", ")}) is used as a name`);
  return issues;
}

// what a reader could see. with traces: the traces and the key fact (explained at the end of a case). without: only the setup.
function solverPrompt(p, withTraces, options, who) {
  const people = p.cast.map((c) => `- ${c.role}. ${c.relation}`).join("\n");
  const traces = p.traces
    .map((t) => `- ${t.what} (found: ${t.where})`)
    .join("\n");
  return `You are a sharp reader trying to work out what is really going on in a story. Use only the information below.
Place: ${p.place}
What the reader sees: ${p.odd}
What is at stake: ${p.stake}
What people believe: ${p.assumed}
People involved:
${people}
${withTraces ? `A key fact that is explained at the end of the story: ${p.fact}\nWhat the reader found:\n${traces}\n` : ""}Which of these is the real explanation?
${options.map((o, i) => `${i + 1}) ${o}`).join("\n")}
Who did it on purpose?
${who.map((w, i) => `${i + 1}) ${w}`).join("\n")}
Reply with JSON only: {"pick":1,"culprit":1,"why":"1 sentence"}`;
}

// two blind solves in parallel. "solved" is the pass mark. "guessable" means the setup alone already gave it away.
async function checkCase(p) {
  const options = seededShuffle([p.truth_short, ...p.decoys], p.truth_short);
  const label = (c) => c.role + ". " + c.relation;
  const who = seededShuffle(p.cast.map(label), "who|" + p.truth_short);
  const culpritCast = p.cast.find(
    (c) =>
      firstNameOf(c.name).toLowerCase() ===
      firstNameOf(p.culprit.name).toLowerCase(),
  );
  const correctWho = culpritCast ? label(culpritCast) : "";
  const run = async (withTraces) => {
    const r = await callLLM(solverPrompt(p, withTraces, options, who), {
      temperature: 0.2,
    });
    const pick = Number(r && r.pick);
    const culprit = Number(r && r.culprit);
    return {
      pick,
      culprit,
      why: str(r && r.why),
      right: options[pick - 1] === p.truth_short,
      rightWho: who[culprit - 1] === correctWho,
    };
  };
  const [withTraces, without] = await Promise.all([run(true), run(false)]);
  return {
    solved: withTraces.right && withTraces.rightWho,
    guessable: without.right,
    withTraces,
    without,
    options,
  };
}
// the whole thing for one date. opts: {words, random}. returns {day, country, mechanism, card, check, tries, ok, issues}
async function makeCase(day, opts = {}) {
  const { country, mechanism, crime, danger } = caseSeed(day, !!opts.random);
  const prompt = casePrompt(country, mechanism, opts.words, crime, danger);
  let feedback = "";
  let last = {
    day,
    country,
    mechanism,
    card: null,
    check: null,
    tries: 0,
    ok: false,
    issues: [],
  };
  for (let i = 1; i <= CASE_TRIES; i++) {
    const card = normalizeCase(
      await callLLM(prompt + feedback, { temperature: CASE_TEMPERATURE }),
      mechanism,
    );
    const issues = caseIssues(card);
    if (issues.length) {
      last = {
        day,
        country,
        mechanism,
        card,
        check: null,
        tries: i,
        ok: false,
        issues,
      };
      feedback = `\nYour previous attempt had these problems: ${issues.join("; ")}. Write a whole new case.`;
      continue;
    }
    if (CONFIG.USE_FAKE_LLM)
      return {
        day,
        country,
        mechanism,
        card,
        check: null,
        tries: i,
        ok: true,
        issues: [],
      };
    const check = await checkCase(card);
    last = {
      day,
      country,
      mechanism,
      card,
      check,
      tries: i,
      ok: check.solved,
      issues: [],
    };
    if (check.solved) return last;
    feedback = `\nYour previous case failed a test: a reader given the traces and the key fact picked the cause "${check.options[check.withTraces.pick - 1] || "nothing"}"${check.withTraces.rightWho ? "" : " and could not name the right culprit"}, reasoning: "${check.withTraces.why}". Do not reuse that case. Write a new, complete case where the traces rule out the decoys, point only at the truth, and point at one person in the cast as the culprit.`;
  }
  return last;
}

// readable version, for the test page and for pasting into a chat
function caseText(p) {
  return [
    `PLACE: ${p.place}`,
    `FACT (${p.area}): ${p.fact}`,
    `ODD (the hook): ${p.odd}`,
    `STAKE: ${p.stake}`,
    `PEOPLE BELIEVE: ${p.assumed}`,
    `HOW SHE ENTERS: ${p.entry}`,
    `TRUTH: ${p.truth}`,
    `DECOYS: ${p.decoys.join(" / ")}`,
    `HEART: ${p.heart}`,
    `CULPRIT: ${p.culprit.name}. Did: ${p.culprit.act}. Why: ${p.culprit.why}`,
    "CAST:",
    ...p.cast.map(
      (c) =>
        `- ${c.name}, ${c.role}. ${c.relation} Wants: ${c.wants} Secret: ${c.secret}`,
    ),
    "TRACES:",
    ...p.traces.map(
      (t) =>
        `- ${t.id} [${t.where}] ${t.what} => ${t.shows} (asks: ${t.question})`,
    ),
    "LEADS:",
    ...p.leads.map(
      (l) =>
        `- ${l.id} ${l.action} => ${l.trace || "side lead: " + l.dead_end}`,
    ),
    `REVEAL MOVES: ${p.reveal_moves.join(" / ")}`,
    `FINAL MOVES: ${p.final_moves.join(" / ")}`,
    `ENDING full: ${p.endings.full}`,
    `ENDING partial: ${p.endings.partial}`,
    `ENDING none: ${p.endings.none}`,
  ].join("\n");
}
