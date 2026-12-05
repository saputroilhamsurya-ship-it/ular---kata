// The word list: plain English words a judge can read at a glance, grouped by
// length. The target word starts short and grows longer as the player finishes
// words, so a round gets harder the better you play.

const WORDS_BY_LENGTH = {
  3: ['CAT', 'DOG', 'SUN', 'FUN', 'EGG', 'ANT', 'BEE', 'PIG', 'COW', 'BUS', 'CAR', 'HAT', 'CUP', 'BOX', 'KEY', 'MAP', 'ICE', 'SKY', 'SEA', 'PIE', 'TOP', 'NET', 'OWL', 'FOX', 'HEN'],
  4: ['FISH', 'BIRD', 'CAKE', 'BOOK', 'BALL', 'STAR', 'MOON', 'FROG', 'LION', 'BEAR', 'WOLF', 'PLAY', 'JUMP', 'SING', 'RAIN', 'SNOW', 'WIND', 'FIRE', 'KITE', 'DUCK'],
  5: ['APPLE', 'SNAKE', 'BRAVE', 'OCEAN', 'MUSIC', 'HAPPY', 'TIGER', 'EAGLE', 'HORSE', 'PLANT', 'RIVER', 'CLOUD', 'DREAM', 'LIGHT', 'NIGHT', 'HEART', 'WORLD', 'GREEN', 'BREAD', 'PIZZA', 'SHARK', 'WHALE', 'MOUSE', 'PIANO'],
  6: ['BANANA', 'ORANGE', 'PURPLE', 'SILVER', 'GARDEN', 'ROCKET', 'PLANET', 'MONKEY', 'TURTLE', 'GUITAR', 'PUZZLE', 'CASTLE', 'BRIDGE', 'BOTTLE', 'CANDLE'],
  7: ['RAINBOW', 'DOLPHIN', 'PENGUIN', 'POPCORN', 'CUPCAKE', 'BALLOON', 'TEACHER', 'HOLIDAY', 'DIAMOND', 'VOLCANO'],
  8: ['SUNSHINE', 'FOOTBALL', 'SANDWICH', 'MOUNTAIN', 'TREASURE', 'ELEPHANT'],
};

/** Which word lengths are in play after this many words have been finished. */
function lengthsFor(wordsDone) {
  if (wordsDone <= 1) return [3, 4];
  if (wordsDone <= 3) return [4, 5];
  if (wordsDone <= 5) return [5, 6];
  return [6, 7, 8];
}

/**
 * Pick the next target word: from the lengths in play, never the word just
 * played, and never one already used this round when there is a choice.
 */
export function pickWord(random, wordsDone, lastWord, used) {
  const lengths = lengthsFor(wordsDone);
  const pool = [];
  for (const length of lengths) {
    for (const word of WORDS_BY_LENGTH[length]) {
      if (word !== lastWord && !used.has(word)) pool.push(word);
    }
  }
  const choices = pool.length > 0 ? pool : WORDS_BY_LENGTH[3].concat(WORDS_BY_LENGTH[4]);
  return random.pick(choices);
}
