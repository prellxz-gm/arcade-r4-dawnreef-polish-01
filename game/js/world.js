// Dawnreef Ember — Polished: the world model and its rules.
// One job: state, spawning, movement, collisions, combo, waves, dive, dash.
// Rendering lives in render.js; this file never touches the canvas.

import { VIEW, PLAYER, SPARKS, EELS, WAVES, COMBO } from './config.js';

/** Small deterministic RNG so staged screenshots are reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createState(seed = 20261202) {
  return {
    rng: mulberry32(seed),
    time: 0,
    phase: 'play',            // 'play' | 'over'
    score: 0,
    best: 0,
    wave: 1,
    hearts: PLAYER.maxHearts,
    combo: 1,
    comboMeter: 0,            // 0..1, drains when idle
    comboTimer: 0,
    sparksCollected: 0,
    sparksTotal: WAVES.startSparks,
    diveCount: 0,
    dashCount: 0,
    shake: 0,
    flash: null,              // { text, sub, t, ttl } big centre popup
    player: {
      x: VIEW.width * 0.5, y: VIEW.height * 0.55,
      vx: 0, vy: 0, angle: 0, flap: 0,
      dashT: 0, dashCd: 0, diveT: 0, diveCd: 0,
      invulnT: 0, hurtT: 0, trail: [],   // dash ribbon points
    },
    sparks: [],
    eels: [],
    diveTrail: [],            // sparks swallowed by the current dive
  };
}

function rand(state, lo, hi) { return lo + state.rng() * (hi - lo); }

/** Lay a dense ribbon of sparks across the mid-frame, plus a golden x3 cluster and a pulsing 5x ember-orb. */
export function spawnWave(state) {
  const total = WAVES.startSparks + (state.wave - 1) * WAVES.sparksPerWave;
  state.sparksTotal = total;
  state.sparks = [];
  // Dense mid-frame ribbon: a sine band across the middle third, sparks close together.
  const ribbonY = VIEW.height * 0.52;
  for (let i = 0; i < SPARKS.ribbonCount; i++) {
    const t = i / (SPARKS.ribbonCount - 1);
    const x = 90 + t * (VIEW.width - 180);
    const y = ribbonY + Math.sin(t * Math.PI * 2.2) * 62 + rand(state, -14, 14);
    state.sparks.push({ x, y, kind: 'spark', r: SPARKS.radius, pulse: rand(state, 0, 6.28), taken: false });
  }
  // Second, lower ribbon so the mid-frame never looks empty.
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const x = 160 + t * (VIEW.width - 320);
    const y = VIEW.height * 0.68 + Math.sin(t * Math.PI * 1.6 + 1.2) * 34 + rand(state, -10, 10);
    state.sparks.push({ x, y, kind: 'spark', r: SPARKS.radius, pulse: rand(state, 0, 6.28), taken: false });
  }
  // Golden x3 cluster: three big orbs tight together, mid-frame right of centre.
  const cx = VIEW.width * 0.66, cy = VIEW.height * 0.46;
  for (const [dx, dy] of [[-26, 8], [0, -16], [26, 10]]) {
    state.sparks.push({ x: cx + dx, y: cy + dy, kind: 'cluster', r: SPARKS.clusterRadius, pulse: rand(state, 0, 6.28), taken: false });
  }
  // Pulsing 5x ember-orb, mid-frame left.
  state.sparks.push({ x: VIEW.width * 0.24, y: VIEW.height * 0.4, kind: 'ember', r: SPARKS.emberRadius, pulse: 0, taken: false });
  // Scatter the rest to fill the wave quota.
  while (state.sparks.length < total) {
    state.sparks.push({
      x: rand(state, 70, VIEW.width - 70),
      y: rand(state, 130, VIEW.height - 170),
      kind: 'spark', r: SPARKS.radius, pulse: rand(state, 0, 6.28), taken: false,
    });
  }
  // Ash-eels for this wave.
  const eelCount = Math.min(WAVES.maxEels, WAVES.startEels + (state.wave - 1) * WAVES.eelsPerWave);
  state.eels = [];
  for (let i = 0; i < eelCount; i++) {
    const fromLeft = i % 2 === 0;
    state.eels.push({
      x: fromLeft ? -60 : VIEW.width + 60,
      y: rand(state, 180, VIEW.height - 220),
      angle: fromLeft ? 0 : Math.PI,
      mode: 'cruise',          // 'cruise' | 'telegraph' | 'lunge'
      modeT: rand(state, 1.2, 2.4),
      lungeAngle: 0,
      trail: [],
      hurtCd: 0,
    });
  }
}

function startWave(state) {
  spawnWave(state);
}

/** Points the moth earns for one pickup, before the combo multiplier. */
function sparkBase(kind) {
  if (kind === 'cluster') return SPARKS.clusterValue;
  if (kind === 'ember') return SPARKS.emberValue;
  return SPARKS.baseValue;
}

export function collectSpark(state, spark) {
  spark.taken = true;
  state.sparksCollected++;
  // Chain pickups: each pickup inside the window raises the multiplier, up to x5.
  state.comboTimer = COMBO.window;
  state.comboMeter = Math.min(1, state.comboMeter + 0.34);
  if (state.comboMeter >= 1) {
    state.combo = Math.min(COMBO.max, state.combo + 1);
    state.comboMeter = 0;
  }
  const gained = sparkBase(spark.kind) * state.combo;
  state.score += gained;
  return gained;
}

function startDash(state) {
  const p = state.player;
  if (p.dashCd > 0 || p.dashT > 0) return false;
  p.dashT = PLAYER.dashTime;
  p.dashCd = PLAYER.dashCooldown;
  p.invulnT = Math.max(p.invulnT, PLAYER.dashInvuln);
  p.trail = [];
  state.dashCount++;
  state.shake = Math.max(state.shake, 7);
  state.flash = { text: 'DASH!', sub: '', t: 0, ttl: 0.55 };
  return true;
}

function startDive(state) {
  const p = state.player;
  if (p.diveCd > 0 || p.diveT > 0) return false;
  p.diveT = PLAYER.diveTime;
  p.diveCd = PLAYER.diveCooldown;
  state.diveTrail = [];
  return true;
}

/** A dive that swallows 3+ sparks erupts: ring burst, popup, bonus score. */
function resolveDive(state) {
  const swallowed = state.diveTrail.length;
  if (swallowed >= 3) {
    const bonus = 100 * state.combo + swallowed * 20;
    state.score += bonus;
    state.diveCount++;
    state.flash = { text: 'x3 DIVE!', sub: `+${bonus}  ·  ${swallowed} sparks in one dive`, t: 0, ttl: 1.1 };
    state.shake = Math.max(state.shake, 9);
    return { burst: true, x: state.player.x, y: state.player.y, bonus };
  }
  return { burst: false };
}

function damagePlayer(state) {
  const p = state.player;
  if (p.invulnT > 0 || p.hurtT > 0) return;
  state.hearts -= 1;
  p.hurtT = 1.4;
  p.invulnT = 1.4;
  state.combo = 1;
  state.comboMeter = 0;
  state.shake = Math.max(state.shake, 10);
  state.flash = { text: 'OUCH!', sub: state.hearts > 0 ? `${state.hearts} ${state.hearts === 1 ? 'heart' : 'hearts'} left` : '', t: 0, ttl: 0.8 };
  if (state.hearts <= 0) {
    state.phase = 'over';
    state.best = Math.max(state.best, state.score);
  }
}

function updateEel(state, eel, dt) {
  const p = state.player;
  eel.modeT -= dt;
  eel.hurtCd = Math.max(0, eel.hurtCd - dt);
  const dx = p.x - eel.x, dy = p.y - eel.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (eel.mode === 'cruise') {
    // Drift toward the moth, slowly; telegraph when close enough to threaten.
    eel.angle = Math.atan2(dy, dx);
    const speed = EELS.cruiseSpeed + state.wave * 12;
    eel.x += Math.cos(eel.angle) * speed * dt;
    eel.y += Math.sin(eel.angle) * speed * dt;
    if (eel.modeT <= 0 && dist < 420) {
      eel.mode = 'telegraph';
      eel.modeT = EELS.telegraphTime;
    } else if (eel.modeT <= 0) {
      eel.modeT = 1.5;
    }
  } else if (eel.mode === 'telegraph') {
    // Hold still, winding up — the big "!" is drawn by render.js.
    eel.lungeAngle = Math.atan2(dy, dx);
    if (eel.modeT <= 0) {
      eel.mode = 'lunge';
      eel.modeT = 0.55;
    }
  } else {
    eel.x += Math.cos(eel.lungeAngle) * EELS.lungeSpeed * dt;
    eel.y += Math.sin(eel.lungeAngle) * EELS.lungeSpeed * dt;
    if (eel.modeT <= 0) {
      eel.mode = 'cruise';
      eel.modeT = 1.6;
    }
  }
  // Keep eels inside the playfield (above the reef).
  eel.x = Math.max(-80, Math.min(VIEW.width + 80, eel.x));
  eel.y = Math.max(90, Math.min(VIEW.height - 150, eel.y));
  eel.trail.unshift({ x: eel.x, y: eel.y, angle: eel.angle });
  if (eel.trail.length > EELS.segments) eel.trail.pop();
}

export function update(state, input, dt) {
  if (state.phase !== 'play') return;
  state.time += dt;
  const p = state.player;

  // --- combo decay -------------------------------------------------------
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
  } else if (state.comboMeter > 0) {
    state.comboMeter = Math.max(0, state.comboMeter - COMBO.decayPerSecond * dt);
    if (state.comboMeter === 0 && state.combo > 1) state.combo = 1;
  }

  // --- steering ----------------------------------------------------------
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  if (input.mouseActive) {
    const dx = input.mouseX - p.x, dy = input.mouseY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) { mx = dx / d; my = dy / d; }
  }
  const mag = Math.hypot(mx, my) || 1;
  mx /= mag; my /= mag;

  if (input.dashPressed) startDash(state);
  if (input.divePressed) startDive(state);

  // --- dash / dive / cruise velocity ------------------------------------
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.diveCd = Math.max(0, p.diveCd - dt);
  p.invulnT = Math.max(0, p.invulnT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  let speed = PLAYER.speed;
  if (p.dashT > 0) {
    p.dashT -= dt;
    speed = PLAYER.dashSpeed;
    // Face the dash direction; record the ribbon.
    if (Math.hypot(mx, my) > 0.01) p.angle = Math.atan2(my, mx);
    p.trail.push({ x: p.x, y: p.y, t: 0 });
    if (p.trail.length > 26) p.trail.shift();
  } else if (p.diveT > 0) {
    p.diveT -= dt;
    mx = 0; my = 1;           // a dive is always steep and straight down
    speed = PLAYER.diveSpeed;
    p.angle = Math.PI / 2;
    if (p.diveT <= 0) resolveDive(state);
  } else {
    if (Math.hypot(mx, my) > 0.01) p.angle = Math.atan2(my, mx);
    p.trail = p.trail.filter((pt) => (pt.t += dt) < 0.3);
  }
  p.vx = mx * speed;
  p.vy = my * speed;
  p.x = Math.max(40, Math.min(VIEW.width - 40, p.x + p.vx * dt));
  p.y = Math.max(80, Math.min(VIEW.height - 130, p.y + p.vy * dt));
  p.flap += dt * (p.dashT > 0 ? 34 : 11);

  // --- spark pickups -----------------------------------------------------
  for (const s of state.sparks) {
    if (s.taken) continue;
    s.pulse += dt * 3;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < s.r + PLAYER.radius - 6) {
      collectSpark(state, s);
      if (p.diveT > 0) state.diveTrail.push(s);
    }
  }

  // --- eels --------------------------------------------------------------
  for (const eel of state.eels) {
    updateEel(state, eel, dt);
    const d = Math.hypot(eel.x - p.x, eel.y - p.y);
    if (d < EELS.headRadius + PLAYER.radius - 10 && eel.hurtCd <= 0) {
      eel.hurtCd = EELS.contactCooldown;
      damagePlayer(state);
      if (state.phase !== 'play') return;
    }
  }

  // --- wave clear --------------------------------------------------------
  const remaining = state.sparks.filter((s) => !s.taken).length;
  if (remaining === 0) {
    state.score += WAVES.waveClearBonus;
    state.wave += 1;
    state.flash = { text: `WAVE ${state.wave}`, sub: `clear bonus +${WAVES.waveClearBonus}`, t: 0, ttl: 1.0 };
    startWave(state);
  }

  if (state.flash) {
    state.flash.t += dt;
    if (state.flash.t > state.flash.ttl) state.flash = null;
  }
  state.shake = Math.max(0, state.shake - dt * 26);
}

export function resetGame(state) {
  const fresh = createState(20261202);
  fresh.best = state.best;
  Object.assign(state, fresh);
  startWave(state);
}

export function beginGame(state) {
  startWave(state);
}
