// Emberfall Vale — the entry point: the loop, the screens, the camera, and
// the wiring between input, world, render and sound.
import { VIEW, WORLD, PLAYER } from './config.js';
import { createWorld, stepWorld, resetWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, SCREEN_WIN } from './world.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const world = createWorld(7);
const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
if (Number.isFinite(seed) && seed > 0) resetWorld(world, seed);

const camera = { x: 0, y: 0 };
let last = performance.now();
let time = 0;

function updateCamera() {
  const p = world.player;
  camera.x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
}

function announce() {
  const p = world.player;
  const screen = world.screen === SCREEN_PLAY
    ? `Day ${world.day}. Health ${Math.ceil(p.hp)}, hunger ${Math.ceil(p.hunger)}. Wood ${world.inv.wood}, stone ${world.inv.stone}, berries ${world.inv.berries}.`
    : world.screen === SCREEN_TITLE
      ? 'Emberfall Vale. Press Enter to begin.'
      : world.screen === SCREEN_WIN
        ? 'You survived all five nights.'
        : 'Game over. Press R to try again.';
  if (status.textContent !== screen) status.textContent = screen;
}

/** One frame: read input, step the world, draw it. */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  const polled = input.poll();
  if (world.screen === SCREEN_TITLE) {
    if (polled.justPressed.has('Enter') || polled.justPressed.has('Mouse')) {
      audio.unlock();
      world.screen = SCREEN_PLAY;
      world.message = 'Day 1 — gather by daylight, build before dark.';
      world.messageTimer = 3.5;
    }
  } else if (world.screen === SCREEN_PLAY) {
    // Click-to-swing: face the mouse before the swing lands.
    if (polled.mouseDown) {
      const wx = camera.x + polled.mouseX;
      const wy = camera.y + polled.mouseY;
      world.player.facing = Math.atan2(wy - world.player.y, wx - world.player.x);
    }
    stepWorld(world, dt, polled);
    audio.playEvents(world.events);
  } else if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) {
    if (polled.justPressed.has('KeyR') || polled.justPressed.has('Mouse')) {
      resetWorld(world, seed);
      world.screen = SCREEN_PLAY;
    }
  }
  updateCamera();
  render(ctx, world, camera, time);
  announce();
  requestAnimationFrame(frame);
}

if (shot) {
  // Screenshot mode: stage one fixed scene, then keep painting it (no world
  // steps) so a resize — which clears a canvas — never leaves a blank frame.
  stageShot(shot, world);
  updateCamera();
  const paint = () => {
    time += 1 / 60;
    render(ctx, world, camera, time);
    requestAnimationFrame(paint);
  };
  requestAnimationFrame(paint);
} else {
  requestAnimationFrame(frame);
}
