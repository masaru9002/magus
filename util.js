// small shared helpers (seeded rng, random int, clamp)
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
function randomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const v = new Uint32Array(1);
  do crypto.getRandomValues(v);
  while (v[0] >= limit);
  return v[0] % max;
}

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
