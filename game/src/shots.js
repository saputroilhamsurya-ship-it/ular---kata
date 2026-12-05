// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot that chases
// the next gold letter while staying off the walls and its own tail, so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.

import { GRID } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 6;
const PLAY_SECONDS = 22;
const END_LIMIT_SECONDS = 600;

/** Pick the safe direction that gets the head closest to the next letter. */
function autopilot(world) {
  const { state } = world;
  const head = state.snake[0];
  const target = state.letters.find((l) => l.kind === 'next');
  const tx = target === undefined ? head.x : target.x;
  const ty = target === undefined ? head.y : target.y;
  const body = new Set(state.snake.slice(0, -1).map((s) => `${s.x},${s.y}`));
  const order = [state.dir, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
  let best = null;
  let bestScore = Infinity;
  for (const dir of order) {
    if (dir.x === -state.dir.x && dir.y === -state.dir.y) continue;
    const nx = head.x + dir.x;
    const ny = head.y + dir.y;
    if (nx < 0 || ny < 0 || nx >= GRID.cols || ny >= GRID.rows) continue;
    if (body.has(`${nx},${ny}`)) continue;
    const score = Math.abs(nx - tx) + Math.abs(ny - ty);
    if (score < bestScore) {
      bestScore = score;
      best = dir;
    }
  }
  return best ?? state.dir;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      const dir = autopilot(world);
      world.setDirection(dir.x, dir.y);
      world.step(STEP, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const dir = autopilot(world);
    world.setDirection(dir.x, dir.y);
    if (world.step(STEP, false) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
