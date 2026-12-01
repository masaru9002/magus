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
    return `${quotes.length - 1}`;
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
  if (flavorWords) {
    lines.push(
      "Scene seed words:",
      "Opening:",
      `- ${flavorWords.start.form}: ${flavorWords.start.meanings.split(" / ").slice(0, 3).join(" / ")}`,
    );
  }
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
      : `${t.textContent}\nFirst seen: "${seenPeople.get(t.textContent) || ""}"`;
  tipEl.style.display = "block";
  tipEl.style.left =
    Math.min(e.clientX, window.innerWidth - tipEl.offsetWidth - 8) + "px";
  tipEl.style.top = e.clientY + 14 + "px";
});

function addStory(text, cls) {
  text = fixQuotePunctuation(text); // display is always correctly punctuated
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const paragraph of paragraphs) {
    const p = document.createElement("p");
    if (cls) p.className = cls;
    p.style.whiteSpace = "pre-line"; // one line per sentence inside the paragraph
    splitSentences(paragraph).forEach((s, i) => {
      if (i) p.append("\n");
      appendWithNames(p, s, cls !== "player");
    });
    storyEl.appendChild(p);
  }
  storyEl.scrollTop = storyEl.scrollHeight;
}

// the 3 suggested actions, then Spellcast and Imbue as toggles. picking an action unpicks Spellcast; Spellcast switches Imbue off.
const choiceEl = document.createElement("div");
choiceEl.id = "choiceButtons";
choiceEl.style.cssText =
  "display:flex;flex-direction:column;gap:4px;margin:6px 0";

const inputRow = $("inputRow");
if (inputRow) {
  inputRow.parentNode.insertBefore(choiceEl, inputRow);
}

const BUTTON_STYLE =
  "padding:5px 10px;font-size:14px;cursor:pointer;text-align:left";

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
  const locked = state.mana < MIN_SPELL_MANA;

  if (locked) state.spell = false;
  if (state.spell || state.mana < IMBUE_COST) state.imbue = false;

  spellBtn.textContent = locked ? "Spellcast (no mana)" : "Spellcast";
  spellBtn.disabled = locked || !started || busy;

  imbueBtn.textContent = `Imbue (${IMBUE_COST} mana, +${IMBUE_BONUS})`;
  imbueBtn.disabled =
    state.spell || state.mana < IMBUE_COST || !started || busy;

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
  if (busy || state.over || state.spell || state.mana < IMBUE_COST) return;
  state.imbue = !state.imbue;
  refreshButtons();
});

function render() {
  const t = Math.min(state.turn, LAST);
  $("clock").textContent = state.over
    ? "Night"
    : `${timeLabel(t)} ${String(HOURS[t]).padStart(2, "0")}:00 (${state.turn + 1}/${TURNS})`;
  $("hp").textContent = state.mana;
  document.body.style.backgroundImage = `url(${BLOCKS[blockOf(t)].bg})`;
  refreshButtons();
}
