// Keyboard + mouse controls. W/S throttle, arrows or A/D steer, hold mouse to steer.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { down: false, x: 0, y: 0 };
  addEventListener('keydown', e => { keys.add(e.code); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('mousedown', e => { mouse.down = true; mouse.x = e.offsetX; mouse.y = e.offsetY; });
  addEventListener('mouseup', () => mouse.down = false);
  canvas.addEventListener('mousemove', e => { mouse.x = e.offsetX; mouse.y = e.offsetY; });
  const has = (...c) => c.some(k => keys.has(k));
  const clamp = v => Math.max(-1, Math.min(1, v));
  return {
    keys,
    read() {
      let roll = (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0);
      let pitch = (has('ArrowDown') ? 1 : 0) - (has('ArrowUp') ? 1 : 0);
      const throttle = (has('KeyW', 'ShiftLeft', 'ShiftRight') ? 1 : 0) - (has('KeyS', 'ControlLeft') ? 1 : 0);
      if (mouse.down) {
        roll = clamp((mouse.x / canvas.width - 0.5) * 2.4);
        pitch = clamp((0.5 - mouse.y / canvas.height) * 2.2);
      }
      return { roll, pitch, throttle };
    },
    pressed(code) { const v = keys.has(code); if (v) keys.delete(code); return v; },
  };
}
