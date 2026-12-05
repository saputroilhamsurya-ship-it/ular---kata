// A tiny seeded random generator (mulberry32), so a seed always deals the same
// letters and the same staged screenshots.

export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** An integer from 0 (inclusive) to n (exclusive). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** One element of an array, at random. */
    pick(array) {
      return array[Math.floor(next() * array.length)];
    },
    /** A shuffled copy of an array. */
    shuffle(array) {
      const copy = array.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}
