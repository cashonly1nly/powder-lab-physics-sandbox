// Pointer and keyboard input: painting on the canvas with the selected
// material, brush size on the wheel, material shortcuts on the keyboard.
import { CELL, GRID_H, GRID_W } from './sim.js';
import { EMPTY } from './materials.js';

/**
 * Wire the canvas to the game state. `state` carries the simulation, the
 * selected material and brush radius, and a paused flag; the callbacks let
 * main.js react (hiding the title screen on first paint, counting strokes).
 */
export function bindInput(canvas, state, hooks = {}) {
  let painting = false;
  let lastX = null;
  let lastY = null;

  function toGrid(event) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * GRID_W);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * GRID_H);
    return { x, y };
  }

  function paintAt(x, y) {
    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return;
    state.sim.paint(x, y, state.brush, state.material);
    if (hooks.onPaint) hooks.onPaint();
  }

  function strokeTo(x, y) {
    if (lastX === null) {
      paintAt(x, y);
    } else {
      // Fill the gaps between pointer events so fast strokes stay solid.
      const steps = Math.max(Math.abs(x - lastX), Math.abs(y - lastY), 1);
      for (let s = 0; s <= steps; s += 1) {
        paintAt(Math.round(lastX + ((x - lastX) * s) / steps), Math.round(lastY + ((y - lastY) * s) / steps));
      }
    }
    lastX = x;
    lastY = y;
    state.cursor = { x, y };
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    painting = true;
    const { x, y } = toGrid(event);
    strokeTo(x, y);
    if (hooks.onFirstInteract) hooks.onFirstInteract();
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toGrid(event);
    state.cursor = { x, y };
    if (painting) strokeTo(x, y);
  });
  function endStroke(event) {
    painting = false;
    lastX = null;
    lastY = null;
    if (event) state.cursor = toGrid(event);
  }
  canvas.addEventListener('pointerup', endStroke);
  canvas.addEventListener('pointercancel', endStroke);
  canvas.addEventListener('pointerleave', () => {
    state.cursor = { x: null, y: null };
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const next = state.brush + (event.deltaY < 0 ? 1 : -1);
    state.brush = Math.min(12, Math.max(1, next));
    if (hooks.onBrush) hooks.onBrush(state.brush);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'SELECT')) return;
    const key = event.key.toLowerCase();
    const tool = state.tools.find((t) => t.key === key);
    if (tool) {
      state.material = tool.id;
      if (hooks.onTool) hooks.onTool(tool.id);
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      state.paused = !state.paused;
      if (hooks.onPause) hooks.onPause(state.paused);
    } else if (key === 'c') {
      state.sim.clear();
      if (hooks.onClear) hooks.onClear();
    } else if (key === '[') {
      state.brush = Math.max(1, state.brush - 1);
      if (hooks.onBrush) hooks.onBrush(state.brush);
    } else if (key === ']') {
      state.brush = Math.min(12, state.brush + 1);
      if (hooks.onBrush) hooks.onBrush(state.brush);
    }
  });
}
