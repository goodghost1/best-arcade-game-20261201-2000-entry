// STARSHARD SALVAGE — boot and main loop. ?shot=title|cover|play|over renders
// one staged scene (see shots.js); otherwise the game runs live: title, then
// play on Enter/click, then game over, then Enter to fly again.
import { FIELD } from './config.js';
import { attachInput, newInput } from './input.js';
import { newWorld, startRun, steerPlayer, updateWorld,
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { drawWorld } from './render.js';
import { makeRng } from './random.js';
import { sceneWorld } from './shots.js';
import { newAudio, unlockAudio, sfxHit, sfxPickup, sfxPower,
  sfxShoot, sfxWaveClear, sfxDronePop } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const input = newInput();
attachInput(input, canvas);
const audio = newAudio();

// Best salvage survives between runs in this browser.
function loadBest() {
  try { return Number(window.localStorage.getItem('starshard-best') || 0) || 0; }
  catch { return 0; }
}
function saveBest(best) {
  try { window.localStorage.setItem('starshard-best', String(best)); } catch { /* private mode */ }
}

if (shot) {
  // A staged scene: play the real rules forward, render once, hold the frame.
  const world = sceneWorld(shot);
  world.best = Math.max(world.best, loadBest());
  drawWorld(ctx, world);
  window.__starshard = { world, shot }; // test hook: lets a play-test read the state
} else {
  const world = newWorld(makeRng((Math.random() * 1e9) | 0), 0);
  world.best = loadBest();
  window.__starshard = { world, shot: null };
  let last = performance.now();
  let prevScore = 0; let prevLives = 3; let prevWave = 1; let prevDrones = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    unlockAudio(audio);
    if (world.screen === SCREEN_TITLE && (input.pressedEnter || input.mouseDown)) {
      startRun(world, 1, 0, 3);
      prevScore = 0; prevLives = 3; prevWave = 1; prevDrones = 0;
    } else if (world.screen === SCREEN_OVER && input.pressedEnter) {
      saveBest(world.best);
      startRun(world, 1, 0, 3);
      prevScore = 0; prevLives = 3; prevWave = 1; prevDrones = 0;
    }
    input.pressedEnter = false; input.mouseDown = false;
    if (world.screen === SCREEN_PLAY) {
      const before = world.bolts.length;
      steerPlayer(world, input, dt);
      if (world.bolts.length > before) sfxShoot(audio);
      updateWorld(world, dt);
      if (world.score > prevScore && world.shardsGot > 0) sfxPickup(audio);
      if (world.dronesDown > prevDrones) sfxDronePop(audio);
      if (world.lives < prevLives) sfxHit(audio);
      if (world.wave > prevWave) sfxWaveClear(audio);
      if (world.shield && prevLives === world.lives) { /* shield held */ }
      prevScore = world.score; prevLives = world.lives; prevWave = world.wave; prevDrones = world.dronesDown;
      if (world.screen === SCREEN_OVER) saveBest(world.best);
    } else {
      updateWorld(world, dt); // title starfield twinkle + particles settle
    }
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
