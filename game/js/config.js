// Dawnreef Ember — Polished: tuning constants for the whole game.
// One job: every number the game balances on lives here, nowhere else.

export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  wingspan: 104,          // big moth: ~100px across, readable at a glance
  bodyRadius: 15,
  speed: 330,             // px/s cruise
  dashSpeed: 950,         // px/s during a dash burst
  dashTime: 0.22,         // seconds of burst
  dashCooldown: 1.6,      // seconds before the next dash
  dashInvuln: 0.45,       // seconds of invulnerability after a dash starts
  diveSpeed: 720,         // px/s straight down during an ember dive
  diveTime: 0.55,         // seconds a dive lasts
  diveCooldown: 2.2,
  radius: 34,             // collision radius (smaller than the wings)
  maxHearts: 3,
};

export const SPARKS = {
  radius: 13,
  clusterRadius: 26,      // golden x3 cluster orb radius
  emberRadius: 17,        // pulsing 5x ember-orb radius
  baseValue: 10,
  clusterValue: 30,       // x3 cluster orb
  emberValue: 50,         // 5x ember-orb
  ribbonCount: 26,        // sparks laid along a mid-frame ribbon
  scatterCount: 10,
};

export const EELS = {
  segments: 7,
  segmentGap: 15,
  headRadius: 17,
  telegraphTime: 0.9,     // seconds the big "!" shows before the lunge
  lungeSpeed: 520,
  cruiseSpeed: 95,
  contactCooldown: 1.2,   // seconds of mercy after a hit
};

export const WAVES = {
  startSparks: 34,
  sparksPerWave: 6,
  startEels: 2,
  eelsPerWave: 1,
  maxEels: 6,
  waveClearBonus: 150,
};

export const COMBO = {
  max: 5,                 // x1 .. x5
  window: 2.6,            // seconds between pickups to keep the chain
  decayPerSecond: 0.45,   // combo meter drains when idle
};

export const COLORS = {
  skyTop: '#ffd9a0',
  skyMid: '#ffb26b',
  skyLow: '#3f8f8a',
  sunCore: '#fff3c4',
  sunHalo: '#ffcf6e',
  reef: '#0d3f3c',
  reefEdge: '#14655e',
  mothWing: '#ff9a1f',
  mothWingDeep: '#c85a00',
  mothOutline: '#2a1200',
  mothRim: '#ffe9a8',
  mothBody: '#fff1b8',
  sparkGold: '#ffd23e',
  sparkCore: '#fff7c0',
  eelBody: '#1c1a24',
  eelBelly: '#3a3348',
  eelEye: '#ff2e2e',
  hudInk: '#2a1200',
  hudPanel: 'rgba(20, 8, 0, 0.42)',
};

export const DEMO = { overScore: 2710, overBest: 3250, overWave: 4, overSparks: 58 };
