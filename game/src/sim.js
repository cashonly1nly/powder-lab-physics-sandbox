// The falling-sand simulation: a grid of cells, each one material, a shade and
// a lifetime, stepped at a fixed rate. Gravity has a direction (down, up, left
// or right) and a strength, plus wind; fire, lava, acid, steam and gunpowder
// react with their neighbours. All randomness comes from the seeded RNG, so a
// scene staged from a seed always plays out the same way.
import { makeRng, randInt } from './random.js';
import {
  ACID, EMPTY, FIRE, IGNITE_CHANCE, KIND_FIRE, KIND_GAS, KIND_LIQUID,
  KIND_POWDER, KIND_STATIC, LAVA, MATERIALS, OIL, POWDER, SAND, STEAM,
  STONE, WALL, WATER, WOOD,
} from './materials.js';

export const GRID_W = 240;
export const GRID_H = 150;
export const CELL = 4;

const FIRE_LIFE = 26;
const STEAM_LIFE = 110;
const EXPLODE_RADIUS = 11;

export class Sim {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.type = new Uint8Array(GRID_W * GRID_H);
    this.life = new Uint8Array(GRID_W * GRID_H);
    this.shade = new Uint8Array(GRID_W * GRID_H);
    this.stamp = new Uint32Array(GRID_W * GRID_H);
    this.frame = 0;
    this.gravity = { x: 0, y: 1 }; // down by default
    this.gravityStrength = 1;
    this.wind = 0; // -1..1, positive blows toward +x when gravity is down
    this.explosions = 0;
    this.particles = 0;
  }

  idx(x, y) {
    return y * GRID_W + x;
  }

  inBounds(x, y) {
    return x >= 0 && x < GRID_W && y >= 0 && y < GRID_H;
  }

  get(x, y) {
    return this.inBounds(x, y) ? this.type[this.idx(x, y)] : WALL;
  }

  /** Place a cell, giving fire and steam a lifetime and every cell a shade. */
  set(x, y, material) {
    if (!this.inBounds(x, y)) return;
    const i = this.idx(x, y);
    this.type[i] = material;
    this.shade[i] = randInt(this.rng, 4);
    this.life[i] = material === FIRE ? FIRE_LIFE + randInt(this.rng, 14)
      : material === STEAM ? STEAM_LIFE + randInt(this.rng, 40) : 0;
    this.stamp[i] = this.frame;
  }

  clear() {
    this.type.fill(EMPTY);
    this.life.fill(0);
    this.shade.fill(0);
    this.particles = 0;
  }

  countParticles() {
    let n = 0;
    for (let i = 0; i < this.type.length; i += 1) if (this.type[i] !== EMPTY) n += 1;
    this.particles = n;
    return n;
  }

  /** Paint a disc of `material` centred on grid cell (cx, cy). */
  paint(cx, cy, radius, material) {
    const r = Math.max(1, Math.round(radius));
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (!this.inBounds(x, y)) continue;
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy > r * r + r * 0.5) continue;
        const i = this.idx(x, y);
        if (material === EMPTY) {
          if (this.type[i] !== WALL) this.set(x, y, EMPTY);
        } else if (this.type[i] === EMPTY || material === FIRE) {
          this.set(x, y, material);
        }
      }
    }
  }

  /** Fill a rectangle of cells with a material (used by presets). */
  fillRect(x0, y0, w, h, material) {
    for (let y = y0; y < y0 + h; y += 1) {
      for (let x = x0; x < x0 + w; x += 1) {
        if (this.inBounds(x, y)) this.set(x, y, material);
      }
    }
  }

  /** A straight line of cells, for walls, wood beams and powder fuses. */
  line(x0, y0, x1, y1, material, width = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let s = 0; s <= steps; s += 1) {
      const x = Math.round(x0 + ((x1 - x0) * s) / steps);
      const y = Math.round(y0 + ((y1 - y0) * s) / steps);
      this.paint(x, y, width, material);
    }
  }

  // ---- movement ----

  /** Swap two cells, keeping shade and life with the material. */
  swap(i, j) {
    const t = this.type[i]; this.type[i] = this.type[j]; this.type[j] = t;
    const l = this.life[i]; this.life[i] = this.life[j]; this.life[j] = l;
    const s = this.shade[i]; this.shade[i] = this.shade[j]; this.shade[j] = s;
    this.stamp[i] = this.frame;
    this.stamp[j] = this.frame;
  }

  /** Try to move the cell at (x, y) one step along (dx, dy): into an empty cell,
   *  or by swapping with a lighter liquid or gas it can sink through. */
  tryMove(x, y, dx, dy) {
    const nx = x + dx;
    const ny = y + dy;
    if (!this.inBounds(nx, ny)) return false;
    const i = this.idx(x, y);
    const j = this.idx(nx, ny);
    const me = this.type[i];
    const other = this.type[j];
    if (other === EMPTY) {
      this.swap(i, j);
      return true;
    }
    const myDensity = MATERIALS[me].density;
    const otherKind = MATERIALS[other].kind;
    if ((otherKind === KIND_LIQUID || otherKind === KIND_GAS || otherKind === KIND_FIRE)
      && MATERIALS[other].density < myDensity) {
      this.swap(i, j);
      return true;
    }
    return false;
  }

  /** The two diagonal neighbours in the fall direction, in random order. */
  fallDiagonals(gx, gy) {
    // Perpendicular axis: for vertical gravity the diagonals step sideways.
    const px = -gy;
    const py = gx;
    const first = this.rng() < 0.5 ? 1 : -1;
    return [
      [gx + px * first, gy + py * first],
      [gx - px * first, gy - py * first],
    ];
  }

  /** One movement attempt for a falling (powder / liquid) cell. */
  fallStep(x, y, flow) {
    const { x: gx, y: gy } = this.gravity;
    const [d1, d2] = this.fallDiagonals(gx, gy);
    if (this.tryMove(x, y, gx, gy)) return true;
    if (this.tryMove(x, y, d1[0], d1[1])) return true;
    if (this.tryMove(x, y, d2[0], d2[1])) return true;
    if (flow > 0) {
      // Liquids spread sideways along the floor: walk up to `flow` cells.
      const px = -gy;
      const py = gx;
      const dir = this.rng() < 0.5 ? 1 : -1;
      let cx = x;
      let cy = y;
      for (let s = 0; s < flow; s += 1) {
        const nx = cx + px * dir;
        const ny = cy + py * dir;
        if (!this.inBounds(nx, ny) || this.type[this.idx(nx, ny)] !== EMPTY) break;
        cx = nx;
        cy = ny;
      }
      if (cx !== x || cy !== y) {
        this.swap(this.idx(x, y), this.idx(cx, cy));
        return true;
      }
    }
    return false;
  }

  /** One movement attempt for a rising (gas / fire) cell. */
  riseStep(x, y) {
    const { x: gx, y: gy } = this.gravity;
    const rx = -gx;
    const ry = -gy;
    const [d1, d2] = this.fallDiagonals(rx, ry);
    if (this.tryMove(x, y, rx, ry)) return true;
    if (this.tryMove(x, y, d1[0], d1[1])) return true;
    if (this.tryMove(x, y, d2[0], d2[1])) return true;
    const px = -gy;
    const py = gx;
    if (this.tryMove(x, y, px, py)) return true;
    if (this.tryMove(x, y, -px, -py)) return true;
    return false;
  }

  /** Wind nudges a loose cell one cell sideways. */
  windStep(x, y) {
    if (this.wind === 0) return;
    if (this.rng() > Math.abs(this.wind) * 0.35) return;
    const { x: gx, y: gy } = this.gravity;
    // Wind blows across the fall direction.
    const dir = this.wind > 0 ? 1 : -1;
    const px = -gy * dir;
    const py = gx * dir;
    this.tryMove(x, y, px, py);
  }

  /** Move every cell once, scanning from the gravity-heavy end so a cell that
   *  just moved is not moved again in the same pass. */
  movePass() {
    const { x: gx, y: gy } = this.gravity;
    const xFrom = gx > 0 ? GRID_W - 1 : 0;
    const xTo = gx > 0 ? -1 : GRID_W;
    const xStep = gx > 0 ? -1 : 1;
    const yFrom = gy > 0 ? GRID_H - 1 : 0;
    const yTo = gy > 0 ? -1 : GRID_H;
    const yStep = gy > 0 ? -1 : 1;
    // Scan along the gravity axis in the outer loop.
    const vertical = gy !== 0;
    const outerFrom = vertical ? yFrom : xFrom;
    const outerTo = vertical ? yTo : xTo;
    const outerStep = vertical ? yStep : xStep;
    const innerFrom = vertical ? 0 : 0;
    const innerTo = vertical ? GRID_W : GRID_H;
    for (let o = outerFrom; o !== outerTo; o += outerStep) {
      const flip = (this.frame + o) % 2 === 0;
      for (let n = innerFrom; n < innerTo; n += 1) {
        const x = vertical ? (flip ? GRID_W - 1 - n : n) : o;
        const y = vertical ? o : (flip ? GRID_H - 1 - n : n);
        const i = this.idx(x, y);
        if (this.stamp[i] === this.frame) continue;
        const material = this.type[i];
        if (material === EMPTY) continue;
        const kind = MATERIALS[material].kind;
        if (kind === KIND_STATIC) continue;
        if (kind === KIND_POWDER || kind === KIND_LIQUID) {
          // Lava is thick: it only moves on alternate frames.
          if (material === LAVA && (this.frame + i) % 2 === 0) continue;
          // Oil floats: if water sits above it (against gravity), swap up.
          if (material === OIL) {
            const ax = x - gx;
            const ay = y - gy;
            if (this.inBounds(ax, ay) && this.type[this.idx(ax, ay)] === WATER) {
              this.swap(i, this.idx(ax, ay));
              continue;
            }
          }
          this.fallStep(x, y, MATERIALS[material].flow ?? 0);
          this.windStep(x, y);
        } else if (kind === KIND_GAS || kind === KIND_FIRE) {
          this.riseStep(x, y);
          this.windStep(x, y);
        }
        this.stamp[i] = this.frame;
      }
    }
  }

  // ---- reactions ----

  forEachNeighbour(x, y, fn) {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (this.inBounds(nx, ny)) fn(nx, ny, this.idx(nx, ny));
      }
    }
  }

  ignite(x, y) {
    const i = this.idx(x, y);
    if (this.type[i] === POWDER) {
      this.explode(x, y);
      return;
    }
    this.set(x, y, FIRE);
  }

  /** Gunpowder going off: a disc of fire and steam, a hollow centre, and a
   *  chain through any powder the blast touches. */
  explode(cx, cy) {
    this.explosions += 1;
    const r = EXPLODE_RADIUS + randInt(this.rng, 4);
    for (let y = cy - r; y <= cy + r; y += 1) {
      for (let x = cx - r; x <= cx + r; x += 1) {
        if (!this.inBounds(x, y)) continue;
        const dx = x - cx;
        const dy = y - cy;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > r) continue;
        const i = this.idx(x, y);
        const material = this.type[i];
        if (material === WALL) continue;
        if (d < r * 0.3) {
          this.set(x, y, EMPTY);
        } else if (material === POWDER && (x !== cx || y !== cy)) {
          this.set(x, y, FIRE);
        } else if (this.rng() < 0.55) {
          this.set(x, y, FIRE);
        } else if (this.rng() < 0.5) {
          this.set(x, y, STEAM);
        } else {
          this.set(x, y, EMPTY);
        }
      }
    }
  }

  reactPass() {
    for (let y = 0; y < GRID_H; y += 1) {
      for (let x = 0; x < GRID_W; x += 1) {
        const i = this.idx(x, y);
        const material = this.type[i];
        if (material === EMPTY || material === WALL) continue;
        if (material === FIRE) {
          this.life[i] -= 1;
          if (this.life[i] <= 0) {
            this.set(x, y, this.rng() < 0.06 ? STEAM : EMPTY);
            continue;
          }
          let quenched = false;
          this.forEachNeighbour(x, y, (nx, ny, j) => {
            const n = this.type[j];
            if (n === WATER) {
              quenched = true;
              if (this.rng() < 0.3) this.set(nx, ny, STEAM);
            } else if (IGNITE_CHANCE[n] !== undefined && this.rng() < IGNITE_CHANCE[n]) {
              this.ignite(nx, ny);
            }
          });
          if (quenched) this.set(x, y, STEAM);
        } else if (material === LAVA) {
          this.forEachNeighbour(x, y, (nx, ny, j) => {
            const n = this.type[j];
            if (n === WATER) {
              this.set(nx, ny, STEAM);
              this.set(x, y, STONE);
            } else if (IGNITE_CHANCE[n] !== undefined && this.rng() < IGNITE_CHANCE[n] * 0.4) {
              this.ignite(nx, ny);
            }
          });
        } else if (material === WATER) {
          this.forEachNeighbour(x, y, (nx, ny, j) => {
            if (this.type[j] === LAVA) {
              this.set(x, y, STEAM);
              this.set(nx, ny, STONE);
            }
          });
        } else if (material === STEAM) {
          this.life[i] -= 1;
          if (this.life[i] <= 0) {
            this.set(x, y, this.rng() < 0.45 ? WATER : EMPTY);
          }
        } else if (material === ACID) {
          this.forEachNeighbour(x, y, (nx, ny, j) => {
            const n = this.type[j];
            if (MATERIALS[n].dissolve === 1 && this.rng() < 0.012) {
              this.set(nx, ny, EMPTY);
              if (this.rng() < 0.3) this.set(x, y, EMPTY);
            }
          });
        } else if (material === POWDER) {
          let hot = false;
          this.forEachNeighbour(x, y, (nx, ny, j) => {
            if (this.type[j] === FIRE || this.type[j] === LAVA) hot = true;
          });
          if (hot) this.explode(x, y);
        }
      }
    }
  }

  /** Advance the world one tick. Gravity strength sets how many movement
   *  passes run; reactions always run once. */
  step() {
    this.frame += 1;
    const s = this.gravityStrength;
    const passes = s <= 0 ? 0 : s < 0.4 ? (this.frame % 3 === 0 ? 1 : 0) : s < 0.8 ? (this.frame % 2 === 0 ? 1 : 0) : s > 1.4 ? 2 : 1;
    for (let p = 0; p < passes; p += 1) this.movePass();
    this.reactPass();
  }

  /** Run `n` ticks without drawing, for staging screenshot scenes. */
  runSteps(n) {
    for (let i = 0; i < n; i += 1) this.step();
  }
}
