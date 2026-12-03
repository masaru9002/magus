// display formatting for story text: sentence splitting and spoken-line punctuation

// the browser's own segmenter, with quoted speech kept whole and a fallback for abbreviations
const SENTENCE_SEG =
  typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("en", { granularity: "sentence" })
    : null;
// a split right after one of these is not a sentence end (case-sensitive, so "said no." still ends a sentence)
const ABBREVIATION_END =
  /(?:^|[\s(“"])(?:Mr|Mrs|Ms|Mx|Dr|Dra|D[ñn]a|Prof|Sr|Sra|Srta|Sres|Jr|St|Sta|Sto|Mt|Ft|Fr|Rev|Hon|Gen|Col|Capt|Lt|Sgt|Cmdr|Gov|Sen|Rep|Pres|Mme|Mlle|Mons|Hr|Lic|Ing|Arq|Av|vs)\.$/;
const NUMBER_ABBREVIATION_END = /(?:^|\s)Nos?\.$/; // "No. 5" only when a number follows
function splitSentences(text) {
  // swap quoted speech for placeholders so a quote is never split in the middle
  const quotes = [];
  const masked = text.replace(/["“][^"”]*["”]/g, (q) => {
    quotes.push(q);
    return `${quotes.length - 1}`; // private-use marks, so a real number in the text is never mistaken for a quote
  });
  const parts = SENTENCE_SEG
    ? [...SENTENCE_SEG.segment(masked)].map((s) => s.segment.trim())
    : (masked.match(/[^.!?]+(?:[.!?]+|$)/g) || [masked]).map((s) => s.trim());
  // glue back a split that happened right after an abbreviation
  const merged = [];
  for (const part of parts.filter(Boolean)) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      (ABBREVIATION_END.test(prev) ||
        (NUMBER_ABBREVIATION_END.test(prev) && /^\d/.test(part)))
    ) {
      merged[merged.length - 1] += " " + part;
    } else {
      merged.push(part);
    }
  }
  return merged.map((s) => s.replace(/(\d+)/g, (_, i) => quotes[Number(i)]));
}

// the model sometimes drops the final punctuation of a spoken line ("Keep your nose out of it"). this puts it back.
// only quotes that look like speech (3+ words, start with a capital) are touched, so quoted names and words are left alone
const SPEECH_TAG_NEXT =
  /^(?:said|asked|replied|whispered|shouted|muttered|cried|told|added|called|answered|snapped|sighed|yelled|laughed|growled|hissed|begged|warned|he|she|they|we|i)\b/i;
const QUESTION_START =
  /^(?:who|whom|whose|what|where|when|why|how|which|do|does|did|is|are|was|were|can|could|will|would|should|shall|have|has|had|am)\b/i;
const NOT_A_QUESTION =
  /^(?:what an?|how dare|how (?:nice|lovely|stupid|funny))\b/i;
const TAG_QUESTION =
  /,\s*(?:did|do|does|is|are|was|were|will|would|can|could|should|have|has|had|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|won't|wouldn't|can't|couldn't|shouldn't|haven't|hasn't)\s+(?:it|he|she|they|you|we|i|there)$/i;
// a name or "the woman" followed by a speech verb, right after the quote: "..." Lamin said.
const NAME_TAG_NEXT =
  /^\s+(?:\p{Lu}[\p{L}'’-]*|the\s+\p{L}+|a\s+\p{L}+)(?:\s+\p{Lu}[\p{L}'’-]*)?\s+(?:said|asked|replied|whispered|shouted|muttered|cried|told|added|called|answered|snapped|sighed|yelled|laughed|growled|hissed|begged|warned|remarked|continued|demanded|insisted|explained|admitted|barked)\b/u;
function fixQuotePunctuation(text) {
  return text.replace(
    /(["“])([^"“”\n]+?)(["”])/g,
    (m, open, inner, close, offset, whole) => {
      const body = inner.trim();
      if (/[.!?,…:;—-]$/.test(body)) return m; // already punctuated
      if (body.split(/\s+/).length < 3 || !/^[¿¡'A-ZÀ-Ý0-9]/.test(body))
        return m; // a name or a quoted word, not a spoken line
      const rest = whole.slice(offset + m.length);
      let mark;
      if (NAME_TAG_NEXT.test(rest)) {
        mark = ","; // a speech tag with a name follows: "Keep out," Lamin said.
      } else if (
        /^[ \t]*(?:\n|$)/.test(rest) ||
        /^\s+[A-ZÀ-Ý0-9"“]/.test(rest)
      ) {
        mark =
          TAG_QUESTION.test(body) ||
          (QUESTION_START.test(body) && !NOT_A_QUESTION.test(body))
            ? "?"
            : ".";
      } else if (SPEECH_TAG_NEXT.test(rest.trimStart())) {
        mark = ","; // the speech tag follows: "Keep out," he said.
      } else {
        return m;
      }
      return open + body + mark + close;
    },
  );
}

// dom references, story output and the action buttons (3 suggested actions, Spellcast, Imbue)
const $ = (id) => document.getElementById(id);
const storyEl = $("story"),
  inputEl = $("wordInput"),
  statusEl = $("status"),
  scenarioEl = $("scenario"),
  dateEl = $("debugDate"),
  startBtn = $("startBtn");
inputEl.disabled = true;
$("submitBtn").disabled = true;
statusEl.textContent = "Choose a date, then press Start.";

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
  scenarioEl.textContent = lines.join("\n");
}

// names: bold and clickable. the tooltip shows the first sentence the reader saw the name in (no llm, no spoilers)
const seenPeople = new Map(); // name -> first sentence it appeared in
let castList = [];
let nameRe = null;
function rebuildNameRe() {
  nameRe = castList.length
    ? new RegExp(
        `(?<!\\p{L})(${[...castList]
          .sort((a, b) => b.length - a.length)
          .map(escRe)
          .join("|")})(?!\\p{L})`,
        "gu",
      )
    : null;
}
function setCast(names) {
  castList = [...new Set([NAME, ...names])];
  seenPeople.clear();
  rebuildNameRe();
}
function appendWithNames(p, sentence, mark) {
  if (mark) {
    // anyone introduced as "named X" / "called X" counts too, even if not in the cast
    for (const m of sentence.matchAll(
      /\b(?:named|called)\s+(\p{Lu}[\p{L}'’-]+)/gu,
    )) {
      if (!castList.includes(m[1])) {
        castList.push(m[1]);
        rebuildNameRe();
      }
    }
  }
  if (!mark || !nameRe) {
    p.append(sentence);
    return;
  }
  let last = 0;
  for (const m of sentence.matchAll(nameRe)) {
    p.append(sentence.slice(last, m.index));
    const span = document.createElement("span");
    span.className = "name";
    span.textContent = m[1];
    p.appendChild(span);
    if (!seenPeople.has(m[1])) seenPeople.set(m[1], sentence);
    last = m.index + m[1].length;
  }
  p.append(sentence.slice(last));
}

function roleOf(name, sentence) {
  const n = escRe(name);
  const pats = [
    new RegExp(
      `\\b(?:the|a|an)\\s+(\\p{L}+(?:[ -]\\p{L}+)?),\\s+(?:a|an|the)\\s+[^,.]{0,40}?\\b(?:named|called)\\s+${n}(?!\\p{L})`,
      "iu",
    ),
    new RegExp(
      `(?<!\\p{L})${n},\\s+(?:the|a|an|her|his|their)\\s+((?:\\p{L}+[ -]){0,2}\\p{L}+)(?=[,.;!?]| who| and| with| from| of|$)`,
      "iu",
    ),
    new RegExp(
      `\\b(?:the|a|an|her|his|their)\\s+((?:\\p{L}+[ -]){0,2}\\p{L}+),\\s+${n}(?!\\p{L})`,
      "iu",
    ),
    new RegExp(
      `\\b(?:the|a|an|her|his|their)\\s+((?:\\p{L}+[ -]){0,2}\\p{L}+)\\s+(?:named|called)\\s+${n}(?!\\p{L})`,
      "iu",
    ),
  ];
  for (const re of pats) {
    const m = re.exec(sentence);
    if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1);
  }
  return "";
}

const tipEl = document.createElement("div");
tipEl.id = "tip";
document.body.appendChild(tipEl);
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t.classList || !t.classList.contains("name")) {
    tipEl.style.display = "none";
    return;
  }
  tipEl.textContent =
    t.textContent === NAME
      ? `${NAME}\nThe main character.`
      : (() => {
          const first = seenPeople.get(t.textContent) || "";
          const person = state.card.cast.find(
            (x) => firstNameOf(x.name) === t.textContent,
          );
          const role = person ? person.role : roleOf(t.textContent, first);
          return role
            ? `${t.textContent}\n${role}`
            : `${t.textContent}\nFirst seen: "${first}"`;
        })();
  tipEl.style.display = "block";
  tipEl.style.left =
    Math.min(e.clientX, window.innerWidth - tipEl.offsetWidth - 8) + "px";
  tipEl.style.top = e.clientY + 14 + "px";
});

const lineQueue = [];
let typing = null; // the line being typed right now

function addStory(text, cls, instant, flow) {
  text = fixQuotePunctuation(text); // display is always correctly punctuated
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.style.whiteSpace = "pre-line"; // one line per sentence inside the paragraph
    if (!instant) p.hidden = true;
    splitSentences(paragraph).forEach((s, i) => {
      const line = document.createElement("span");
      if (i) line.append(flow ? " " : "\n");
      appendWithNames(line, s, cls !== "player");
      p.appendChild(line);
      if (!instant) {
        line.hidden = true;
        lineQueue.push(line);
      }
    });
    storyEl.appendChild(p);
  }
  storyEl.scrollTop = storyEl.scrollHeight;
  if (!typing) typeNextLine();
}

function typeNextLine() {
  const line = lineQueue.shift();
  if (!line) return;
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const parts = [];
  while (walker.nextNode()) {
    parts.push({ node: walker.currentNode, full: walker.currentNode.data });
    walker.currentNode.data = "";
  }
  line.hidden = false;
  line.parentNode.hidden = false;

  let partIndex = 0;
  let charIndex = 0;
  let timer;
  const finish = () => {
    clearTimeout(timer);
    for (const part of parts) part.node.data = part.full;
    typing = null;
    storyEl.scrollTop = storyEl.scrollHeight;
    refreshButtons();
  };
  const typeChunk = () => {
    while (
      partIndex < parts.length &&
      charIndex >= parts[partIndex].full.length
    ) {
      partIndex++;
      charIndex = 0;
    }
    if (partIndex >= parts.length) return finish();

    const { node, full } = parts[partIndex];
    const chunkSize = Math.min(
      1 + Math.floor(Math.random() * 3),
      full.length - charIndex,
    );
    charIndex += chunkSize;
    node.data = full.slice(0, charIndex);
    storyEl.scrollTop = storyEl.scrollHeight;
    const chunk = full.slice(charIndex - chunkSize, charIndex);
    let delay = chunkSize * (8 + Math.random() * 8) + Math.random() * 12;
    if (/[.!?…][)"'’”\]]*$/u.test(chunk)) delay += 180 + Math.random() * 140;
    else if (/[,;:—][)"'’”\]]*$/u.test(chunk)) delay += 80 + Math.random() * 70;
    else if (/\s/u.test(chunk.slice(-1))) delay += 12 + Math.random() * 18;
    timer = setTimeout(typeChunk, delay);
  };
  typeChunk();
  typing = { finish };
  refreshButtons();
}

storyEl.addEventListener("click", (e) => {
  if (e.target.classList.contains("name")) return; // names still open the tooltip
  if (typing) typing.finish();
  else typeNextLine();
});

// the 3 suggested actions, then Spellcast and Imbue as toggles. picking an action unpicks Spellcast; Spellcast switches Imbue off.
const choiceEl = document.createElement("div");
choiceEl.id = "choiceButtons";
choiceEl.style.cssText =
  "display:flex;flex-direction:column;gap:6px;min-height:0;overflow-y:auto";
const leftEl = $("left");
const leftControlsEl = document.createElement("div");
leftControlsEl.id = "leftControls";
leftControlsEl.appendChild(choiceEl);
leftEl.appendChild(leftControlsEl);
const inputRow = $("inputRow");
leftControlsEl.appendChild(inputRow);

const BUTTON_STYLE =
  "padding:5px 10px;font-size:14px;cursor:pointer;text-align:center";

const spellBtn = document.createElement("button");
spellBtn.type = "button";
spellBtn.id = "spellBtn";
spellBtn.style.cssText = BUTTON_STYLE + ";flex:1";

const imbueBtn = document.createElement("button");
imbueBtn.type = "button";
imbueBtn.id = "imbueBtn";
imbueBtn.style.cssText = BUTTON_STYLE + ";flex:1";

// Spellcast and Imbue share one row so the choices take less room
const toggleRow = document.createElement("div");
toggleRow.style.cssText = "display:flex;gap:4px";
toggleRow.append(spellBtn, imbueBtn);

inputEl.style.display = "none";
inputEl.disabled = true;
inputEl.placeholder = "Type a Kanji...";

function updateSubmit() {
  const ready = state.spell
    ? inputEl.value.trim().length > 0
    : !!state.selectedChoice;
  $("submitBtn").disabled = !started || busy || state.over || !ready;
}

function paintOptions() {
  for (const el of choiceEl.querySelectorAll("button")) {
    const on =
      el === spellBtn
        ? state.spell
        : el === imbueBtn
          ? state.imbue
          : el.textContent === state.selectedChoice;
    el.style.background = on ? "#7a4dff" : "";
    el.style.color = on ? "#fff" : "";
  }
}

function showChoices(choices) {
  state.selectedChoice = null;
  state.spell = false;
  state.imbue = false;
  inputEl.value = "";
  choiceEl.innerHTML = "";

  const list = Array.isArray(choices) ? choices.slice(0, 3) : [];

  for (const choice of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = choice;
    btn.style.cssText = BUTTON_STYLE;

    btn.addEventListener("click", () => {
      if (busy || state.over) return;
      state.selectedChoice = choice;
      state.spell = false;
      inputEl.value = "";
      statusEl.textContent = "";
      paintOptions();
      refreshButtons();
    });

    choiceEl.appendChild(btn);
  }

  choiceEl.appendChild(toggleRow);
  refreshButtons();
}

inputEl.addEventListener("input", updateSubmit);
function refreshButtons() {
  // hide choices and OK until every line has been typed
  const ready = started && !busy && !state.over && !typing && !lineQueue.length;
  leftControlsEl.style.display = ready ? "flex" : "none";

  const locked = state.mana < MIN_SPELL_MANA;

  if (locked) state.spell = false;
  if (!state.spell || state.mana < IMBUE_COST) state.imbue = false;

  spellBtn.textContent = locked ? "Spellcast (no mana)" : "Spellcast";
  spellBtn.disabled = locked || !started || busy;

  imbueBtn.textContent = `Imbue (${IMBUE_COST} mana, +${IMBUE_BONUS})`;
  imbueBtn.disabled =
    !state.spell || state.mana < IMBUE_COST || !started || busy;

  inputEl.style.display = state.spell ? "" : "none";
  inputEl.disabled = !state.spell || !started;

  paintOptions();
  updateSubmit();
}

spellBtn.addEventListener("click", () => {
  if (busy || state.over || state.mana < MIN_SPELL_MANA) return;
  state.spell = true;
  state.selectedChoice = null;
  statusEl.textContent = "";
  refreshButtons();
  inputEl.focus();
});

imbueBtn.addEventListener("click", () => {
  if (busy || state.over || !state.spell || state.mana < IMBUE_COST) return;
  state.imbue = !state.imbue;
  refreshButtons();
});

// right panel: scrolls instead of overflowing the page, and shows the hidden params of the day (debug)
const rightEl = $("right");
rightEl.style.overflowY = "auto";
rightEl.style.minHeight = "0";
rightEl.style.overflowWrap = "anywhere";
rightEl.style.flexBasis = "26%";
const hiddenEl = document.createElement("details");
hiddenEl.open = true;
hiddenEl.innerHTML = "<summary>Hidden params (debug)</summary><pre></pre>";
const hiddenPre = hiddenEl.querySelector("pre");
hiddenPre.style.cssText =
  "white-space:pre-wrap;font:12px/1.4 monospace;margin:6px 0";
rightEl.appendChild(hiddenEl);
function showHidden() {
  const s = state;
  if (!s.job || !s.card) {
    hiddenPre.textContent = "(filled in when the day starts)";
    return;
  }
  const c = s.card;
  hiddenPre.textContent = [
    `Country: ${s.country}   Mana: ${s.mana}`,
    `Job: ${s.job}`,
    `Goal: ${s.goal}`,
    `Cast names: ${castList.join(", ")}`,
    `Fact (${c.area}): ${c.fact}`,
    `Odd: ${c.odd}`,
    `People believe: ${c.assumed}`,
    `Truth: ${c.truth}`,
    `Heart: ${c.heart}`,
    `Culprit: ${c.culprit ? `${c.culprit.name} / ${c.culprit.act} / ${c.culprit.why}` : "none"}`,
    ...c.cast.map(
      (x) => `- ${x.name}, ${x.role}. Wants: ${x.wants} Secret: ${x.secret}`,
    ),
    `Traces found: ${s.found.length}/4`,
    ...c.traces.map(
      (t) =>
        `${s.found.includes(t.id) ? "[x]" : "[ ]"} ${t.id} ${t.what} (${t.where})`,
    ),
    `Leads (x = used, > = offered now):`,
    ...c.leads.map(
      (l) =>
        `${s.burned.has(l.id) ? "x" : s.offered.some((o) => o.lead && o.lead.id === l.id) ? ">" : " "} ${l.id} ${l.action} => ${l.trace || "dead end"}`,
    ),
    `Situation: ${s.situation}`,
    `Layout: ${s.layout}`,
  ].join("\n");
}

function render() {
  const t = Math.min(state.turn, LAST);
  $("clock").textContent = state.over
    ? "Night"
    : `${timeLabel(t)} ${String(HOURS[t]).padStart(2, "0")}:00 (${state.turn + 1}/${TURNS})`;
  $("hp").textContent = state.mana;
  showHidden();
  document.body.style.backgroundImage = `url(${BLOCKS[blockOf(t)].bg})`;
  refreshButtons();
}
