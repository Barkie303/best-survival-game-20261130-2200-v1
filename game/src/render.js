// Emberfall Vale — all canvas drawing: the world, its creatures, the HUD,
// and the title / game-over / win screens. It reads the world, never rules it.
import { WORLD, VIEW, PLAYER, DAY, WOLF, COST, BUILD } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN, isNight, darkness, sunPosition } from './world.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function drawTree(ctx, r, time) {
  const sway = Math.sin(time * 1.2 + r.sway) * 2;
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(r.x - 4, r.y - 6, 8, 22);
  ctx.fillStyle = '#2f7a3d';
  ctx.beginPath();
  ctx.arc(r.x + sway, r.y - 22, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f9e4d';
  ctx.beginPath();
  ctx.arc(r.x - 8 + sway, r.y - 30, 15, 0, Math.PI * 2);
  ctx.arc(r.x + 10 + sway, r.y - 30, 13, 0, Math.PI * 2);
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(r.x - 14, r.y - 52, 28, 5);
    ctx.fillStyle = '#a8e063';
    ctx.fillRect(r.x - 14, r.y - 52, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = '#8d929c';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 24, 17, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8bcc4';
  ctx.beginPath();
  ctx.ellipse(r.x - 6, r.y - 6, 12, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(r.x - 14, r.y - 32, 28, 5);
    ctx.fillStyle = '#d5d8de';
    ctx.fillRect(r.x - 14, r.y - 32, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawBush(ctx, r, time) {
  const bob = Math.sin(time * 2 + r.sway) * 1.5;
  ctx.fillStyle = '#2c6b34';
  ctx.beginPath();
  ctx.arc(r.x, r.y + bob, 18, 0, Math.PI * 2);
  ctx.arc(r.x - 12, r.y + 4 + bob, 12, 0, Math.PI * 2);
  ctx.arc(r.x + 12, r.y + 4 + bob, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e85d75';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + r.sway;
    ctx.beginPath();
    ctx.arc(r.x + Math.cos(a) * 11, r.y + Math.sin(a) * 8 + bob, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (r.hp < r.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(r.x - 14, r.y - 28, 28, 5);
    ctx.fillStyle = '#ff8fa3';
    ctx.fillRect(r.x - 14, r.y - 28, 28 * (r.hp / r.maxHp), 5);
  }
}

function drawCampfire(ctx, b, time, glowStrength) {
  const flicker = Math.sin(time * 9 + b.x) * 2 + Math.sin(time * 13) * 1.5;
  // Warm glow on the ground, before the fire itself — faint by day, strong at night.
  const glow = ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, BUILD.campfireRadius);
  glow.addColorStop(0, `rgba(255, 170, 60, ${0.34 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, BUILD.campfireRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d5d66';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 6, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(b.x - 16, b.y + 2, 32, 5);
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - 26 - flicker);
  ctx.quadraticCurveTo(b.x + 12, b.y - 8, b.x + 4, b.y + 4);
  ctx.quadraticCurveTo(b.x - 10, b.y - 4, b.x, b.y - 26 - flicker);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - 16 - flicker * 0.6);
  ctx.quadraticCurveTo(b.x + 7, b.y - 4, b.x + 2, b.y + 4);
  ctx.quadraticCurveTo(b.x - 6, b.y - 2, b.x, b.y - 16 - flicker * 0.6);
  ctx.fill();
}

function drawWall(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-26, -9, 52, 18);
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(-26, -9, 52, 7);
  ctx.fillStyle = '#5d3d22';
  for (let i = -1; i <= 1; i += 1) ctx.fillRect(i * 16 - 2, -9, 4, 18);
  ctx.restore();
}

function drawWolf(ctx, w) {
  const bob = Math.sin(w.phase) * 2;
  const dir = w.face ?? 1;
  ctx.fillStyle = '#5a5f6b';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + bob, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w.x + dir * 18, w.y - 8 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  // Ears and snout.
  ctx.beginPath();
  ctx.moveTo(w.x + dir * 12, w.y - 16 + bob);
  ctx.lineTo(w.x + dir * 16, w.y - 26 + bob);
  ctx.lineTo(w.x + dir * 20, w.y - 15 + bob);
  ctx.fill();
  ctx.fillStyle = '#3a3e47';
  ctx.beginPath();
  ctx.ellipse(w.x + dir * 28, w.y - 5 + bob, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes that catch the dark.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(w.x + dir * 20, w.y - 10 + bob, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.strokeStyle = '#5a5f6b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w.x - dir * 20, w.y + bob);
  ctx.quadraticCurveTo(w.x - dir * 32, w.y - 6 + bob, w.x - dir * 30, w.y - 14 + bob);
  ctx.stroke();
  if (w.hp < WOLF.hp) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(w.x - 16, w.y - 34, 32, 5);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(w.x - 16, w.y - 34, 32 * (w.hp / WOLF.hp), 5);
  }
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 3 : Math.sin(time * 2) * 1;
  const hurt = p.hurtTimer > 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  if (hurt) ctx.globalAlpha = 0.55 + Math.sin(time * 30) * 0.25;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 14 - bob * 0.4, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Orange cloak, the colour the eye finds first in the dark.
  ctx.fillStyle = '#e07840';
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c25e2e';
  ctx.beginPath();
  ctx.arc(0, 4, PLAYER.radius - 4, 0, Math.PI);
  ctx.fill();
  // Hooded head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.arc(0, -6, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  // Axe, swung in the facing direction.
  const swing = p.swingTimer > 0 ? Math.sin((1 - p.swingTimer / PLAYER.swingCooldown) * Math.PI) * 0.9 : 0;
  const axeAngle = p.facing + (p.swingTimer > 0 ? -0.9 + swing * 1.8 : 0.5);
  ctx.rotate(axeAngle);
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(26, 0);
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath();
  ctx.moveTo(26, -7);
  ctx.lineTo(34, 0);
  ctx.lineTo(26, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon ? `${icon} ${label}` : label, x + 8, y + h / 2 + 0.5);
}

function drawHud(ctx, world) {
  const p = world.player;
  const night = isNight(world.timeOfDay);
  ctx.save();
  // Top bar, two rows: stats and inventory above, controls below.
  ctx.fillStyle = 'rgba(12, 16, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 88);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERFALL VALE', 16, 22);
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(night ? 'Night — wolves prowl' : 'Day — gather & build', 16, 46);
  drawBar(ctx, 250, 12, 210, 20, p.hp / PLAYER.maxHp, '#e85d5d', `HP ${Math.ceil(p.hp)} / ${PLAYER.maxHp}`, '');
  drawBar(ctx, 250, 38, 210, 20, p.hunger / PLAYER.maxHunger, '#f2a541', `FOOD ${Math.ceil(p.hunger)} / ${PLAYER.maxHunger}`, '');
  // Day / time dial.
  const dialX = 520;
  const dialY = 32;
  ctx.strokeStyle = '#8b93a5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 20, Math.PI, 0);
  ctx.stroke();
  const pos = sunPosition(world.timeOfDay);
  const sx = dialX - 20 + pos * 40;
  const sy = dialY - Math.sin(pos * Math.PI) * 18;
  ctx.fillStyle = night ? '#e8ecf5' : '#ffd166';
  ctx.beginPath();
  ctx.arc(sx, sy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`DAY ${world.day} / ${DAY.nightsToWin + 1}`, dialX, dialY + 34);
  ctx.textAlign = 'left';
  // Inventory slots: a coloured dot, a count, a label — no emoji, so the
  // HUD reads the same in every browser, headless ones included.
  const slots = [
    ['#a9743f', 'Wood', world.inv.wood],
    ['#b8bcc4', 'Stone', world.inv.stone],
    ['#e85d75', 'Berries', world.inv.berries],
    ['#ffb347', 'Fires', world.buildings.filter((b) => b.kind === 'campfire').length],
  ];
  let sx2 = 620;
  for (const [color, label, count] of slots) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(sx2, 10, 92, 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.strokeRect(sx2 + 0.5, 10.5, 92, 44);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx2 + 15, 25, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`${count}`, sx2 + 28, 26);
    ctx.fillStyle = '#cfd6e4';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(label, sx2 + 8, 44);
    sx2 += 100;
  }
  // Controls strip, on its own row so it never covers the inventory.
  ctx.fillStyle = '#cfd6e4';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Goal: survive 5 nights', 16, 76);
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Space / click chop & fight · E gather · F eat berry · B campfire (3 wood + 2 stone) · N wall (2 wood)', VIEW.width - 14, 76);
  ctx.textAlign = 'left';
  // Centre message.
  if (world.messageTimer > 0 && world.message) {
    ctx.fillStyle = 'rgba(12, 16, 24, 0.78)';
    const w = ctx.measureText(world.message).width + 28;
    ctx.fillRect((VIEW.width - w) / 2, 100, w, 30);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 116);
    ctx.textAlign = 'left';
  }
  // Objective line, bottom.
  ctx.fillStyle = 'rgba(12, 16, 24, 0.6)';
  ctx.fillRect(0, VIEW.height - 26, VIEW.width, 26);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '13px system-ui, sans-serif';
  const goal = world.day > DAY.nightsToWin
    ? 'You survived Emberfall Vale!'
    : `Survive ${DAY.nightsToWin} nights — ${DAY.nightsToWin - world.stats.nightsSurvived} to go · Wolves slain ${world.stats.wolvesSlain} · Built ${world.stats.built}`;
  ctx.fillText(goal, 14, VIEW.height - 13);
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // A painted dusk sky behind the title.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1b2a4a');
  sky.addColorStop(0.55, '#7a4a3a');
  sky.addColorStop(1, '#2c1e2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(VIEW.width - 220, 130, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
  ctx.beginPath();
  ctx.arc(VIEW.width - 220, 130, 70, 0, Math.PI * 2);
  ctx.fill();
  // Pine silhouettes.
  ctx.fillStyle = '#14261c';
  for (let i = 0; i < 14; i += 1) {
    const x = i * 96 + 20;
    const h = 120 + ((i * 37) % 90);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.lineTo(x + 34, VIEW.height - h);
    ctx.lineTo(x + 68, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // Campfire glow at the foot of the title.
  const glow = ctx.createRadialGradient(200, VIEW.height - 90, 8, 200, VIEW.height - 90, 130);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.5)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(200, VIEW.height - 90, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL VALE', VIEW.width / 2, 190);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('A survival game — gather by day, fear the dark', VIEW.width / 2, 232);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '17px system-ui, sans-serif';
  const lines = [
    'Chop wood, mine stone, pick berries. Eat to keep your belly full.',
    'Build campfires — their light heals you and keeps the wolves away.',
    'Raise wooden walls to hold the pack back. Survive 5 nights and see dawn.',
    '',
    'WASD / arrows — move      Space or click — chop & fight',
    'E — gather      F — eat a berry      B — campfire      N — wall',
    '',
    'Press ENTER or click to begin',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 300 + i * 28);
  });
  if (Math.sin(time * 4) > -0.2) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('▶  PRESS ENTER  ◀', VIEW.width / 2, 560);
  }
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(20, 46, 32, 0.82)' : 'rgba(26, 12, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = won ? '#7ee2a0' : '#ff8080';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'DAWN BREAKS — YOU SURVIVED!' : 'THE VALE CLAIMS YOU', VIEW.width / 2, 220);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '19px system-ui, sans-serif';
  const s = world.stats;
  const lines = [
    won
      ? `Five nights behind you. The wolves are gone, the fire still burns.`
      : `You fell on day ${world.day}, ${isNight(world.timeOfDay) ? 'in the dark' : 'in the daylight'}. The vale keeps its secrets.`,
    '',
    `Days survived: ${world.day}   ·   Gathered: ${s.gathered}   ·   Built: ${s.built}`,
    `Wolves driven off: ${s.wolvesSlain}   ·   Berries eaten: ${s.berriesEaten}`,
    '',
    'Press R to try again',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 300 + i * 34);
  });
  ctx.textAlign = 'left';
}

/** Draw the whole frame. `camera` is {x, y} in world pixels (top-left). */
export function render(ctx, world, camera, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time);
    return;
  }
  if (world.screen === SCREEN_OVER) {
    drawEnd(ctx, world, false);
    return;
  }
  if (world.screen === SCREEN_WIN) {
    drawEnd(ctx, world, true);
    return;
  }
  // Ground: grass with mown patches and scattered flowers.
  const dark = darkness(world.timeOfDay);
  ctx.fillStyle = '#4a7c3f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const rngSeed = world.seed * 7919;
  for (let i = 0; i < 260; i += 1) {
    const gx = ((i * 137 + rngSeed) % 2600) - camera.x;
    const gy = ((i * 251 + rngSeed * 3) % 1800) - camera.y;
    if (gx < -20 || gx > VIEW.width + 20 || gy < -20 || gy > VIEW.height + 20) continue;
    ctx.fillStyle = i % 5 === 0 ? '#5d8f4c' : '#3f6d36';
    ctx.beginPath();
    ctx.arc(gx, gy, 6 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  // World edge: a ring of dark pines hems the vale in.
  ctx.fillStyle = '#1d3a24';
  ctx.fillRect(0, -camera.y, VIEW.width, 40 - 0);
  // Draw everything in world space.
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  for (const r of world.resources) {
    if (r.kind === 'tree') drawTree(ctx, r, time);
    else if (r.kind === 'rock') drawRock(ctx, r);
    else drawBush(ctx, r, time);
  }
  for (const b of world.buildings) {
    if (b.kind === 'campfire') drawCampfire(ctx, b, time, 0.35 + dark * 1.4);
    else drawWall(ctx, b);
  }
  for (const w of world.wolves) drawWolf(ctx, w);
  // Floaters and particles above the world.
  for (const pt of world.particles) {
    ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  drawPlayer(ctx, world.player, time);
  for (const f of world.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Night falls over everything, but firelight punches holes in it.
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(8, 12, 32, ${dark})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Firelight holes: draw the glow again, additively, over the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of world.buildings) {
      if (b.kind !== 'campfire' || !b.lit) continue;
      const sx = b.x - camera.x;
      const sy = b.y - camera.y;
      const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, BUILD.campfireRadius);
      glow.addColorStop(0, 'rgba(255, 170, 60, 0.30)');
      glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, BUILD.campfireRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    // The player's lantern, a small pool of light that follows them.
    const px = world.player.x - camera.x;
    const py = world.player.y - camera.y;
    const lamp = ctx.createRadialGradient(px, py, 6, px, py, 130);
    lamp.addColorStop(0, 'rgba(255, 220, 140, 0.20)');
    lamp.addColorStop(1, 'rgba(255, 220, 140, 0)');
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(px, py, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Hurt flash.
  if (world.player.hurtTimer > 0) {
    ctx.fillStyle = `rgba(255, 40, 40, ${world.player.hurtTimer * 0.25})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  drawHud(ctx, world);
}
