// The materials of the sandbox: ids, behaviour flags, densities and colours.
// Density decides who sinks through whom: a heavier powder or liquid swaps
// down through a lighter liquid, oil (lighter than water) floats back up.
// Colours are four shades per material; a cell keeps one shade for its life,
// so piles and flows read as grain rather than flat colour.
export const EMPTY = 0;
export const WALL = 1;
export const SAND = 2;
export const WATER = 3;
export const OIL = 4;
export const FIRE = 5;
export const WOOD = 6;
export const STONE = 7;
export const LAVA = 8;
export const STEAM = 9;
export const ACID = 10;
export const POWDER = 11;

// Behaviour classes.
export const KIND_STATIC = 0; // never moves: wall, wood
export const KIND_POWDER = 1; // falls straight, then diagonally, then rests
export const KIND_LIQUID = 2; // falls, then flows sideways
export const KIND_GAS = 3; // rises against gravity, drifts sideways
export const KIND_FIRE = 4; // rises fast, short-lived, spreads

export const MATERIALS = {
  [EMPTY]: { name: 'Empty', kind: KIND_GAS, density: 0, flammable: 0, dissolve: 0 },
  [WALL]: { name: 'Wall', kind: KIND_STATIC, density: 99, flammable: 0, dissolve: 0 },
  [SAND]: { name: 'Sand', kind: KIND_POWDER, density: 2.0, flammable: 0, dissolve: 1 },
  [WATER]: { name: 'Water', kind: KIND_LIQUID, density: 1.0, flammable: 0, dissolve: 0, flow: 4 },
  [OIL]: { name: 'Oil', kind: KIND_LIQUID, density: 0.8, flammable: 0.9, dissolve: 0, flow: 3 },
  [FIRE]: { name: 'Fire', kind: KIND_FIRE, density: -1, flammable: 0, dissolve: 0 },
  [WOOD]: { name: 'Wood', kind: KIND_STATIC, density: 99, flammable: 0.35, dissolve: 1 },
  [STONE]: { name: 'Stone', kind: KIND_POWDER, density: 3.0, flammable: 0, dissolve: 1 },
  [LAVA]: { name: 'Lava', kind: KIND_LIQUID, density: 2.6, flammable: 0, dissolve: 0, flow: 1 },
  [STEAM]: { name: 'Steam', kind: KIND_GAS, density: -1, flammable: 0, dissolve: 0 },
  [ACID]: { name: 'Acid', kind: KIND_LIQUID, density: 1.1, flammable: 0, dissolve: 0, flow: 3 },
  [POWDER]: { name: 'Gunpowder', kind: KIND_POWDER, density: 1.8, flammable: 1, dissolve: 0 },
};

// How likely fire is to catch this material when it touches it, per step.
export const IGNITE_CHANCE = {
  [WOOD]: 0.04,
  [OIL]: 0.25,
  [POWDER]: 1,
};

// The toolbar order, with a keyboard shortcut and a swatch colour each.
export const TOOLBAR = [
  { id: SAND, key: '1', label: 'Sand', swatch: '#e0b96a' },
  { id: WATER, key: '2', label: 'Water', swatch: '#3f8cff' },
  { id: OIL, key: '3', label: 'Oil', swatch: '#8a6d2f' },
  { id: WOOD, key: '4', label: 'Wood', swatch: '#9a6b3f' },
  { id: STONE, key: '5', label: 'Stone', swatch: '#8d8d94' },
  { id: WALL, key: '6', label: 'Wall', swatch: '#565660' },
  { id: FIRE, key: '7', label: 'Fire', swatch: '#ff7a1a' },
  { id: LAVA, key: '8', label: 'Lava', swatch: '#ff4d00' },
  { id: ACID, key: '9', label: 'Acid', swatch: '#7ee081' },
  { id: POWDER, key: '0', label: 'Gunpowder', swatch: '#3a3a40' },
  { id: EMPTY, key: 'e', label: 'Eraser', swatch: '#ffffff' },
];

// Base colours [r, g, b] per material; the renderer shades each by the cell's
// stored shade (0..3) and, for fire and lava, by how hot it still is.
export const PALETTE = {
  [WALL]: [[86, 86, 96], [76, 76, 86], [96, 96, 106], [70, 70, 80]],
  [SAND]: [[224, 185, 106], [214, 172, 92], [234, 198, 122], [204, 162, 84]],
  [WATER]: [[63, 140, 255], [52, 128, 245], [74, 152, 255], [44, 118, 235]],
  [OIL]: [[138, 109, 47], [126, 99, 40], [150, 120, 56], [116, 90, 36]],
  [FIRE]: [[255, 122, 26], [255, 160, 40], [255, 90, 10], [255, 200, 80]],
  [WOOD]: [[154, 107, 63], [142, 98, 56], [166, 118, 72], [132, 90, 52]],
  [STONE]: [[141, 141, 148], [130, 130, 138], [152, 152, 160], [120, 120, 128]],
  [LAVA]: [[255, 77, 0], [240, 60, 0], [255, 110, 20], [220, 48, 0]],
  [STEAM]: [[220, 225, 235], [210, 216, 228], [230, 234, 242], [200, 206, 220]],
  [ACID]: [[126, 224, 129], [112, 210, 116], [140, 236, 142], [100, 198, 104]],
  [POWDER]: [[58, 58, 64], [50, 50, 56], [66, 66, 72], [44, 44, 50]],
};
