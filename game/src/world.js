// STARSHARD SALVAGE — world state: everything that moves, scores, or can
// kill you, and the one update step that advances all of it. No drawing here;
// render.js reads this state and draws it.
import { BOLT, COMBO, DRONE, FIELD, MINE, PLAYER, POWERUP, SHARD,
  waveClearBonus, waveDroneCount, waveMineCount, waveShardTarget,
  waveSpeedScale } from './config.js';
import { makeRng, pickIn, pickInt } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function newWorld(rng, seed) {
  const stars = [];
  const starRng = makeRng(seed * 7919 + 13);
  const starColors = ['#ffffff', '#cfe6ff', '#ffe9a8', '#ffb3c8'];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: starRng() * FIELD.width, y: starRng() * FIELD.height,
      s: starRng() < 0.8 ? 2 : 3, a: 0.4 + starRng() * 0.6,
      tw: 0.5 + starRng() * 2, ph: starRng() * 6,
      c: starColors[Math.floor(starRng() * starColors.length)] });
  }
  return {
    rng, seed, screen: SCREEN_TITLE, time: 0, wave: 1,
    score: 0, best: 0, lives: PLAYER.startLives, shield: false,
    combo: 0, comboTimer: 0, shardsGot: 0, shardsThisWave: 0,
    dronesDown: 0, nearMisses: 0, shotsFired: 0,
    player: { x: FIELD.width / 2, y: FIELD.height - 130, vx: 0, vy: 0,
      radius: PLAYER.radius,
      invulnerable: 0, fireTimer: 0, rapidTimer: 0, magnetTimer: 0,
      thrust: 0, dead: false },
    shards: [], mines: [], drones: [], bolts: [], powerups: [],
    particles: [], texts: [], stars,
    banner: '', bannerTimer: 0, shake: 0, flash: 0,
    mineTimer: 0.4, droneTimer: 2.0, shardTimer: 0.1, powerTimer: 14,
    over: null, // { score, wave, shards, drones, nearMisses } at game over
  };
}

export function startRun(world, wave = 1, score = 0, lives = PLAYER.startLives) {
  world.screen = SCREEN_PLAY;
  world.wave = wave; world.score = score; world.lives = lives;
  world.shield = false; world.combo = 0; world.comboTimer = 0;
  world.shardsGot = 0; world.shardsThisWave = 0; world.dronesDown = 0;
  world.nearMisses = 0; world.shotsFired = 0; world.over = null;
  world.player.x = FIELD.width / 2; world.player.y = FIELD.height - 130;
  world.player.invulnerable = 0; world.player.dead = false;
  world.player.rapidTimer = 0; world.player.magnetTimer = 0;
  world.shards = []; world.mines = []; world.drones = [];
  world.bolts = []; world.powerups = []; world.particles = []; world.texts = [];
  world.mineTimer = 0.3; world.droneTimer = 1.6; world.shardTimer = 0.05;
  world.powerTimer = 14;
  showBanner(world, `WAVE ${wave} — SALVAGE ${waveShardTarget(wave)} SHARDS`);
  seedWaveField(world);
  for (let i = 0; i < 5; i += 1) spawnShard(world, true);
}

function seedWaveField(world) {
  const n = Math.min(3 + world.wave, 8);
  for (let i = 0; i < n; i += 1) spawnMine(world, true);
  for (let i = 0; i < Math.min(1 + world.wave, 5); i += 1) spawnDrone(world, true);
}

function showBanner(world, text) { world.banner = text; world.bannerTimer = 2.4; }

function spawnShard(world, anywhere = false) {
  const { rng } = world;
  world.shards.push({
    x: pickIn(rng, 40, FIELD.width - 40),
    y: anywhere ? pickIn(rng, FIELD.hudHeight + 30, FIELD.height - 120) : -20,
    vy: pickIn(rng, SHARD.driftMin, SHARD.driftMax) * waveSpeedScale(world.wave),
    sway: pickIn(rng, 0, Math.PI * 2), swaySpeed: pickIn(rng, 0.8, 2.0),
    spin: pickIn(rng, 0, Math.PI * 2), kind: rng() < 0.14 ? 'big' : 'small',
  });
}

function spawnMine(world, anywhere = false) {
  const { rng } = world;
  world.mines.push({
    x: pickIn(rng, 40, FIELD.width - 40),
    y: anywhere ? pickIn(rng, FIELD.hudHeight + 40, FIELD.height - 200) : -30,
    vy: pickIn(rng, MINE.driftMin, MINE.driftMax) * waveSpeedScale(world.wave),
    sway: pickIn(rng, 0, Math.PI * 2), swaySpeed: pickIn(rng, 0.5, 1.4),
    spin: pickIn(rng, 0, Math.PI * 2), spinSpeed: pickIn(rng, -1.2, 1.2),
    nearMissed: false, pulse: pickIn(rng, 0, Math.PI * 2),
  });
}

function spawnDrone(world, anywhere = false) {
  const { rng } = world;
  const edge = pickInt(rng, 0, 2); // 0 top, 1 left, 2 right
  const x = edge === 1 ? -30 : edge === 2 ? FIELD.width + 30 : pickIn(rng, 60, FIELD.width - 60);
  const y = edge === 0 ? -30 : pickIn(rng, FIELD.hudHeight + 60, FIELD.height / 2);
  world.drones.push({
    x, y, speed: pickIn(rng, DRONE.speedMin, DRONE.speedMax) * waveSpeedScale(world.wave),
    wobble: pickIn(rng, 0, Math.PI * 2), hits: 0,
  });
}

function spawnPowerup(world, x, y) {
  const kinds = ['shield', 'rapid', 'magnet'];
  world.powerups.push({ x, y, vy: 46, kind: kinds[pickInt(world.rng, 0, kinds.length - 1)], spin: 0 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = pickIn(world.rng, speed * 0.3, speed);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: pickIn(world.rng, 0.35, 0.8), maxLife: 0.8, color, size: pickIn(world.rng, 2, 5) });
  }
}

function floatText(world, x, y, text, color) {
  world.texts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

export function comboMultiplier(world) {
  return Math.min(1 + world.combo * COMBO.step, COMBO.maxMultiplier);
}

function addScore(world, base, x, y, label) {
  const mult = comboMultiplier(world);
  const gained = Math.round(base * mult);
  world.score += gained;
  if (x !== undefined) floatText(world, x, y, `${label || ''}+${gained}`, '#ffd94a');
  return gained;
}

function damagePlayer(world) {
  const p = world.player;
  if (p.invulnerable > 0 || world.screen !== SCREEN_PLAY) return;
  if (world.shield) {
    world.shield = false;
    p.invulnerable = 1.2;
    burst(world, p.x, p.y, '#4de3ff', 26, 260);
    floatText(world, p.x, p.y - 30, 'SHIELD DOWN!', '#4de3ff');
    world.shake = 10;
    return;
  }
  world.lives -= 1;
  world.combo = 0; world.comboTimer = 0;
  world.shake = 16; world.flash = 0.35;
  burst(world, p.x, p.y, '#ff5da2', 34, 320);
  if (world.lives <= 0) {
    p.dead = true;
    world.screen = SCREEN_OVER;
    world.over = { score: world.score, wave: world.wave, shards: world.shardsGot,
      drones: world.dronesDown, nearMisses: world.nearMisses };
    if (world.score > world.best) world.best = world.score;
  } else {
    p.invulnerable = PLAYER.invulnerableSeconds;
    // Clear the mines crowding the player so the next life starts fair.
    world.mines = world.mines.filter((m) => Math.hypot(m.x - p.x, m.y - p.y) > 190);
  }
}

function clearWave(world) {
  const bonus = waveClearBonus(world.wave);
  world.score += bonus;
  showBanner(world, `WAVE ${world.wave} CLEAR  +${bonus}`);
  burst(world, world.player.x, world.player.y, '#ffd94a', 40, 340);
  world.wave += 1;
  world.shardsThisWave = 0;
  showBanner(world, `WAVE ${world.wave} — SALVAGE ${waveShardTarget(world.wave)} SHARDS`);
  seedWaveField(world);
}

// Move the player toward a point (mouse) or by keys; fire toward the mouse.
export function steerPlayer(world, input, dt) {
  const p = world.player;
  if (world.screen !== SCREEN_PLAY || p.dead) return;
  const speed = PLAYER.speed;
  let mx = 0; let my = 0;
  if (input.mouseActive) {
    const dx = input.mouseX - p.x; const dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) { mx = dx / d; my = dy / d; }
  }
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my) || 1;
  p.vx = (mx / len) * speed; p.vy = (my / len) * speed;
  p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
  p.y = Math.min(FIELD.height - p.radius, Math.max(FIELD.hudHeight + p.radius, p.y + p.vy * dt));
  p.thrust = Math.hypot(mx, my) > 0.1 ? 1 : 0;
  p.fireTimer -= dt;
  const wantFire = input.firing || input.mouseDown;
  if (wantFire && p.fireTimer <= 0) {
    p.fireTimer = p.rapidTimer > 0 ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
    const tx = input.mouseActive ? input.mouseX : p.x;
    const ty = input.mouseActive ? input.mouseY : p.y - 200;
    const dx = tx - p.x; const dy = ty - p.y;
    const d = Math.hypot(dx, dy) || 1;
    world.bolts.push({ x: p.x + (dx / d) * 22, y: p.y + (dy / d) * 22,
      vx: (dx / d) * BOLT.speed, vy: (dy / d) * BOLT.speed, life: 1.2 });
    world.shotsFired += 1;
  }
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
  for (const pt of world.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const t of world.texts) { t.y -= 34 * dt; t.life -= dt; }
  world.texts = world.texts.filter((t) => t.life > 0);
  if (world.screen !== SCREEN_PLAY) return;
  const p = world.player;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.rapidTimer > 0) p.rapidTimer -= dt;
  if (p.magnetTimer > 0) p.magnetTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  // Spawners keep the field dense as the wave goes on.
  world.shardTimer -= dt;
  if (world.shardTimer <= 0) { spawnShard(world); world.shardTimer = 0.55; }
  world.mineTimer -= dt;
  if (world.mineTimer <= 0 && world.mines.length < waveMineCount(world.wave)) {
    spawnMine(world); world.mineTimer = Math.max(0.5, 1.5 - world.wave * 0.08);
  }
  world.droneTimer -= dt;
  if (world.droneTimer <= 0 && world.drones.length < waveDroneCount(world.wave)) {
    spawnDrone(world); world.droneTimer = Math.max(1.2, 3.2 - world.wave * 0.2);
  }
  world.powerTimer -= dt;
  if (world.powerTimer <= 0) {
    spawnPowerup(world, pickIn(world.rng, 80, FIELD.width - 80), -20);
    world.powerTimer = 16;
  }
  // Shards drift, sway, and get collected — or magnet-pulled when powered.
  for (const s of world.shards) {
    s.y += s.vy * dt; s.spin += dt * 3; s.sway += dt * s.swaySpeed;
    s.x += Math.sin(s.sway) * 22 * dt;
    if (p.magnetTimer > 0) {
      const d = dist(s, p);
      if (d < 260) { s.x += ((p.x - s.x) / d) * 300 * dt; s.y += ((p.y - s.y) / d) * 300 * dt; }
    }
  }
  world.shards = world.shards.filter((s) => s.y < FIELD.height + 30);
  for (const m of world.mines) {
    m.y += m.vy * dt; m.spin += m.spinSpeed * dt; m.sway += dt * m.swaySpeed;
    m.x += Math.sin(m.sway) * 30 * dt; m.pulse += dt * 4;
  }
  world.mines = world.mines.filter((m) => m.y < FIELD.height + 40);
  for (const d of world.drones) {
    d.wobble += dt * 3;
    const dx = p.x - d.x; const dy = p.y - d.y; const dd = Math.hypot(dx, dy) || 1;
    d.x += ((dx / dd) * d.speed + Math.cos(d.wobble) * 40) * dt;
    d.y += ((dy / dd) * d.speed + Math.sin(d.wobble) * 40) * dt;
  }
  for (const b of world.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  world.bolts = world.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < FIELD.width + 20 && b.y > -20 && b.y < FIELD.height + 20);
  for (const u of world.powerups) { u.y += u.vy * dt; u.spin += dt * 4; }
  world.powerups = world.powerups.filter((u) => u.y < FIELD.height + 30);
  // Bolts vs drones: one hit pops a drone, sometimes dropping a power-up.
  for (const b of world.bolts) {
    for (const d of world.drones) {
      if (d.hits >= DRONE.hitsToKill) continue;
      if (dist(b, d) < DRONE.radius + BOLT.radius) {
        b.life = 0; d.hits += 1;
        burst(world, d.x, d.y, '#ff5da2', 18, 240);
        if (d.hits >= DRONE.hitsToKill) {
          world.dronesDown += 1;
          addScore(world, DRONE.score, d.x, d.y, 'DRONE ');
          if (world.rng() < 0.3) spawnPowerup(world, d.x, d.y);
        }
      }
    }
  }
  world.drones = world.drones.filter((d) => d.hits < DRONE.hitsToKill);
  // Shard pickups build the combo; a big shard pays double.
  for (const s of world.shards) {
    if (dist(s, p) < SHARD.radius + PLAYER.radius + 6) {
      s.y = FIELD.height + 99; // collected: swept out below
      world.combo += 1; world.comboTimer = COMBO.windowSeconds;
      world.shardsGot += 1; world.shardsThisWave += 1;
      const base = s.kind === 'big' ? SHARD.score * 2 : SHARD.score;
      addScore(world, base, s.x, s.y - 20, s.kind === 'big' ? 'BIG ' : '');
      burst(world, s.x, s.y, '#ffd94a', s.kind === 'big' ? 16 : 9, 160);
      if (world.shardsThisWave >= waveShardTarget(world.wave)) clearWave(world);
    }
  }
  world.shards = world.shards.filter((s) => s.y < FIELD.height + 30);
  // Power-up pickups: shield blocks one hit, rapid doubles fire rate, magnet pulls shards.
  for (const u of world.powerups) {
    if (dist(u, p) < POWERUP.radius + PLAYER.radius + 6) {
      u.y = FIELD.height + 99;
      if (u.kind === 'shield') { world.shield = true; floatText(world, p.x, p.y - 30, 'SHIELD UP!', '#4de3ff'); }
      if (u.kind === 'rapid') { p.rapidTimer = POWERUP.rapidSeconds; floatText(world, p.x, p.y - 30, 'RAPID FIRE!', '#5dffa0'); }
      if (u.kind === 'magnet') { p.magnetTimer = POWERUP.magnetSeconds; floatText(world, p.x, p.y - 30, 'MAGNET!', '#ffd94a'); }
      burst(world, u.x, u.y, '#4de3ff', 14, 180);
    }
  }
  world.powerups = world.powerups.filter((u) => u.y < FIELD.height + 30);
  // Mines: a graze pays for risk, a touch costs a life.
  for (const m of world.mines) {
    const d = dist(m, p);
    if (!m.nearMissed && d < MINE.nearMissRadius && d >= MINE.radius + PLAYER.radius) {
      m.nearMissed = true;
      world.nearMisses += 1;
      addScore(world, MINE.nearMissScore, m.x, m.y - 24, 'CLOSE CALL ');
    }
    if (d < MINE.radius + PLAYER.radius - 2) {
      const hitX = m.x; const hitY = m.y;
      damagePlayer(world);
      m.y = FIELD.height + 99; // the mine blows up with the hit
      burst(world, hitX, hitY, '#ff4d4d', 22, 280);
      if (world.screen !== SCREEN_PLAY) break;
    }
  }
  world.mines = world.mines.filter((m) => m.y < FIELD.height + 40);
  // Drones ram too: a touch costs a life and pops the drone.
  for (const d of world.drones) {
    if (dist(d, p) < DRONE.radius + PLAYER.radius - 2) {
      d.hits = DRONE.hitsToKill;
      damagePlayer(world);
      burst(world, d.x, d.y, '#ff4d4d', 22, 280);
      if (world.screen !== SCREEN_PLAY) break;
    }
  }
  world.drones = world.drones.filter((d) => d.hits < DRONE.hitsToKill);
}
