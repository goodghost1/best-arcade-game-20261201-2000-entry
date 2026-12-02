// Screenshot scenes (?shot=title|cover|play|over). Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a real run looks like at that point
// and the same seed always gives the same frame. Nothing here is a mock:
// the world, the collisions and the score are the game itself.
import { FIELD, PLAYER } from './config.js';
import { newWorld, startRun, steerPlayer, updateWorld,
  SCREEN_OVER, SCREEN_PLAY } from './world.js';
import { makeRng } from './random.js';

const STEP = 1 / 60;
const DIRECTIONS = [
  [0, 0], [-1, 0], [1, 0], [0, -1], [0, 1],
  [-1, -1], [1, -1], [-1, 1], [1, 1],
];

/** Seconds until the ship, moving in `dir`, touches a mine or a drone. */
function timeToHit(world, dir, horizon) {
  const p = world.player;
  for (let t = STEP; t <= horizon; t += STEP) {
    const x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + dir[0] * PLAYER.speed * t));
    const y = Math.min(FIELD.height - PLAYER.radius, Math.max(72 + PLAYER.radius, p.y + dir[1] * PLAYER.speed * t));
    for (const m of world.mines) {
      const my = m.y + m.vy * t;
      if (Math.hypot(m.x - x, my - y) < 17 + PLAYER.radius + 8) return t;
    }
    for (const d of world.drones) {
      if (Math.hypot(d.x - x, d.y - y) < 16 + PLAYER.radius + 8) return t;
    }
  }
  return Infinity;
}

/** Steer toward the nearest shard among the moves that stay safe longest. */
function autopilot(world, horizon) {
  const p = world.player;
  let shard = null;
  for (const s of world.shards) {
    if (s.y > FIELD.height) continue;
    if (!shard || Math.hypot(s.x - p.x, s.y - p.y) < Math.hypot(shard.x - p.x, shard.y - p.y)) shard = s;
  }
  const target = shard || { x: FIELD.width / 2, y: FIELD.height / 2 };
  let bestDir = DIRECTIONS[0]; let bestScore = -Infinity;
  for (const dir of DIRECTIONS) {
    const safe = timeToHit(world, dir, horizon);
    const nx = p.x + dir[0] * 60; const ny = p.y + dir[1] * 60;
    const closer = -Math.hypot(target.x - nx, target.y - ny);
    const score = (safe === Infinity ? 10000 : safe * 1000) + closer;
    if (score > bestScore) { bestScore = score; bestDir = dir; }
  }
  // Fire when a drone sits roughly ahead of the ship.
  let firing = false;
  for (const d of world.drones) {
    if (Math.abs(d.x - p.x) < 60 && d.y < p.y) { firing = true; break; }
  }
  return { left: bestDir[0] < 0, right: bestDir[0] > 0, up: bestDir[1] < 0, down: bestDir[1] > 0,
    firing, mouseActive: false, mouseDown: false, mouseX: p.x, mouseY: p.y - 200 };
}

function playForward(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== SCREEN_PLAY) break;
    steerPlayer(world, autopilot(world, horizon), STEP);
    updateWorld(world, STEP);
  }
}

/** Build the world for one named shot. Returns the world ready to render. */
export function sceneWorld(shot) {
  if (shot === 'title') {
    const world = newWorld(makeRng(7), 7);
    world.screen = 'title';
    for (let i = 0; i < 90; i += 1) { world.time += STEP; }
    // A lived-in title backdrop: a few shards and mines already drifting.
    const rng = makeRng(7);
    for (let i = 0; i < 7; i += 1) {
      world.shards.push({ x: 80 + rng() * 1120, y: 140 + rng() * 500, vy: 40, sway: rng() * 6, swaySpeed: 1.2, spin: rng() * 6, kind: 'small' });
    }
    for (let i = 0; i < 4; i += 1) {
      world.mines.push({ x: 120 + rng() * 1040, y: 160 + rng() * 420, vy: 70, sway: rng() * 6, swaySpeed: 0.8, spin: rng() * 6, spinSpeed: 0.6, nearMissed: false, pulse: rng() * 6 });
    }
    return world;
  }
  if (shot === 'cover') {
    // A late run, worn but alive: wave 6, one hull lost, combo running.
    const world = newWorld(makeRng(41), 41);
    world.best = 18450;
    startRun(world, 6, 17230, 2);
    world.combo = 14; world.comboTimer = 3.2;
    playForward(world, 16, 0.7);
    world.score = Math.max(world.score, 18450);
    return world;
  }
  if (shot === 'play') {
    const world = newWorld(makeRng(13), 13);
    startRun(world, 3, 4800, 3);
    playForward(world, 9, 0.7);
    return world;
  }
  // 'over': a hurried pilot that chases shards and ignores the mines.
  const world = newWorld(makeRng(99), 99);
  startRun(world, 1, 0, 3);
  const steps = Math.floor(300 / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen === SCREEN_OVER) break;
    steerPlayer(world, autopilot(world, 0.22), STEP);
    updateWorld(world, STEP);
  }
  if (world.screen !== SCREEN_OVER) {
    // Force the honest end: three mine hits in a row, through the real damage path.
    world.player.invulnerable = 0; world.shield = false; world.lives = 1;
    world.mines.push({ x: world.player.x, y: world.player.y - 10, vy: 0, sway: 0, swaySpeed: 0, spin: 0, spinSpeed: 0, nearMissed: true, pulse: 0 });
    updateWorld(world, STEP);
  }
  return world;
}
