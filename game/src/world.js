// Emberfall Vale — the world: its state, its rules, and one step of time.
// Nothing here touches the canvas or the keyboard; render.js draws what
// this file decides, and main.js feeds it input.
import { WORLD, PLAYER, DAY, HUNGER, WOLF, COST, BUILD, RESOURCE } from './config.js';
import { makeRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';

export function isNight(timeOfDay) {
  return timeOfDay >= DAY.nightStart && timeOfDay < DAY.nightEnd;
}
export function isDay(timeOfDay) {
  return timeOfDay < DAY.daylightEnd;
}
/** 0 at noon, 1 at midnight: how dark the world overlay should be. */
export function darkness(timeOfDay) {
  if (timeOfDay < DAY.daylightEnd) return 0.06;
  if (timeOfDay < DAY.nightStart) return 0.06 + ((timeOfDay - DAY.daylightEnd) / (DAY.nightStart - DAY.daylightEnd)) * 0.45;
  if (timeOfDay < DAY.nightEnd) return 0.51;
  return 0.51 - ((timeOfDay - DAY.nightEnd) / (1 - DAY.nightEnd)) * 0.45;
}
/** Sun/moon dial position: 0 = left horizon at dawn, 1 = right at dusk. */
export function sunPosition(timeOfDay) {
  return timeOfDay / DAY.nightEnd;
}

function scatterResources(rng) {
  const list = [];
  const kinds = [
    [KIND_TREE, RESOURCE.counts.tree],
    [KIND_ROCK, RESOURCE.counts.rock],
    [KIND_BUSH, RESOURCE.counts.bush],
  ];
  for (const [kind, count] of kinds) {
    for (let i = 0; i < count; i += 1) {
      const x = rng.range(120, WORLD.width - 120);
      const y = rng.range(120, WORLD.height - 120);
      const hp = kind === KIND_TREE ? RESOURCE.treeHp : kind === KIND_ROCK ? RESOURCE.rockHp : RESOURCE.bushHp;
      list.push({ kind, x, y, hp, maxHp: hp, sway: rng.range(0, Math.PI * 2) });
    }
  }
  return list;
}

export function createWorld(seed = 7) {
  const world = {
    seed,
    rng: makeRandom(seed),
    screen: SCREEN_TITLE,
    day: 1,
    timeOfDay: 0.08,
    elapsed: 0,
    player: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      hp: PLAYER.maxHp,
      hunger: PLAYER.maxHunger,
      facing: -Math.PI / 2,
      swingTimer: 0,
      swingAngle: 0,
      hurtTimer: 0,
      walkPhase: 0,
      moving: false,
    },
    inv: { wood: 0, stone: 0, berries: 2 },
    resources: [],
    wolves: [],
    buildings: [],
    particles: [],
    floaters: [],
    stats: { gathered: 0, built: 0, wolvesSlain: 0, nightsSurvived: 0, berriesEaten: 0 },
    message: '',
    messageTimer: 0,
    nightSpawned: false,
    events: [],
  };
  world.resources = scatterResources(world.rng);
  // A starter campfire near the spawn, so the first night is survivable.
  world.buildings.push({ kind: 'campfire', x: world.player.x + 90, y: world.player.y + 60, hp: 999, lit: true });
  return world;
}

export function resetWorld(world, seed = 7) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.1 });
}

function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng.next() * Math.PI * 2;
    const speed = 40 + world.rng.next() * 90;
    world.particles.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.5 + world.rng.next() * 0.3, color });
  }
}

function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const r of world.resources) {
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bestDist) { best = r; bestDist = d; }
  }
  return best;
}

function nearestWolf(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const w of world.wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestDist) { best = w; bestDist = d; }
  }
  return best;
}

function harvest(world, resource) {
  resource.hp -= 1;
  const p = world.player;
  if (resource.kind === KIND_TREE) {
    burst(world, resource.x, resource.y, '#7ec850', 6);
    world.events.push('chop');
    if (resource.hp <= 0) {
      world.inv.wood += RESOURCE.treeWood;
      world.stats.gathered += RESOURCE.treeWood;
      addFloater(world, resource.x, resource.y - 20, `+${RESOURCE.treeWood} wood`, '#a8e063');
      world.events.push('pickup');
    }
  } else if (resource.kind === KIND_ROCK) {
    burst(world, resource.x, resource.y, '#b8bcc4', 6);
    world.events.push('chop');
    if (resource.hp <= 0) {
      world.inv.stone += RESOURCE.rockStone;
      world.stats.gathered += RESOURCE.rockStone;
      addFloater(world, resource.x, resource.y - 20, `+${RESOURCE.rockStone} stone`, '#d5d8de');
      world.events.push('pickup');
    }
  } else {
    burst(world, resource.x, resource.y, '#e85d75', 8);
    world.events.push('chop');
    if (resource.hp <= 0) {
      world.inv.berries += RESOURCE.bushBerries;
      world.stats.gathered += RESOURCE.bushBerries;
      addFloater(world, resource.x, resource.y - 20, `+${RESOURCE.bushBerries} berries`, '#ff8fa3');
      world.events.push('pickup');
    }
  }
  if (resource.hp <= 0) {
    // A fresh sprout appears elsewhere at dawn; for now it is gone.
    world.resources = world.resources.filter((r) => r !== resource);
  }
}

/** The axe swing: chops the nearest resource or strikes the nearest wolf in the arc. */
function swing(world) {
  const p = world.player;
  p.swingTimer = PLAYER.swingCooldown;
  p.swingAngle = p.facing;
  const range = PLAYER.swingRange + 26;
  const target = nearestResource(world, p.x, p.y, range) ?? nearestWolf(world, p.x, p.y, range);
  if (!target) { world.events.push('swish'); return; }
  const angle = Math.atan2(target.y - p.y, target.x - p.x);
  const distToTarget = Math.hypot(target.x - p.x, target.y - p.y);
  let diff = Math.abs(angle - p.facing);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  // Standing right on top of it always connects: walking into a tree flips
  // the facing each step, and an axe at arm's length should not miss.
  if (distToTarget > 44 && diff > PLAYER.swingArc) return;
  if (target.kind === 'wolf') {
    target.hp -= 14;
    burst(world, target.x, target.y, '#ff5d5d', 8);
    addFloater(world, target.x, target.y - 18, '-14', '#ff8080');
    world.events.push('hit');
    if (target.hp <= 0) {
      world.wolves = world.wolves.filter((w) => w !== target);
      world.stats.wolvesSlain += 1;
      addFloater(world, target.x, target.y - 30, 'Wolf driven off!', '#ffd166');
      world.events.push('howl');
    }
  } else {
    harvest(world, target);
  }
}

function tryBuild(world, kind) {
  const p = world.player;
  const cost = kind === 'campfire' ? COST.campfire : COST.wall;
  if (world.inv.wood < cost.wood || world.inv.stone < cost.stone) {
    world.message = kind === 'campfire' ? 'Need 3 wood + 2 stone for a campfire' : 'Need 2 wood for a wall';
    world.messageTimer = 2.2;
    world.events.push('deny');
    return;
  }
  world.inv.wood -= cost.wood;
  world.inv.stone -= cost.stone;
  const angle = p.facing;
  const dist = kind === 'campfire' ? 64 : 56;
  const x = Math.max(40, Math.min(WORLD.width - 40, p.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD.height - 40, p.y + Math.sin(angle) * dist));
  if (kind === 'campfire') {
    world.buildings.push({ kind: 'campfire', x, y, hp: 999, lit: true });
    addFloater(world, x, y - 24, 'Campfire lit!', '#ffb347');
  } else {
    world.buildings.push({ kind: 'wall', x, y, hp: BUILD.wallHp, lit: false, angle });
    addFloater(world, x, y - 24, 'Wall raised!', '#d9a066');
  }
  world.stats.built += 1;
  burst(world, x, y, '#ffb347', 10);
  world.events.push('build');
}

function eatBerry(world) {
  if (world.inv.berries <= 0) {
    world.message = 'No berries — gather from red bushes (E)';
    world.messageTimer = 2.2;
    world.events.push('deny');
    return;
  }
  world.inv.berries -= 1;
  const p = world.player;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + HUNGER.berryRestore);
  p.hp = Math.min(PLAYER.maxHp, p.hp + HUNGER.berryHeal);
  world.stats.berriesEaten += 1;
  addFloater(world, p.x, p.y - 28, '+30 food', '#ff8fa3');
  world.events.push('eat');
}

function spawnWolves(world) {
  const night = world.day;
  const count = WOLF.countForNight(night);
  const p = world.player;
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng.next() * Math.PI * 2;
    const dist = 620 + world.rng.next() * 260;
    world.wolves.push({
      kind: 'wolf',
      x: Math.max(60, Math.min(WORLD.width - 60, p.x + Math.cos(angle) * dist)),
      y: Math.max(60, Math.min(WORLD.height - 60, p.y + Math.sin(angle) * dist)),
      hp: WOLF.hp,
      biteTimer: 0,
      howlTimer: 0.4 + world.rng.next() * 1.2,
      phase: world.rng.next() * Math.PI * 2,
    });
  }
  world.message = `Night ${night} — wolves are prowling! Stay near firelight.`;
  world.messageTimer = 3.5;
  world.events.push('howl');
}

function stepWolves(world, dt) {
  const p = world.player;
  for (const w of world.wolves) {
    w.biteTimer = Math.max(0, w.biteTimer - dt);
    w.howlTimer -= dt;
    if (w.howlTimer <= 0) { world.events.push('howlFar'); w.howlTimer = 6 + world.rng.next() * 6; }
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    w.face = dx >= 0 ? 1 : -1;
    // A lit campfire keeps wolves at bay: inside its glow they run from the
    // fire itself, never toward the player — firelight is safe ground.
    let fleeing = false;
    let fearX = 0;
    let fearY = 0;
    for (const b of world.buildings) {
      if (b.kind !== 'campfire' || !b.lit) continue;
      const bd = Math.hypot(w.x - b.x, w.y - b.y);
      if (bd < WOLF.fireFearRadius) {
        fleeing = true;
        fearX += (w.x - b.x) / (bd || 1);
        fearY += (w.y - b.y) / (bd || 1);
      }
    }
    let vx;
    let vy;
    if (fleeing) {
      const fl = Math.hypot(fearX, fearY) || 1;
      let fx = fearX / fl;
      let fy = fearY / fl;
      // Never bolt straight through the player on the way out: veer off
      // them too, so the fire's edge stays safe ground.
      if (dist < 90) {
        fx += (-dx / dist) * 1.2;
        fy += (-dy / dist) * 1.2;
        const vl = Math.hypot(fx, fy) || 1;
        fx /= vl;
        fy /= vl;
      }
      vx = fx * WOLF.speed;
      vy = fy * WOLF.speed;
    } else {
      vx = (dx / dist) * WOLF.speed;
      vy = (dy / dist) * WOLF.speed;
    }
    // Walls block wolves: a cheap push-out from each wall segment.
    for (const b of world.buildings) {
      if (b.kind !== 'wall') continue;
      const bd = Math.hypot(w.x - b.x, w.y - b.y);
      if (bd < 46) {
        vx += ((w.x - b.x) / (bd || 1)) * 160;
        vy += ((w.y - b.y) / (bd || 1)) * 160;
      }
    }
    const speed = Math.hypot(vx, vy) || 1;
    const stepLen = Math.min(speed, WOLF.speed * 1.15) * dt;
    w.x = Math.max(30, Math.min(WORLD.width - 30, w.x + (vx / speed) * stepLen));
    w.y = Math.max(30, Math.min(WORLD.height - 30, w.y + (vy / speed) * stepLen));
    w.phase += dt * 9;
    if (dist < PLAYER.radius + WOLF.radius + 6 && w.biteTimer <= 0) {
      p.hp -= WOLF.biteDamage;
      p.hurtTimer = 0.5;
      w.biteTimer = WOLF.biteCooldown;
      burst(world, p.x, p.y, '#ff5d5d', 10);
      addFloater(world, p.x, p.y - 30, `-${WOLF.biteDamage} HP`, '#ff8080');
      world.events.push('hurt');
      if (p.hp <= 0) {
        p.hp = 0;
        world.screen = SCREEN_OVER;
        world.events.push('gameover');
      }
    }
  }
}

function dawn(world) {
  // The night is over: wolves melt back into the trees, bushes regrow.
  world.wolves = [];
  world.stats.nightsSurvived += 1;
  world.day += 1;
  world.nightSpawned = false;
  const rng = world.rng;
  for (let i = 0; i < 4; i += 1) {
    const kind = rng.pick([KIND_TREE, KIND_ROCK, KIND_BUSH]);
    const hp = kind === KIND_TREE ? RESOURCE.treeHp : kind === KIND_ROCK ? RESOURCE.rockHp : RESOURCE.bushHp;
    world.resources.push({
      kind,
      x: rng.range(120, WORLD.width - 120),
      y: rng.range(120, WORLD.height - 120),
      hp,
      maxHp: hp,
      sway: rng.range(0, Math.PI * 2),
    });
  }
  if (world.day > DAY.nightsToWin) {
    world.screen = SCREEN_WIN;
    world.events.push('win');
  } else {
    world.message = `Day ${world.day} — gather by daylight, build before dark.`;
    world.messageTimer = 3.5;
  }
}

/**
 * Advance the world by dt seconds. `input` is {mx, my, swing, eat, fire, wall}
 * where mx/my is the move direction (-1..1) and the rest are edge-triggered.
 */
export function stepWorld(world, dt, input) {
  if (world.screen !== SCREEN_PLAY) return;
  world.elapsed += dt;
  world.events.length = 0;
  const p = world.player;
  const prevTime = world.timeOfDay;
  world.timeOfDay += dt / DAY.lengthSeconds;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    dawn(world);
    if (world.screen !== SCREEN_PLAY) return;
  }
  // Night falls: the wolves arrive once, at the same moment every night.
  if (!world.nightSpawned && prevTime < DAY.nightStart && world.timeOfDay >= DAY.nightStart) {
    world.nightSpawned = true;
    spawnWolves(world);
  }
  // Movement, with the world edge and walls as bounds.
  const len = Math.hypot(input.mx, input.my);
  p.moving = len > 0.1;
  if (p.moving) {
    const nx = p.x + (input.mx / len) * PLAYER.speed * dt;
    const ny = p.y + (input.my / len) * PLAYER.speed * dt;
    p.facing = Math.atan2(input.my, input.mx);
    p.walkPhase += dt * 11;
    let blocked = false;
    for (const b of world.buildings) {
      if (b.kind !== 'wall') continue;
      if (Math.hypot(nx - b.x, ny - b.y) < 44) { blocked = true; break; }
    }
    if (!blocked) {
      p.x = Math.max(PLAYER.radius, Math.min(WORLD.width - PLAYER.radius, nx));
      p.y = Math.max(PLAYER.radius, Math.min(WORLD.height - PLAYER.radius, ny));
    }
  }
  p.swingTimer = Math.max(0, p.swingTimer - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  if (input.swing && p.swingTimer <= 0) swing(world);
  if (input.eat) eatBerry(world);
  if (input.fire) tryBuild(world, 'campfire');
  if (input.wall) tryBuild(world, 'wall');
  // Hunger always falls; an empty belly eats health instead.
  p.hunger = Math.max(0, p.hunger - HUNGER.drainPerSecond * dt);
  if (p.hunger <= 0) {
    p.hp -= HUNGER.starveDamagePerSecond * dt;
    if (p.hp <= 0) {
      p.hp = 0;
      world.screen = SCREEN_OVER;
      world.events.push('gameover');
      return;
    }
  }
  // A campfire's glow mends the cold: slow healing while you stand in it.
  for (const b of world.buildings) {
    if (b.kind !== 'campfire' || !b.lit) continue;
    if (Math.hypot(p.x - b.x, p.y - b.y) < BUILD.campfireRadius) {
      p.hp = Math.min(PLAYER.maxHp, p.hp + BUILD.campfireHealPerSecond * dt);
    }
  }
  if (isNight(world.timeOfDay)) stepWolves(world, dt);
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) {
    f.y -= 26 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
  if (world.messageTimer > 0) world.messageTimer -= dt;
}
