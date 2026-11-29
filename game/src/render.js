// Renders the simulation grid to a canvas: one pixel per cell, drawn through an
// offscreen canvas at grid resolution and scaled up with smoothing off, so the
// grains stay crisp. Fire and lava flicker with the frame, steam is drawn
// translucent, and the brush cursor is drawn as an outline on the main canvas.
import { CELL, GRID_H, GRID_W } from './sim.js';
import { EMPTY, FIRE, LAVA, PALETTE, STEAM } from './materials.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = GRID_W * CELL;
    this.canvas.height = GRID_H * CELL;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.off = document.createElement('canvas');
    this.off.width = GRID_W;
    this.off.height = GRID_H;
    this.offCtx = this.off.getContext('2d');
    this.image = this.offCtx.createImageData(GRID_W, GRID_H);
  }

  /** A cheap deterministic flicker: same cell, same frame, same brightness. */
  flicker(x, y, frame) {
    const h = (x * 374761393 + y * 668265263 + frame * 974634211) >>> 0;
    return ((h ^ (h >>> 13)) % 100) / 100;
  }

  draw(sim) {
    const data = this.image.data;
    const { type, life, shade } = sim;
    const frame = sim.frame;
    for (let y = 0; y < GRID_H; y += 1) {
      for (let x = 0; x < GRID_W; x += 1) {
        const i = y * GRID_W + x;
        const material = type[i];
        const p = i * 4;
        if (material === EMPTY) {
          data[p] = 16;
          data[p + 1] = 18;
          data[p + 2] = 26;
          data[p + 3] = 255;
          continue;
        }
        const shades = PALETTE[material];
        const base = shades[shade[i] % shades.length];
        let r = base[0];
        let g = base[1];
        let b = base[2];
        if (material === FIRE) {
          // Younger fire burns brighter; the whole flame shimmers.
          const f = this.flicker(x, y, frame);
          const heat = 0.55 + 0.45 * Math.min(1, life[i] / 26) + (f - 0.5) * 0.35;
          r = Math.min(255, Math.round(r * heat + 60 * heat));
          g = Math.round(g * heat);
          b = Math.round(b * heat * 0.7);
        } else if (material === LAVA) {
          const f = this.flicker(x, y, frame >> 1);
          const heat = 0.85 + (f - 0.5) * 0.3;
          r = Math.min(255, Math.round(r * heat));
          g = Math.round(g * heat);
          b = Math.round(b * heat);
        } else if (material === STEAM) {
          const a = 0.35 + 0.4 * Math.min(1, life[i] / 110);
          data[p] = r;
          data[p + 1] = g;
          data[p + 2] = b;
          data[p + 3] = Math.round(255 * a);
          continue;
        }
        data[p] = r;
        data[p + 1] = g;
        data[p + 2] = b;
        data[p + 3] = 255;
      }
    }
    this.offCtx.putImageData(this.image, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(this.off, 0, 0, this.canvas.width, this.canvas.height);
  }

  /** Outline the brush disc at the pointer's grid position. */
  drawCursor(gridX, gridY, radius, color) {
    if (gridX === null || gridY === null) return;
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(gridX * CELL + CELL / 2, gridY * CELL + CELL / 2, radius * CELL, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gridX * CELL + CELL / 2, gridY * CELL + CELL / 2, radius * CELL + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}
