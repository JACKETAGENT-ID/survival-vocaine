// Keyboard and mouse input for Frostline Hollow. Held keys give a movement
// direction; one-shot presses (gather, attack, craft, eat, pause) are queued as
// bit flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice. The mouse aims the axe swing and clicks to gather.

export const ACTION_GATHER = 1;
export const ACTION_ATTACK = 2;
export const ACTION_PAUSE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_EAT = 16;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const GATHER = new Set(['KeyE']);
const ATTACK = new Set(['Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const CONFIRM = new Set(['Enter']);
const EAT = new Set(['KeyQ']);
const CRAFT_KEYS = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);

export function createInput(canvas) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  /** Gather is a held state (key E or right mouse button), not a one-shot press:
   * the survivor keeps working a tree or bush while it is held down. */
  let gather = false;
  /** The last craft key pressed ('1'..'5'), or '' when none is waiting. */
  let craftKey = '';
  /** Mouse position in canvas pixels; the loop converts it to world space. */
  const mouse = { x: 0, y: 0, inside: false };

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (GATHER.has(event.code)) gather = true;
    else if (ATTACK.has(event.code)) {
      if (!event.repeat) actions |= ACTION_ATTACK;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (EAT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_EAT;
    } else if (CRAFT_KEYS.has(event.code)) {
      if (!event.repeat) craftKey = event.code.slice(-1);
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (GATHER.has(event.code)) gather = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
    gather = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.inside = true;
  });
  canvas.addEventListener('pointerleave', () => {
    mouse.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.inside = true;
    if (event.button === 0) actions |= ACTION_ATTACK | ACTION_CONFIRM;
    else if (event.button === 2) gather = true;
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button === 2) gather = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    /** Normalised movement direction {x, y}, or {0, 0} when idle. */
    direction() {
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last craft key pressed since the last call, or ''. */
    takeCraftKey() {
      const taken = craftKey;
      craftKey = '';
      return taken;
    },
    /** True while the gather key or right mouse button is held down. */
    gatherHeld() {
      return gather;
    },
    mouse,
  };
}
