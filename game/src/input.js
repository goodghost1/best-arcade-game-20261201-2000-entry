// Keyboard + mouse input. The ship follows the mouse when it moves and
// answers WASD / arrow keys too; Space or a held mouse button fires.
export function newInput() {
  return {
    left: false, right: false, up: false, down: false,
    firing: false, mouseDown: false, mouseActive: false,
    mouseX: 640, mouseY: 400, pressedEnter: false, pressedAny: false,
  };
}

export function attachInput(input, canvas) {
  const keys = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  };
  window.addEventListener('keydown', (e) => {
    if (keys[e.code] !== undefined) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.firing = true; e.preventDefault(); }
    if (e.code === 'Enter') input.pressedEnter = true;
    input.pressedAny = true;
  });
  window.addEventListener('keyup', (e) => {
    if (keys[e.code] !== undefined) input[keys[e.code]] = false;
    if (e.code === 'Space') input.firing = false;
  });
  const track = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseActive = true;
  };
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (e) => { track(e); input.mouseDown = true; input.pressedAny = true; });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}
