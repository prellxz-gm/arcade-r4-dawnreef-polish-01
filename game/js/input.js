// Dawnreef Ember — Polished: keyboard and mouse input.
// One job: turn key/mouse events into a plain input state for world.js.

export function createInput() {
  return {
    left: false, right: false, up: false, down: false,
    dashPressed: false, divePressed: false, restartPressed: false,
    mouseX: 0, mouseY: 0, mouseActive: false,
  };
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) {
      input[KEYMAP[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') { input.dashPressed = true; e.preventDefault(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { input.divePressed = true; }
    if (e.code === 'KeyR') { input.restartPressed = true; }
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
  });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    input.mouseActive = true;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.dashPressed = true;
    if (e.button === 2) input.divePressed = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
    input.mouseActive = false;
  });
}

/** Edge-triggered presses are consumed once per frame by the game loop. */
export function consumePresses(input) {
  const pressed = {
    dash: input.dashPressed,
    dive: input.divePressed,
    restart: input.restartPressed,
  };
  input.dashPressed = false;
  input.divePressed = false;
  input.restartPressed = false;
  return pressed;
}
