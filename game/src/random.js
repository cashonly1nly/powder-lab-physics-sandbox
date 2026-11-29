// A small deterministic RNG (mulberry32) so a scene staged from a seed always
// plays out the same way. Everything random in the simulation draws from here,
// never from Math.random, which keeps the staged screenshot scenes reproducible.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n). */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one of two values at random. */
export function pick(rng, a, b) {
  return rng() < 0.5 ? a : b;
}
