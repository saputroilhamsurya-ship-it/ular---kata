// Keyboard and pointer input: arrows/WASD steer, Space/Enter confirms,
// P pauses. Clicking (or tapping) steers toward the point, and confirms on
// the title and game-over screens.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {(dx: number, dy: number) => void} onSteer called on every steer
 * @param {() => {x: number, y: number}} headPx the snake head in canvas pixels
 */
export function createInput(canvas, onSteer, headPx) {
  let actions = 0;

  function steer(dx, dy) {
    onSteer(dx, dy);
  }

  function onKeyDown(event) {
    const move = KEYS[event.code];
    if (move !== undefined) {
      event.preventDefault();
      steer(move[0], move[1]);
      return;
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP') {
      actions |= ACTION_PAUSE;
    }
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    actions |= ACTION_CONFIRM;
    // Steer from the snake's head toward the point, along the dominant axis.
    const head = headPx();
    if (Math.abs(px - head.x) > Math.abs(py - head.y)) {
      steer(px > head.x ? 1 : -1, 0);
    } else {
      steer(0, py > head.y ? 1 : -1);
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    /** Actions pressed since the last call, as a bitmask. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
