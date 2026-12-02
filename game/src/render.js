// STARSHARD SALVAGE — every pixel the player sees. All art is drawn with
// canvas paths (no image files): neon vector sprites on a deep-space field,
// and a HUD that always shows score, wave, lives and the wave goal at once.
import { COLORS, FIELD, PLAYER, SHARD, MINE, DRONE, POWERUP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, comboMultiplier } from './world.js';

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  drawBackground(ctx, world);
  if (world.screen === SCREEN_TITLE) { drawTitle(ctx, world); ctx.restore(); return; }
  drawShards(ctx, world);
  drawPowerups(ctx, world);
  drawMines(ctx, world);
  drawDrones(ctx, world);
  drawBolts(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawTexts(ctx, world);
  drawHud(ctx, world);
  if (world.bannerTimer > 0) drawBanner(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,60,90,${world.flash.toFixed(2)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, COLORS.bgDeep); g.addColorStop(0.5, COLORS.bg); g.addColorStop(1, '#0d1233');
  ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Starfield: fixed stars from the world's seed, twinkling with time.
  ctx.save();
  for (const s of world.stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.tw + s.ph));
    ctx.globalAlpha = tw * s.a;
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.restore();
  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 80; x < FIELD.width; x += 80) { ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.height); }
  for (let y = 80; y < FIELD.height; y += 80) { ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); }
  ctx.stroke();
  // A soft nebula wash in two corners for depth.
  const neb = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(150, 700, 320, 'rgba(77,227,255,0.07)');
  neb(1150, 120, 300, 'rgba(255,93,162,0.07)');
}

function diamond(ctx, x, y, r, rot) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.7, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.7, y);
  ctx.closePath();
}

function drawShards(ctx, world) {
  for (const s of world.shards) {
    const r = s.kind === 'big' ? SHARD.radius + 5 : SHARD.radius;
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 2.4);
    glow.addColorStop(0, 'rgba(255,217,74,0.55)'); glow.addColorStop(1, 'rgba(255,217,74,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(s.x - r * 2.4, s.y - r * 2.4, r * 4.8, r * 4.8);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.spin) * 0.5);
    diamond(ctx, 0, 0, r, 0);
    ctx.fillStyle = COLORS.gold; ctx.fill();
    ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2; ctx.stroke();
    diamond(ctx, 0, 0, r * 0.45, 0);
    ctx.fillStyle = '#fff8d6'; ctx.fill();
    ctx.restore();
  }
}

function drawMines(ctx, world) {
  for (const m of world.mines) {
    const pulse = 1 + Math.sin(m.pulse) * 0.08;
    const r = MINE.radius * pulse;
    const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r * 2.2);
    glow.addColorStop(0, 'rgba(255,77,77,0.4)'); glow.addColorStop(1, 'rgba(255,77,77,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(m.x - r * 2.2, m.y - r * 2.2, r * 4.4, r * 4.4);
    ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.spin);
    // Spiked shell: 8 spikes around a dark core with a hot centre.
    ctx.fillStyle = '#2a0e1e';
    ctx.beginPath();
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 === 0 ? r + 9 : r - 2;
      const px = Math.cos(a) * rr; const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#ff2e63'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd2dd'; ctx.fill();
    ctx.restore();
  }
}

function drawDrones(ctx, world) {
  for (const d of world.drones) {
    const ang = Math.atan2(world.player.y - d.y, world.player.x - d.x);
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(ang);
    ctx.fillStyle = '#3d0a1e';
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(-14, -13); ctx.lineTo(-7, 0); ctx.lineTo(-14, 13);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COLORS.magenta; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8fb8'; ctx.fill();
    ctx.restore();
    // A thin aim line tells the player what the drone wants next.
    ctx.save(); ctx.globalAlpha = 0.25; ctx.strokeStyle = COLORS.magenta; ctx.lineWidth = 1;
    ctx.setLineDash([4, 8]);
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(world.player.x, world.player.y); ctx.stroke();
    ctx.restore();
  }
}

function drawBolts(ctx, world) {
  for (const b of world.bolts) {
    ctx.save();
    ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  }
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (p.dead || world.screen === SCREEN_OVER) return;
  if (p.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) return; // blink while invulnerable
  ctx.save(); ctx.translate(p.x, p.y);
  const ang = Math.atan2(p.vy, p.vx);
  ctx.rotate(Math.abs(p.vx) + Math.abs(p.vy) > 10 ? ang : -Math.PI / 2);
  // Engine flame.
  if (p.thrust > 0) {
    const fl = 14 + Math.sin(world.time * 40) * 5;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-12 - fl, 0); ctx.lineTo(-12, 6); ctx.closePath(); ctx.fill();
  }
  // Salvage skiff: swept hull, cyan canopy, gold trim.
  ctx.fillStyle = '#123a5e';
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-12, -13); ctx.lineTo(-6, 0); ctx.lineTo(-12, 13);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(4, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.cyan; ctx.fill();
  ctx.restore();
  if (world.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(77,227,255,0.85)'; ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]); ctx.lineDashOffset = -world.time * 40;
    ctx.beginPath(); ctx.arc(p.x, p.y, PLAYER.radius + 12, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (p.magnetTimer > 0 || p.rapidTimer > 0) {
    ctx.save();
    ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#5dffa0';
    const label = p.rapidTimer > 0 && p.magnetTimer > 0 ? 'RAPID + MAGNET'
      : p.rapidTimer > 0 ? `RAPID ${Math.ceil(p.rapidTimer)}s` : `MAGNET ${Math.ceil(p.magnetTimer)}s`;
    ctx.fillText(label, p.x, p.y + 34);
    ctx.restore();
  }
}

function drawPowerups(ctx, world) {
  for (const u of world.powerups) {
    const colors = { shield: '#4de3ff', rapid: '#5dffa0', magnet: '#ffd94a' };
    const letters = { shield: 'S', rapid: 'R', magnet: 'M' };
    ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(Math.sin(u.spin) * 0.3);
    ctx.beginPath(); ctx.arc(0, 0, POWERUP.radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1a33'; ctx.fill();
    ctx.strokeStyle = colors[u.kind]; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = colors[u.kind]; ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(letters[u.kind], 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawTexts(ctx, world) {
  ctx.save(); ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
  for (const t of world.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: wave + goal left, score centre, lives right — always on screen.
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.hudHeight);
  ctx.strokeStyle = 'rgba(90,140,255,0.35)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, FIELD.hudHeight + 0.5); ctx.lineTo(FIELD.width, FIELD.hudHeight + 0.5); ctx.stroke();
  ctx.textBaseline = 'middle';
  // Left: wave number + shard goal with a progress bar.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.white; ctx.font = 'bold 26px monospace';
  ctx.fillText(`WAVE ${world.wave}`, 22, 26);
  ctx.fillStyle = COLORS.dim; ctx.font = 'bold 14px monospace';
  const target = 8 + world.wave * 2;
  ctx.fillText(`SHARDS ${world.shardsThisWave}/${target}`, 22, 54);
  ctx.fillStyle = '#16224d'; ctx.fillRect(150, 46, 130, 12);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(150, 46, 130 * Math.min(1, world.shardsThisWave / target), 12);
  // Centre: score, big, with the combo multiplier under it.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 34px monospace';
  ctx.fillText(world.score.toLocaleString('en-US'), FIELD.width / 2, 28);
  ctx.font = 'bold 14px monospace';
  if (world.combo >= 3) {
    ctx.fillStyle = COLORS.magenta;
    ctx.fillText(`COMBO x${comboMultiplier(world).toFixed(1)}  —  ${world.combo} IN A ROW`, FIELD.width / 2, 56);
  } else {
    ctx.fillStyle = COLORS.dim;
    ctx.fillText('SCORE', FIELD.width / 2, 56);
  }
  // Right: hull hearts + shield, and the wave's drone tally.
  ctx.textAlign = 'right';
  ctx.font = '28px monospace';
  let hearts = '';
  for (let i = 0; i < PLAYER.startLives; i += 1) hearts += i < world.lives ? '♥' : '♡';
  ctx.fillStyle = world.lives === 1 ? COLORS.red : '#ff5d7e';
  ctx.fillText(hearts, FIELD.width - 22, 26);
  ctx.fillStyle = COLORS.dim; ctx.font = 'bold 14px monospace';
  ctx.fillText(world.shield ? 'SHIELD ●' : 'SHIELD ○', FIELD.width - 22, 54);
  ctx.fillStyle = COLORS.dim; ctx.font = 'bold 13px monospace';
  ctx.fillText(`DRONES DOWN ${world.dronesDown}`, FIELD.width - 170, 54);
  ctx.restore();
}

function drawBanner(ctx, world) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px monospace';
  ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.white;
  ctx.fillText(world.banner, FIELD.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, world) {
  // Demo field behind the title: drifting shards and mines, no player.
  drawShards(ctx, world);
  drawMines(ctx, world);
  drawParticles(ctx, world);
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = COLORS.gold; ctx.shadowBlur = 26;
  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 72px monospace';
  ctx.fillText('STARSHARD', FIELD.width / 2, 218);
  ctx.fillStyle = COLORS.cyan; ctx.font = 'bold 72px monospace';
  ctx.fillText('SALVAGE', FIELD.width / 2, 296);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.white; ctx.font = 'bold 22px monospace';
  ctx.fillText('Fly the skiff. Grab the shards. Dodge the mines. Pop the drones.', FIELD.width / 2, 372);
  ctx.fillStyle = COLORS.dim; ctx.font = '18px monospace';
  ctx.fillText('MOUSE or WASD / ARROWS to fly  •  SPACE or CLICK to fire  •  Graze a mine: +25 CLOSE CALL', FIELD.width / 2, 420);
  ctx.fillText('Chain shard pickups for a combo multiplier up to x3.0  •  Clear the shard goal to warp to the next wave.', FIELD.width / 2, 448);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.green; ctx.font = 'bold 26px monospace';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 520);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.gold; ctx.font = 'bold 20px monospace';
    ctx.fillText(`BEST SALVAGE  ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 572);
  }
  ctx.fillStyle = COLORS.dim; ctx.font = '15px monospace';
  ctx.fillText('3 HULL  •  SHIELD / RAPID / MAGNET power-ups drop from drones  •  An original arcade game — no network, no library', FIELD.width / 2, 640);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const o = world.over;
  ctx.save();
  ctx.fillStyle = 'rgba(5,7,15,0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = COLORS.red; ctx.shadowBlur = 24;
  ctx.fillStyle = '#ff5d7e'; ctx.font = 'bold 68px monospace';
  ctx.fillText('GAME OVER', FIELD.width / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim; ctx.font = 'bold 20px monospace';
  ctx.fillText('THE SKIFF IS SCRAP — THE SALVAGE RUN ENDS HERE', FIELD.width / 2, 272);
  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 30px monospace';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 340);
  ctx.fillStyle = COLORS.white; ctx.font = 'bold 64px monospace';
  ctx.fillText(o.score.toLocaleString('en-US'), FIELD.width / 2, 402);
  ctx.fillStyle = COLORS.white; ctx.font = 'bold 22px monospace';
  ctx.fillText(`WAVE ${o.wave}   •   ${o.shards} SHARDS SALVAGED   •   ${o.drones} DRONES DOWN   •   ${o.nearMisses} CLOSE CALLS`, FIELD.width / 2, 478);
  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 22px monospace';
  ctx.fillText(`BEST  ${world.best.toLocaleString('en-US')}`, FIELD.width / 2, 522);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.green; ctx.font = 'bold 26px monospace';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', FIELD.width / 2, 592);
  ctx.restore();
}
