// Ular Kata (Word Snake) — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The snake's grid: 18 columns by 8 rows of 64 px cells, centred. */
export const GRID = { cols: 18, rows: 8, cell: 64, x: 64, y: 116 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** A round lasts this long, in seconds. */
export const ROUND_SECONDS = 90;

/** Lives per round. */
export const LIVES = 3;

/** Milliseconds between snake moves at the start, and the fastest it gets. */
export const TICK = { startMs: 175, minMs: 110, fasterPerWordMs: 4 };

/** Points for eating the next letter, and the bonus for finishing a word. */
export const POINTS = { letter: 10, wordBonus: 50 };

/** How many segments a wrong letter cuts from the tail (never below 3). */
export const WRONG_CUT = 2;

/** Seconds of invulnerability after the snake respawns. */
export const RESPAWN_SAFE = 2;

/** Letter tiles kept on the board: 1 next letter, this many later-word letters,
 *  and this many decoys. */
export const TILES = { word: 3, decoy: 4 };

export const PALETTE = {
  backdrop: '#0e1118',
  boardA: '#171c28',
  boardB: '#1b2130',
  boardEdge: '#2a3247',
  panel: '#1c2230',
  panelEdge: '#33405c',
  text: '#eef1f5',
  muted: '#9aa3b2',
  snakeHead: '#7ee081',
  snakeBody: '#43b581',
  snakeTail: '#2f9e5f',
  next: '#f2c94c',
  nextRing: '#ffe98a',
  word: '#f2994a',
  decoy: '#7f9cc4',
  danger: '#e5534b',
  accent: '#4fc3f7',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ular-kata.best';
