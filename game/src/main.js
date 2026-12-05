// Ular Kata — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the letters and the snake's start. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DIE, EVENT_EAT, EVENT_OVER, EVENT_WORD, EVENT_WRONG } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** A fixed clock for staged shots, so the pulsing is the same every time. */
const SHOT_NOW_MS = 1200;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
// Debug handle for local playtests (read-only inspection of the state).
window.__ularKata = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Tiny blips; created on the first gesture, silent when audio is unavailable. */
let audio = null;
function blip(freq, seconds, type = 'sine') {
  try {
    if (audio === null) audio = new (window.AudioContext ?? window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // No audio: the game plays on silently.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  world.state.best = scene.best;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.tickAlpha(), SHOT_NOW_MS);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(
    canvas,
    (dx, dy) => world.setDirection(dx, dy),
    () => {
      const head = world.state.snake[0];
      return {
        x: GRID.x + (head.x + 0.5) * GRID.cell,
        y: GRID.y + (head.y + 0.5) * GRID.cell,
      };
    },
  );
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.state.best = best;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Spell the word, in order. ${world.state.lives} lives.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    world.state.best = best;
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function handleEvents(events) {
    if (events & EVENT_EAT) blip(660, 0.07);
    if (events & EVENT_WORD) {
      blip(880, 0.09);
      setTimeout(() => blip(1174, 0.12), 90);
      announce(`Word finished! Score ${world.state.score}.`);
    }
    if (events & EVENT_WRONG) {
      blip(140, 0.16, 'sawtooth');
      announce('Wrong letter. Tail cut.');
    }
    if (events & EVENT_DIE) blip(90, 0.3, 'sawtooth');
    if (events & EVENT_OVER) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step(STEP, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        handleEvents(world.step(STEP, false));
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    world.state.best = best;
    renderer.draw(world.state, screen, world.tickAlpha(), now);
  }

  // Leaving the tab pauses a running game rather than letting the clock run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ular Kata. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
