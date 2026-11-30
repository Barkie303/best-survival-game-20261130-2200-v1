// Emberfall Vale — the screenshot scenes behind ?shot=title|day|night|build.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (walk to the nearest
// resource, chop it when close), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_TITLE, SCREEN_PLAY, resetWorld, stepWorld } from './world.js';

const SAMPLE = 1 / 30;

/** Steer toward the nearest resource; chop it once inside swing range. */
function autopilot(world) {
  const p = world.player;
  let best = null;
  let bestDist = 520;
  for (const r of world.resources) {
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestDist) { best = r; bestDist = d; }
  }
  if (!best) return { mx: 0, my: 0, swing: false, eat: false, fire: false, wall: false };
  const dx = best.x - p.x;
  const dy = best.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const close = d < 62;
  return {
    // Close up, stand still and chop: walking on keeps overshooting the
    // trunk and flipping the facing each step.
    mx: close ? 0 : dx / d,
    my: close ? 0 : dy / d,
    swing: close,
    eat: false,
    fire: false,
    wall: false,
  };
}

function idleInput() {
  return { mx: 0, my: 0, swing: false, eat: false, fire: false, wall: false };
}

/**
 * Set `world` to the named scene (title, day, night or build; any other name
 * is title) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world, 7);
  if (name === 'day') {
    world.screen = SCREEN_PLAY;
    world.timeOfDay = 0.22;
    world.inv.wood = 4;
    world.inv.stone = 2;
    world.inv.berries = 3;
    for (let i = 0; i < 8 * 30; i += 1) stepWorld(world, SAMPLE, autopilot(world));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'night') {
    world.screen = SCREEN_PLAY;
    world.day = 2;
    world.timeOfDay = 0.63;
    world.inv.wood = 6;
    world.inv.stone = 4;
    world.inv.berries = 2;
    // Stand right beside the starter campfire: its glow is what keeps the
    // pack at bay, and the shot should show that instead of a mauling.
    const p0 = world.player;
    const fire0 = world.buildings.find((b) => b.kind === 'campfire');
    p0.x = fire0.x - 40;
    p0.y = fire0.y + 30;
    // A campfire and a wall already stand: the shot shows what they are for.
    const p = world.player;
    world.buildings.push({ kind: 'wall', x: p.x - 70, y: p.y - 40, hp: 60, lit: false, angle: 0.6 });
    world.buildings.push({ kind: 'wall', x: p.x - 70, y: p.y + 40, hp: 60, lit: false, angle: -0.6 });
    world.stats.built = 2;
    for (let i = 0; i < 10 * 30; i += 1) stepWorld(world, SAMPLE, idleInput());
    return { screen: SCREEN_PLAY };
  }
  if (name === 'build') {
    world.screen = SCREEN_PLAY;
    world.timeOfDay = 0.4;
    world.inv.wood = 9;
    world.inv.stone = 5;
    world.inv.berries = 4;
    const p = world.player;
    world.buildings.push({ kind: 'campfire', x: p.x + 110, y: p.y - 70, hp: 999, lit: true });
    world.buildings.push({ kind: 'wall', x: p.x - 80, y: p.y - 60, hp: 60, lit: false, angle: 0.4 });
    world.buildings.push({ kind: 'wall', x: p.x - 80, y: p.y + 60, hp: 60, lit: false, angle: -0.4 });
    world.buildings.push({ kind: 'wall', x: p.x + 10, y: p.y - 110, hp: 60, lit: false, angle: 1.57 });
    world.stats.built = 4;
    for (let i = 0; i < 6 * 30; i += 1) stepWorld(world, SAMPLE, autopilot(world));
    return { screen: SCREEN_PLAY };
  }
  world.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
