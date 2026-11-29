// Powder Lab: wires the simulation, renderer, toolbar and presets together
// and runs the game loop. A normal visit opens on the title screen over a
// live playground scene; ?shot=<name>&seed=<n> instead stages a fixed scene
// for a screenshot and reports readiness through window.__shotReady.
import { Sim, GRID_W, GRID_H } from './sim.js';
import { Renderer } from './render.js';
import { TOOLBAR, MATERIALS, SAND, EMPTY } from './materials.js';
import { PRESETS, PRESET_ORDER, PRESET_LABELS } from './presets.js';
import { stageShot } from './shots.js';
import { bindInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const sim = new Sim(seed);
const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);

const state = {
  sim,
  material: SAND,
  brush: 4,
  paused: false,
  cursor: { x: null, y: null },
  tools: TOOLBAR,
};

const $ = (id) => document.getElementById(id);

// ---- toolbar: one button per material, with its key and swatch ----
const toolsEl = $('tools');
for (const tool of TOOLBAR) {
  const button = document.createElement('button');
  button.className = 'tool';
  button.dataset.material = String(tool.id);
  button.innerHTML = `<span class="swatch" style="background:${tool.swatch}"></span>${tool.label}<kbd>${tool.key}</kbd>`;
  button.title = `${tool.label} (key ${tool.key})`;
  button.addEventListener('click', () => selectTool(tool.id));
  toolsEl.appendChild(button);
}

function selectTool(id) {
  state.material = id;
  for (const button of toolsEl.querySelectorAll('.tool')) {
    button.classList.toggle('active', Number(button.dataset.material) === id);
  }
  $('material-name').textContent = MATERIALS[id].name;
}

function refreshBrushLabel() {
  $('brush-value').textContent = state.brush;
  $('brush-size').value = String(state.brush);
}

bindInput(canvas, state, {
  onTool: (id) => selectTool(id),
  onBrush: () => refreshBrushLabel(),
  onPause: (paused) => setPaused(paused),
  onClear: () => { /* stats update on the next frame */ },
  onFirstInteract: () => hideTitle(),
});

$('brush-size').addEventListener('input', (event) => {
  state.brush = Number(event.target.value);
  refreshBrushLabel();
});

// ---- gravity: direction buttons and strength slider ----
const gravityButtons = document.querySelectorAll('[data-gravity]');
function setGravity(dir) {
  const dirs = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
  const [x, y] = dirs[dir];
  sim.gravity = { x, y };
  for (const button of gravityButtons) {
    button.classList.toggle('active', button.dataset.gravity === dir);
  }
}
for (const button of gravityButtons) {
  button.addEventListener('click', () => setGravity(button.dataset.gravity));
}
$('gravity-strength').addEventListener('input', (event) => {
  sim.gravityStrength = Number(event.target.value);
  $('gravity-value').textContent = `${sim.gravityStrength.toFixed(1)}×`;
});
$('wind').addEventListener('input', (event) => {
  sim.wind = Number(event.target.value);
  $('wind-value').textContent = sim.wind === 0 ? 'calm' : sim.wind > 0 ? `→ ${sim.wind.toFixed(1)}` : `← ${Math.abs(sim.wind).toFixed(1)}`;
});

// ---- pause, clear, presets ----
function setPaused(paused) {
  state.paused = paused;
  $('pause').textContent = paused ? '▶ Resume' : '⏸ Pause';
  $('pause').classList.toggle('active', paused);
}
$('pause').addEventListener('click', () => setPaused(!state.paused));
$('clear').addEventListener('click', () => sim.clear());

const presetsEl = $('presets');
for (const name of PRESET_ORDER) {
  const button = document.createElement('button');
  button.className = 'preset';
  button.textContent = PRESET_LABELS[name];
  button.addEventListener('click', () => {
    sim.clear();
    PRESETS[name](sim);
    hideTitle();
  });
  presetsEl.appendChild(button);
}

// ---- title screen ----
function hideTitle() {
  $('title').classList.add('hidden');
  $('hint').classList.remove('hidden');
}
$('start').addEventListener('click', hideTitle);
$('title').addEventListener('click', (event) => {
  if (event.target.id === 'title') hideTitle();
});

// ---- game loop: fixed simulation ticks, render every frame ----
let last = performance.now();
let acc = 0;
let frames = 0;
let fpsAt = last;
let fps = 0;
const STEP_MS = 1000 / 60;

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  frames += 1;
  if (now - fpsAt >= 1000) {
    fps = Math.round((frames * 1000) / (now - fpsAt));
    frames = 0;
    fpsAt = now;
  }
  if (!state.paused) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP_MS && guard < 5) {
      sim.step();
      acc -= STEP_MS;
      guard += 1;
    }
    if (guard === 5) acc = 0;
  }
  renderer.draw(sim);
  renderer.drawCursor(state.cursor.x, state.cursor.y, state.brush, state.material === EMPTY ? '#ffffff' : '#ffffffcc');
  $('stat-particles').textContent = sim.countParticles().toLocaleString('en-US');
  $('stat-fps').textContent = String(fps);
  $('stat-booms').textContent = String(sim.explosions);
  requestAnimationFrame(frame);
}

// ---- start: a staged shot scene, or the live playground under the title ----
if (shot) {
  const staged = stageShot(shot, sim);
  if (staged.screen === 'title') {
    $('title').classList.remove('hidden');
    $('title-scene').textContent = `Scene: ${staged.title}`;
  } else {
    hideTitle();
  }
  selectTool(SAND);
  refreshBrushLabel();
  requestAnimationFrame(frame);
  // The scene is fully staged before the first frame draws, but the FPS
  // counter needs a full second of frames before it reads true, so report
  // readiness a little late: the capture script waits for this flag.
  setTimeout(() => { window.__shotReady = true; }, 1500);
} else {
  PRESETS.playground(sim);
  selectTool(SAND);
  refreshBrushLabel();
  requestAnimationFrame(frame);
}
