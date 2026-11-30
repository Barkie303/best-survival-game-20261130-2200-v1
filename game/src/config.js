// Emberfall Vale — tuning constants. One clear job: every number the game
// balances on lives here, so a balance pass touches this file only.
export const WORLD = { width: 2600, height: 1800 };
export const VIEW = { width: 1280, height: 720 };
export const PLAYER = {
  radius: 16,
  speed: 210,
  maxHp: 100,
  maxHunger: 100,
  swingRange: 78,
  swingArc: 1.9,
  swingCooldown: 0.38,
};
export const DAY = {
  // One full day (dawn to dawn) in seconds of real play.
  lengthSeconds: 90,
  // Fraction of the day that is daylight; the rest is dusk, night, dawn.
  daylightEnd: 0.55,
  nightStart: 0.66,
  nightEnd: 0.96,
  // Survive this many nights and dawn breaks on the win screen.
  nightsToWin: 5,
};
export const HUNGER = {
  drainPerSecond: 0.55,
  berryRestore: 30,
  berryHeal: 6,
  starveDamagePerSecond: 3,
};
export const WOLF = {
  radius: 15,
  speed: 132,
  hp: 30,
  biteDamage: 9,
  biteCooldown: 1.1,
  // Wolves will not step inside a lit campfire's glow.
  fireFearRadius: 195,
  // How many prowl in on night N (capped, so night 5 stays fair).
  countForNight: (night) => Math.min(2 + night, 7),
};
export const COST = {
  campfire: { wood: 3, stone: 2 },
  wall: { wood: 2, stone: 0 },
};
export const BUILD = {
  campfireHealPerSecond: 2.5,
  campfireRadius: 170,
  wallHp: 60,
};
export const RESOURCE = {
  treeHp: 3,
  treeWood: 2,
  rockHp: 3,
  rockStone: 2,
  bushHp: 2,
  bushBerries: 3,
  counts: { tree: 26, rock: 16, bush: 14 },
};
