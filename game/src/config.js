// STARSHARD SALVAGE — tuning constants. One place holds every number the
// game balances on, so a wave or a score value changes here and nowhere else.
export const FIELD = { width: 1280, height: 800, hudHeight: 72 };
export const PLAYER = {
  radius: 16, speed: 360, fireCooldown: 0.22, rapidCooldown: 0.10,
  invulnerableSeconds: 1.6, startLives: 3,
};
export const SHARD = { radius: 11, score: 100, driftMin: 26, driftMax: 60 };
export const MINE = { radius: 17, nearMissRadius: 52, nearMissScore: 25, driftMin: 55, driftMax: 120 };
export const DRONE = { radius: 16, score: 150, speedMin: 70, speedMax: 150, hitsToKill: 1 };
export const BOLT = { radius: 5, speed: 720 };
export const COMBO = { windowSeconds: 4, step: 0.1, maxMultiplier: 3 };
export const POWERUP = { shieldSeconds: 0, rapidSeconds: 8, magnetSeconds: 6, radius: 13 };
// Wave W fields this many mines and drones, and asks for this many shards to clear.
export const waveMineCount = (wave) => Math.min(4 + wave * 2, 22);
export const waveDroneCount = (wave) => Math.min(2 + wave, 12);
export const waveShardTarget = (wave) => 8 + wave * 2;
export const waveClearBonus = (wave) => 250 * wave;
export const waveSpeedScale = (wave) => 1 + (wave - 1) * 0.09;
export const COLORS = {
  bg: '#0a0e27', bgDeep: '#05070f', grid: 'rgba(90,140,255,0.10)',
  gold: '#ffd94a', goldDim: '#b8912a', cyan: '#4de3ff', magenta: '#ff5da2',
  red: '#ff4d4d', green: '#5dffa0', white: '#f2f6ff', dim: '#8fa3d9',
};
