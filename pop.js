// pop culture references: every scene the model writes (the opening and each turn) has a random chance
// to get an instruction to include one reference. at most POP_CAP per day.
const POP_CHANCE = 0.3; // per scene. 9 scenes a day, so most days end up at the cap and some at 1
const POP_CAP = 2;
const POP_REFS = [
  "JoJo's Bizarre Adventure",
  "Dragon Ball",
  "Naruto",
  "One Piece",
  "Attack on Titan",
  "Neon Genesis Evangelion",
  "Studio Ghibli films",
  "Pokémon",
  "Super Mario",
  "The Legend of Zelda",
  "Minecraft",
  "Dark Souls",
  "Star Wars",
  "The Matrix",
  "Jurassic Park",
  "Spider-Man",
  "an old internet meme",
];
let popUsed = 0;
const popSeen = []; // references already used today, so none repeats
const popMemo = new Map(); // scene key -> text, so a retry of the same scene gets the same answer and never rolls twice

// returns the instruction text for this scene ("" most of the time). add it to the prompt just before the "Reply with JSON" line.
function popFor(key, opening = false) {
  if (popMemo.has(key)) return popMemo.get(key);
  let text = "";
  if (popUsed < POP_CAP && Math.random() < POP_CHANCE) {
    const pool = POP_REFS.filter((r) => !popSeen.includes(r));
    const ref = pool[randomInt(pool.length)];
    popUsed++;
    popSeen.push(ref);
    const where = opening
      ? "Put it in sentence 2, 3 or 4 of the opening, never in sentence 1 and never in the job, because those get rewritten later."
      : "Put it in the narration, as a quoted line or a gesture.";
    text = `POP CULTURE (this scene only): include exactly one short, natural nod to ${ref}, as a line or a gesture from either a person in the scene or ${NAME} herself. ${where} If ${NAME} does it, she is a thousand years old and picked it up from the internet, so she uses it a little late, a little wrong or completely deadpan, and people react with a laugh or confusion. It is a throwaway moment and never the point of the scene. The narrator never explains it or winks at it, nothing quoted is longer than a few words, and the story must still read fine for someone who does not get it.\n`;
  }
  popMemo.set(key, text);
  return text;
}
