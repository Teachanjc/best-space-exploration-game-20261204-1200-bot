const keys = new Set();
const pressed = new Set();

export function initInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (!e.repeat) pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });
}

export function keyDown(k) {
  return keys.has(k);
}

export function keyPressed(k) {
  return pressed.has(k);
}

export function endFrameInput() {
  pressed.clear();
}

export function thrustVector() {
  let x = 0;
  let y = 0;
  if (keyDown('w') || keyDown('ArrowUp')) y -= 1;
  if (keyDown('s') || keyDown('ArrowDown')) y += 1;
  if (keyDown('a') || keyDown('ArrowLeft')) x -= 1;
  if (keyDown('d') || keyDown('ArrowRight')) x += 1;
  if (x !== 0 && y !== 0) {
    const m = Math.hypot(x, y);
    x /= m;
    y /= m;
  }
  return { x, y };
}

export function setKey(k, down) {
  if (down) keys.add(k);
  else keys.delete(k);
}
