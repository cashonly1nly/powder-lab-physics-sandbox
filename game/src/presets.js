// Ready-made scenes: each one paints a starting arrangement into a fresh
// simulation — a volcano, a waterfall, a campfire, a tower wired to blow —
// so a new player sees the physics doing something within seconds, and the
// screenshot scenes stage from these same builders.
import { GRID_H, GRID_W } from './sim.js';
import { ACID, EMPTY, FIRE, LAVA, OIL, POWDER, SAND, STONE, WALL, WATER, WOOD } from './materials.js';

function ground(sim, top, material = SAND) {
  for (let y = top; y < GRID_H; y += 1) {
    for (let x = 0; x < GRID_W; x += 1) {
      if (y === top && ((x * 7 + y * 13) % 5 === 0)) continue; // uneven top edge
      sim.set(x, y, material);
    }
  }
}

function pool(sim, x0, x1, yTop, yBottom, material = WATER) {
  for (let y = yTop; y <= yBottom; y += 1) {
    for (let x = x0; x <= x1; x += 1) sim.set(x, y, material);
  }
}

export const PRESETS = {
  volcano(sim) {
    ground(sim, 132, STONE);
    // A cone: two slopes meeting at the vent.
    for (let y = 78; y < 132; y += 1) {
      const half = Math.round((132 - y) * 0.55);
      for (let x = 120 - half; x <= 120 + half; x += 1) sim.set(x, y, STONE);
    }
    sim.fillRect(116, 74, 9, 6, LAVA);
    sim.fillRect(114, 80, 13, 4, LAVA);
    pool(sim, 30, 70, 138, 144, WATER);
    pool(sim, 170, 210, 138, 144, WATER);
  },

  waterfall(sim) {
    ground(sim, 138);
    // Cliffs left and right, a stone shelf at the top, water pouring off it.
    // Cliffs and shelf are wall (static) so the structure stands; loose
    // stone would fall the moment the scene starts.
    sim.fillRect(0, 60, 52, 78, WALL);
    sim.fillRect(188, 60, 52, 78, WALL);
    sim.fillRect(52, 108, 136, 6, WALL);
    sim.fillRect(52, 40, 10, 68, WALL);
    sim.fillRect(178, 40, 10, 68, WALL);
    pool(sim, 56, 184, 8, 39, WATER);
    pool(sim, 60, 180, 124, 137, WATER);
    // A wooden hut on the right cliff for the water to wash around.
    sim.fillRect(196, 44, 30, 4, WOOD);
    sim.fillRect(196, 44, 4, 16, WOOD);
    sim.fillRect(222, 44, 4, 16, WOOD);
  },

  campfire(sim) {
    ground(sim, 136);
    // A ring of stones, crossed logs, fire on top, oil barrel beside it.
    sim.fillRect(96, 132, 8, 4, STONE);
    sim.fillRect(136, 132, 8, 4, STONE);
    sim.line(104, 130, 136, 126, WOOD, 2);
    sim.line(136, 130, 104, 126, WOOD, 2);
    sim.line(106, 128, 134, 124, WOOD, 2);
    sim.fillRect(112, 118, 16, 6, FIRE);
    sim.fillRect(148, 128, 10, 8, WOOD);
    pool(sim, 150, 156, 120, 127, OIL);
    pool(sim, 20, 60, 140, 144, WATER);
  },

  demolition(sim) {
    ground(sim, 138);
    // A wooden tower with stone floors: each stone slab rests on wood legs
    // that reach the slab (or the ground) below it, so it stands until the
    // blast takes the legs out — then the floors come down.
    for (let floor = 0; floor < 5; floor += 1) {
      const y = 132 - floor * 14;
      sim.fillRect(96, y, 48, 4, STONE);
      if (floor === 0) {
        sim.fillRect(98, 136, 4, 2, WOOD);
        sim.fillRect(138, 136, 4, 2, WOOD);
      } else {
        sim.fillRect(98, y + 4, 4, 10, WOOD);
        sim.fillRect(138, y + 4, 4, 10, WOOD);
      }
    }
    sim.fillRect(96, 72, 48, 4, WOOD);
    // A powder pile at the tower's foot and a fuse along the ground to it.
    // The fuse runs on a wall shelf, not on the sand: with gravity flipped
    // the rising sand would swallow a flame sitting on the ground before it
    // could catch. The lit end is a small powder block with a flame at its
    // centre, hemmed in by powder on every side, so whichever way gravity
    // points, a grain stays beside the flame and the fuse catches.
    sim.fillRect(56, 137, 36, 2, WALL);
    sim.fillRect(88, 130, 16, 8, POWDER);
    sim.fillRect(59, 135, 3, 2, POWDER);
    sim.line(60, 136, 88, 136, POWDER, 1);
    sim.set(60, 136, FIRE);
    pool(sim, 170, 210, 140, 144, WATER);
  },

  rain(sim) {
    ground(sim, 138);
    // A storm: rain already falling, a wooden shelter, a powder keg.
    for (let x = 0; x < GRID_W; x += 3) {
      const y = 4 + ((x * 37) % 40);
      sim.paint(x, y, 1, WATER);
    }
    sim.fillRect(150, 110, 60, 4, WOOD);
    sim.fillRect(152, 110, 4, 28, WOOD);
    sim.fillRect(204, 110, 4, 28, WOOD);
    sim.fillRect(60, 130, 14, 8, WOOD);
    sim.fillRect(62, 122, 10, 8, POWDER);
    pool(sim, 20, 90, 142, 144, WATER);
  },

  playground(sim) {
    // A little of everything, for the title screen and the first play: sand
    // dunes, a pond, an oil slick, a campfire and a powder trail.
    ground(sim, 136);
    pool(sim, 24, 78, 140, 144, WATER);
    pool(sim, 150, 186, 140, 144, OIL);
    sim.line(100, 134, 128, 130, WOOD, 2);
    sim.line(128, 134, 100, 130, WOOD, 2);
    sim.fillRect(108, 122, 12, 6, FIRE);
    sim.line(190, 138, 226, 138, POWDER, 1);
    sim.set(228, 136, FIRE);
    sim.fillRect(30, 120, 16, 4, STONE);
    sim.fillRect(60, 126, 10, 4, STONE);
  },

  empty(sim) {
    ground(sim, 142);
  },
};

export const PRESET_ORDER = ['volcano', 'waterfall', 'campfire', 'demolition', 'rain', 'playground'];
export const PRESET_LABELS = {
  volcano: 'Volcano',
  waterfall: 'Waterfall',
  campfire: 'Campfire',
  demolition: 'Demolition',
  rain: 'Rainstorm',
  playground: 'Playground',
};
