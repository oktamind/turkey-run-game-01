// Keyboard + mouse input. Held keys steer; one-shot presses are queued
// as bit flags and taken once by the loop, so a press between two frames
// is never lost and never counted twice. Clicking the left half of the
// canvas jumps, the right half dashes; either side confirms a screen.
// The game loop takes jump/dash queues every step (so a jump queued
// just before landing still fires), while confirm/pause are taken once
// per frame by the screen handler.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyX', 'KeyL']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let slideHeld = false;
  let jumpQueued = false;
  let dashQueued = false;
  let actions = 0;
  let pointer = { x: -1, y: -1, down: false };

  function queueJump() { jumpQueued = true; actions |= ACTION_CONFIRM; }
  function queueDash() { dashQueued = true; actions |= ACTION_CONFIRM; }

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      if (!event.repeat) queueJump();
    } else if (SLIDE.has(event.code)) {
      slideHeld = true;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) queueDash();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE.has(event.code)) slideHeld = false;
  });
  window.addEventListener('blur', () => { slideHeld = false; });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, down: true };
    if (event.clientX - rect.left < rect.width / 2) queueJump();
    else queueDash();
  });
  target.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    slideHeld() { return slideHeld; },
    pointer() { return pointer; },
    takeJump() { const taken = jumpQueued; jumpQueued = false; return taken; },
    takeDash() { const taken = dashQueued; dashQueued = false; return taken; },
    clearQueues() { jumpQueued = false; dashQueued = false; },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
