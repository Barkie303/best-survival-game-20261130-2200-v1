// Emberfall Vale — keyboard and mouse input, gathered into one frame of
// intent: a move direction plus edge-triggered actions. main.js polls it.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    mx: 0,
    my: 0,
    swing: false,
    eat: false,
    fire: false,
    wall: false,
    // Mouse aim in canvas pixels, for the click-to-swing attack.
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    pressed: new Set(),
  };
  const codeOf = (e) => e.code;

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) input.pressed.add(e.code);
    keys.add(e.code);
  }
  function onKeyUp(e) {
    keys.delete(e.code);
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  }
  function onMouseDown(e) {
    onMouseMove(e);
    input.mouseDown = true;
    input.pressed.add('Mouse');
  }
  function onMouseUp() {
    input.mouseDown = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  /** Read this frame's intent and clear the edge-triggered actions. */
  input.poll = () => {
    const left = keys.has('KeyA') || keys.has('ArrowLeft');
    const right = keys.has('KeyD') || keys.has('ArrowRight');
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    input.mx = (right ? 1 : 0) - (left ? 1 : 0);
    input.my = (down ? 1 : 0) - (up ? 1 : 0);
    input.swing = input.pressed.has('Space') || input.pressed.has('Mouse');
    input.eat = input.pressed.has('KeyF');
    input.fire = input.pressed.has('KeyB');
    input.wall = input.pressed.has('KeyN');
    // A copy of this frame's fresh presses, for screen changes (start, restart).
    input.justPressed = new Set(input.pressed);
    input.pressed.clear();
    return input;
  };
  input.anyKey = () => input.pressed.size > 0;
  input.consumeAnyKey = () => {
    const had = input.pressed.size > 0;
    input.pressed.clear();
    return had;
  };
  return input;
}
