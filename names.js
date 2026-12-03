// name checks. the reader only knows a name once it has been shown together with the person's role
// ("a herbalist named Kofi", "the herbalist, Lena", "Kofi, the herbalist", or "I'm Teo" in a quoted line).
// moved out of game.js and hook.js; the rules did not change.

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hasName = (t, n) =>
  new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "u").test(t);
const firstNameOf = (s) =>
  String(s || "")
    .trim()
    .split(/\s+/)[0];

// the first names of the case card's cast
function castNames(card) {
  return [
    ...new Set(
      ((card && card.cast) || [])
        .map((c) => firstNameOf(c.name))
        .filter(Boolean),
    ),
  ];
}

// names from `names` that show up in `text` without an introduction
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

// a name the reader was never given gets swapped for the person's role
function swapNames(text, names) {
  let out = text;
  for (const n of names) {
    const c = state.card.cast.find((x) => firstNameOf(x.name) === n);
    const role = c
      ? "the " + c.role.toLowerCase().replace(/^(the|a|an)\s+/, "")
      : "someone";
    const re = new RegExp(`(?<!\\p{L})${escRe(n)}(?!\\p{L})`, "gu");
    out = out.replace(re, (m, i) =>
      /(^|[.!?]\s+|\n|["“])$/.test(out.slice(0, i))
        ? role[0].toUpperCase() + role.slice(1)
        : role,
    );
  }
  return out;
}

// "a clinic nurse named Elena" becomes "Elena" once the reader knows her
function dropReintros(text, known) {
  let out = text;
  for (const n of known) {
    out = out.replace(
      new RegExp(
        `(?<!\\p{L})(?:[Aa]n?|[Tt]he)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){1,3}?(?:named|called)\\s+(?=${escRe(n)}(?!\\p{L}))`,
        "gu",
      ),
      "",
    );
  }
  return out;
}
