// Ular Kata — the world: the snake, the letter tiles, the target word, the
// score, the lives and the clock. One step is one snake move; the caller feeds
// it fixed 1/60 s slices (or real frame time) and reads the events back.
//
// The twist: the snake must eat the letters of the target word IN ORDER. The
// next letter is gold, later letters of the word are orange (tempting, but
// wrong until their turn), and grey letters are decoys. A right letter grows
// the snake and builds the combo; a wrong one cuts the tail and resets it.

import { GRID, ROUND_SECONDS, LIVES, TICK, POINTS, WRONG_CUT, RESPAWN_SAFE, TILES } from './config.js';
import { pickWord } from './words.js';

export const EVENT_EAT = 1;
export const EVENT_WRONG = 2;
export const EVENT_WORD = 4;
export const EVENT_DIE = 8;
export const EVENT_OVER = 16;

const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function cellKey(x, y) {
  return `${x},${y}`;
}

export function createWorld(random) {
  const state = {
    snake: [],
    dir: { x: 1, y: 0 },
    letters: [],
    word: '',
    progress: 0,
    score: 0,
    best: 0,
    combo: 0,
    bestCombo: 0,
    wordsDone: 0,
    lettersEaten: 0,
    lives: LIVES,
    timeLeft: ROUND_SECONDS,
    tickMs: TICK.startMs,
    over: false,
    overReason: '',
    fx: [],
    safeTime: 0,
  };
  let pendingDir = null;
  let tickAcc = 0;
  let usedWords = new Set();
  let lastWord = '';

  function occupied() {
    const set = new Set();
    for (const s of state.snake) set.add(cellKey(s.x, s.y));
    for (const l of state.letters) set.add(cellKey(l.x, l.y));
    return set;
  }

  function freeCell() {
    const taken = occupied();
    for (let tries = 0; tries < 60; tries += 1) {
      const x = random.int(GRID.cols);
      const y = random.int(GRID.rows);
      if (!taken.has(cellKey(x, y))) return { x, y };
    }
    for (let y = 0; y < GRID.rows; y += 1) {
      for (let x = 0; x < GRID.cols; x += 1) {
        if (!taken.has(cellKey(x, y))) return { x, y };
      }
    }
    return null;
  }

  function spawnLetter(kind, ch) {
    const cell = freeCell();
    if (cell === null) return;
    state.letters.push({ x: cell.x, y: cell.y, ch, kind });
  }

  function spawnWordTiles() {
    const later = [];
    for (let i = state.progress + 1; i < state.word.length; i += 1) later.push(state.word[i]);
    const shuffled = random.shuffle(later);
    for (let i = 0; i < Math.min(TILES.word, shuffled.length); i += 1) {
      spawnLetter('word', shuffled[i]);
    }
  }

  function spawnDecoys() {
    const wordLetters = new Set(state.word.split(''));
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((c) => !wordLetters.has(c));
    for (let i = 0; i < TILES.decoy; i += 1) {
      spawnLetter('decoy', random.pick(alphabet));
    }
  }

  function dealLetters() {
    state.letters = [];
    spawnLetter('next', state.word[state.progress]);
    spawnWordTiles();
    spawnDecoys();
  }

  function newWord() {
    lastWord = state.word;
    usedWords.add(state.word);
    state.word = pickWord(random, state.wordsDone, lastWord, usedWords);
    state.progress = 0;
    state.tickMs = Math.max(TICK.minMs, TICK.startMs - state.wordsDone * TICK.fasterPerWordMs);
    dealLetters();
  }

  function resetSnake() {
    const cy = Math.floor(GRID.rows / 2);
    state.snake = [];
    for (let i = 0; i < 4; i += 1) {
      state.snake.push({ x: 8 - i, y: cy, px: 8 - i, py: cy });
    }
    state.dir = { x: 1, y: 0 };
    pendingDir = null;
  }

  function reset() {
    resetSnake();
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.wordsDone = 0;
    state.lettersEaten = 0;
    state.lives = LIVES;
    state.timeLeft = ROUND_SECONDS;
    state.tickMs = TICK.startMs;
    state.over = false;
    state.overReason = '';
    state.fx = [];
    state.safeTime = 0;
    tickAcc = 0;
    usedWords = new Set();
    lastWord = '';
    state.word = pickWord(random, 0, '', usedWords);
    state.progress = 0;
    dealLetters();
  }

  /** Queue a turn; a 180-degree reversal is ignored. */
  function setDirection(dx, dy) {
    const base = pendingDir ?? state.dir;
    if (dx === -base.x && dy === -base.y) return;
    if (dx === base.x && dy === base.y) return;
    pendingDir = { x: dx, y: dy };
  }

  function addFx(cx, cy, text, color) {
    state.fx.push({ cx, cy, text, color, life: 1 });
  }

  function die(attract) {
    if (attract) {
      resetSnake();
      state.safeTime = RESPAWN_SAFE;
      return EVENT_DIE;
    }
    state.lives -= 1;
    state.combo = 0;
    if (state.lives <= 0) {
      state.over = true;
      state.overReason = 'lives';
      return EVENT_DIE | EVENT_OVER;
    }
    resetSnake();
    state.safeTime = RESPAWN_SAFE;
    dealLetters();
    return EVENT_DIE;
  }

  function eatLetter(tile, attract) {
    const px = GRID.x + (tile.x + 0.5) * GRID.cell;
    const py = GRID.y + (tile.y + 0.5) * GRID.cell;
    if (tile.kind === 'next') {
      state.lettersEaten += 1;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      const mult = Math.min(state.combo, 5);
      const gained = POINTS.letter * mult;
      state.score += gained;
      addFx(px, py - 10, `+${gained}`, '#f2c94c');
      state.progress += 1;
      if (state.progress >= state.word.length) {
        state.score += POINTS.wordBonus;
        state.wordsDone += 1;
        addFx(px, py - 44, `WORD! +${POINTS.wordBonus}`, '#7ee081');
        newWord();
        return EVENT_EAT | EVENT_WORD;
      }
      spawnLetter('next', state.word[state.progress]);
      return EVENT_EAT;
    }
    state.combo = 0;
    addFx(px, py - 10, 'WRONG!', '#e5534b');
    if (tile.kind === 'word') spawnLetter('word', tile.ch);
    else spawnLetter('decoy', tile.ch);
    return EVENT_WRONG;
  }

  function moveSnake(attract) {
    if (pendingDir !== null) {
      state.dir = pendingDir;
      pendingDir = null;
    }
    const head = state.snake[0];
    const nx = head.x + state.dir.x;
    const ny = head.y + state.dir.y;
    if (nx < 0 || ny < 0 || nx >= GRID.cols || ny >= GRID.rows) return die(attract);
    const tile = state.letters.find((l) => l.x === nx && l.y === ny) ?? null;
    const willEat = tile !== null && tile.kind === 'next';
    const body = willEat ? state.snake : state.snake.slice(0, -1);
    if (body.some((s) => s.x === nx && s.y === ny)) {
      if (state.safeTime > 0) {
        // Just respawned: pass through yourself briefly instead of dying twice.
      } else {
        return die(attract);
      }
    }
    const old = state.snake.map((s) => ({ x: s.x, y: s.y }));
    state.snake.unshift({ x: nx, y: ny, px: head.x, py: head.y });
    // Each segment moves into the spot of the one ahead of it; its previous
    // spot is its own old spot, for smooth rendering between ticks.
    for (let i = 1; i < state.snake.length; i += 1) {
      state.snake[i].px = old[i - 1].x;
      state.snake[i].py = old[i - 1].y;
      if (i >= 2) {
        state.snake[i].x = old[i - 2].x;
        state.snake[i].y = old[i - 2].y;
      }
    }
    let events = 0;
    if (tile !== null) {
      state.letters = state.letters.filter((l) => l !== tile);
      events |= eatLetter(tile, attract);
      if (willEat) {
        // Grow: keep the tail where it was, appearing as a new last segment.
        const tail = old[old.length - 1];
        state.snake.push({ x: tail.x, y: tail.y, px: tail.x, py: tail.y });
      } else {
        // A wrong letter cuts the tail short: two segments off, never below 3.
        while (state.snake.length > 3 && state.snake.length > old.length - WRONG_CUT + 1) state.snake.pop();
      }
    } else {
      state.snake.pop();
    }
    return events;
  }

  /**
   * Advance the world by dt seconds. In attract mode the clock is frozen and
   * deaths just respawn, so the title screen can show the snake playing.
   * Returns a bitmask of EVENT_* values.
   */
  function step(dt, attract) {
    if (state.over) return 0;
    let events = 0;
    if (!attract) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        state.overReason = 'time';
        return EVENT_OVER;
      }
    }
    state.safeTime = Math.max(0, state.safeTime - dt);
    for (const f of state.fx) f.life -= dt * 0.9;
    state.fx = state.fx.filter((f) => f.life > 0);
    tickAcc += dt * 1000;
    while (tickAcc >= state.tickMs && !state.over) {
      tickAcc -= state.tickMs;
      events |= moveSnake(attract);
    }
    return events;
  }

  /** The letter the snake must eat next. */
  function nextLetter() {
    return state.word[state.progress] ?? '';
  }

  /** How far the current tick has progressed, 0 to 1, for smooth rendering. */
  function tickAlpha() {
    return Math.min(1, tickAcc / state.tickMs);
  }

  reset();

  return { state, reset, setDirection, step, nextLetter, tickAlpha, DIRS };
}
