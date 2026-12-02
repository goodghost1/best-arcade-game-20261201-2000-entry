// Procedural sound: every effect is a small WebAudio oscillator phrase, so
// the game ships no audio files and never touches the network. Silent until
// the first gesture, and guarded so a headless run never throws.
export function newAudio() {
  return { ctx: null, muted: false };
}

export function unlockAudio(audio) {
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
  } catch { /* no audio in this browser: the game plays silent */ }
}

function blip(audio, freq, endFreq, seconds, type, gainValue) {
  if (!audio.ctx || audio.muted) return;
  try {
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + seconds);
    gain.gain.setValueAtTime(gainValue, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain); gain.connect(audio.ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  } catch { /* ignore: sound is garnish, never a crash */ }
}

export const sfxPickup = (a) => blip(a, 880, 1320, 0.09, 'sine', 0.12);
export const sfxShoot = (a) => blip(a, 720, 240, 0.08, 'square', 0.05);
export const sfxDronePop = (a) => blip(a, 320, 60, 0.18, 'sawtooth', 0.12);
export const sfxHit = (a) => blip(a, 180, 40, 0.35, 'sawtooth', 0.2);
export const sfxWaveClear = (a) => { blip(a, 523, 523, 0.12, 'triangle', 0.14); setTimeout(() => blip(a, 784, 784, 0.16, 'triangle', 0.14), 110); };
export const sfxPower = (a) => blip(a, 440, 880, 0.16, 'triangle', 0.12);
