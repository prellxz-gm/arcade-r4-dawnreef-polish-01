// Dawnreef Ember — Polished: the game loop and its staged scenes.
// One job: boot the canvas, run the frame loop, and build the demo /
// screenshot scenes from the same world and render code real play uses.

import { VIEW, DEMO } from './config.js';
import { createState, beginGame, update, resetGame } from './world.js';
import { drawGame } from './render.js';
import { createInput, attachInput, consumePresses } from './input.js';
import { createParticles, updateParticles, spawnRing, spawnBurst } from './particles.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = createState();
const input = createInput();
const particles = createParticles();
attachInput(input, canvas);
beginGame(state);

const params = new URLSearchParams(window.location.search);

/** Stage a frozen, deterministic scene for a screenshot. All scenes use the
 *  real world + render code, only the state is arranged by hand. */
function stageShot(kind) {
  state.time = 4.2;
  state.wave = kind === 'cover' ? 3 : 2;
  state.score = kind === 'cover' ? 1240 : kind === 'dash' ? 980 : 1610;
  state.combo = kind === 'cover' ? 3 : 2;
  state.comboMeter = 0.6;
  state.sparksCollected = kind === 'cover' ? 41 : kind === 'dash' ? 22 : 37;
  state.hearts = 3;
  beginGame(state);
  // Re-assert the wave after beginGame so the staged wave number holds.
  state.wave = kind === 'cover' ? 3 : 2;
  const p = state.player;

  if (kind === 'cover') {
    // Big moth, centre-left, mid-frame dense with sparks; an eel telegraphing "!" nearby.
    p.x = 470; p.y = 380; p.angle = 0.12; p.flap = 1.2;
    const eel = state.eels[0];
    eel.x = 830; eel.y = 330; eel.mode = 'telegraph'; eel.modeT = 0.7;
    eel.lungeAngle = Math.atan2(p.y - eel.y, p.x - eel.x);
    eel.trail = [];
    for (let i = 0; i < 7; i++) {
      eel.trail.push({ x: eel.x + 16 * i, y: eel.y + Math.sin(i) * 6, angle: Math.PI });
    }
    const eel2 = state.eels[1];
    eel2.x = 1050; eel2.y = 520; eel2.mode = 'cruise';
    eel2.trail = [];
    for (let i = 0; i < 7; i++) eel2.trail.push({ x: eel2.x + 15 * i, y: eel2.y, angle: Math.PI });
  } else if (kind === 'dash') {
    // Mid-dash: a thick fire ribbon behind the moth, DASH! bursting, screen shake.
    p.x = 640; p.y = 360; p.angle = 0.05; p.flap = 2.0;
    p.dashT = 0.12; p.dashCd = 1.0; p.invulnT = 0.4;
    p.trail = [];
    for (let i = 0; i < 24; i++) {
      p.trail.push({ x: 640 - i * 15, y: 360 - Math.sin(i * 0.3) * 10 - i * 1.2, t: i * 0.008 });
    }
    state.flash = { text: 'DASH!', sub: '', t: 0.12, ttl: 0.55 };
    state.shake = 6;
    spawnBurst(particles, 560, 352, 'ember', 12, 180);
    spawnBurst(particles, 500, 344, 'spark', 8, 140);
  } else if (kind === 'dive') {
    // Ember dive just erupted: ring burst mid-expansion, x3 DIVE! popup, bonus banked.
    p.x = 700; p.y = 470; p.angle = Math.PI / 2; p.flap = 1.6;
    p.diveT = 0.1; p.diveCd = 0;
    state.diveCount = 1;
    state.flash = { text: 'x3 DIVE!', sub: '+360  ·  3 sparks in one dive', t: 0.2, ttl: 1.1 };
    spawnRing(particles, 700, 430);
    for (const pt of particles.list) pt.t = 0.28; // ring half-grown in the shot
    spawnBurst(particles, 700, 430, 'spark', 10, 200);
    // Swallow the cluster sparks right where the moth dived through.
    for (const s of state.sparks) {
      if (Math.hypot(s.x - 700, s.y - 430) < 90) s.taken = true;
    }
    state.shake = 5;
  }
  drawGame(ctx, state, particles);
}

/** The game-over demo: score from the URL (2710), best 3250 — never 1840. */
function stageGameOver() {
  const score = Number(params.get('score')) || DEMO.overScore;
  state.phase = 'over';
  state.score = score;
  state.best = DEMO.overBest;
  state.wave = DEMO.overWave;
  state.sparksCollected = DEMO.overSparks;
  state.sparksTotal = 58;
  state.hearts = 0;
  state.combo = 1;
  state.time = 6;
  drawGame(ctx, state, particles);
}

const shot = params.get('shot');
const demo = params.get('demo');
if (shot === 'cover' || shot === 'dash' || shot === 'dive') {
  stageShot(shot);
} else if (demo === 'over') {
  stageGameOver();
} else {
  // ---- live play --------------------------------------------------------
  let last = performance.now();
  let prevScore = 0;
  let prevHearts = state.hearts;
  let prevWave = state.wave;
  let prevDash = 0;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const pressed = consumePresses(input);
    if (state.phase === 'over' && pressed.restart) {
      resetGame(state);
      prevScore = 0; prevHearts = state.hearts; prevWave = state.wave;
    }
    if (state.phase === 'play') {
      update(state, { ...input, dashPressed: pressed.dash, divePressed: pressed.dive }, dt);
      updateParticles(particles, dt);
      if (state.score > prevScore) { sfx.pickup(state.combo); prevScore = state.score; }
      if (state.hearts < prevHearts) { sfx.hurt(); prevHearts = state.hearts; }
      if (state.wave > prevWave) { sfx.wave(); prevWave = state.wave; }
      if (state.dashCount > prevDash) { sfx.dash(); prevDash = state.dashCount; }
    }
    drawGame(ctx, state, particles);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Test hook for the maker's own Playwright checks: read-only state snapshot.
window.__game = {
  state: () => ({
    phase: state.phase, score: state.score, best: state.best,
    wave: state.wave, hearts: state.hearts,
    sparksCollected: state.sparksCollected, sparksTotal: state.sparksTotal,
    combo: state.combo,
  }),
};
