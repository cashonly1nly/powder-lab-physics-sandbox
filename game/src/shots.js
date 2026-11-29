// The screenshot scenes behind ?shot=start|play|fire|end. Each one loads a
// preset into a fresh simulation and runs it forward a fixed number of ticks,
// so the frame is what a real session looks like after playing a while and
// the same seed always gives the same frame. The game then reports itself
// ready through window.__shotReady, which the capture script waits for.
import { PRESETS } from './presets.js';
import { FIRE, LAVA, WATER } from './materials.js';

const TICKS_PER_SECOND = 60;

/**
 * Stage `sim` for the named scene and return the screen to draw over it:
 * 'title' shows the title overlay, 'play' the bare sandbox. The demolition
 * scene runs until its fuse has blown (or a step cap, whichever comes first)
 * so the frame catches the tower mid-collapse.
 */
export function stageShot(name, sim) {
  if (name === 'play') {
    PRESETS.waterfall(sim);
    // One second in: the falls are still pouring and the first water is
    // just pooling on the shelf below.
    sim.runSteps(1 * TICKS_PER_SECOND);
    return { screen: 'play', title: 'Waterfall' };
  }
  if (name === 'fire') {
    PRESETS.demolition(sim);
    let blown = false;
    for (let i = 0; i < 30 * TICKS_PER_SECOND; i += 1) {
      sim.step();
      // The blast walks the fuse in a chain, so wait until the pile at the
      // tower's foot has gone off too (the third blast or so), then catch
      // the tower a heartbeat into its fall.
      if (sim.explosions >= 3) {
        blown = true;
        sim.runSteps(Math.round(0.25 * TICKS_PER_SECOND));
        break;
      }
    }
    if (!blown) sim.runSteps(4 * TICKS_PER_SECOND);
    return { screen: 'play', title: 'Demolition' };
  }
  if (name === 'end') {
    PRESETS.volcano(sim);
    sim.runSteps(22 * TICKS_PER_SECOND);
    // A late rain of water on the lava field, for steam and a river — then a
    // fresh eruption at the vent, so the frame shows lava flowing instead of
    // a cold, grey cone (the first eruption has all cooled to stone by now).
    for (let x = 20; x < 220; x += 4) sim.paint(x, 6 + ((x * 13) % 8), 2, WATER);
    sim.runSteps(4 * TICKS_PER_SECOND);
    sim.fillRect(112, 70, 17, 10, LAVA);
    sim.fillRect(110, 80, 21, 5, LAVA);
    sim.runSteps(Math.round(1 * TICKS_PER_SECOND));
    return { screen: 'play', title: 'Volcano' };
  }
  // start (and anything unknown): the playground under the title screen.
  PRESETS.playground(sim);
  sim.runSteps(7 * TICKS_PER_SECOND);
  // Re-light the campfire so the title frame has a live flame.
  sim.fillRect(108, 122, 12, 6, FIRE);
  sim.runSteps(Math.round(0.5 * TICKS_PER_SECOND));
  return { screen: 'title', title: 'Playground' };
}
