// Dawnreef Ember — Polished: everything the player sees.
// One job: draw the sky, reef, moth, sparks, eels, particles and HUD.
// It never changes game state; world.js owns the rules.

import { VIEW, PLAYER, SPARKS, EELS, COLORS } from './config.js';
import { spawnBurst } from './particles.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.45, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun disc with halo, high right.
  const sx = VIEW.width * 0.8, sy = 128;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
  halo.addColorStop(0, 'rgba(255, 243, 196, 0.95)');
  halo.addColorStop(0.35, 'rgba(255, 207, 110, 0.55)');
  halo.addColorStop(1, 'rgba(255, 207, 110, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = COLORS.sunCore;
  ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();

  // God rays fanning down from the sun.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 5; i++) {
    const a = 0.5 + i * 0.22;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * 620, sy + Math.sin(a) * 620);
    ctx.lineTo(sx + Math.cos(a + 0.08) * 620, sy + Math.sin(a + 0.08) * 620);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Thin drifting cloud layers.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#fff2d6';
  const t = state.time * 6;
  for (const [baseX, y, w] of [[120, 92, 260], [640, 66, 320], [1020, 190, 240], [300, 220, 200]]) {
    const x = ((baseX + t) % (VIEW.width + 340)) - 170;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40, y + 8, w / 3, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A few LARGE dark-teal coral silhouettes — never a busy row of small V shapes. */
function drawReef(ctx) {
  ctx.fillStyle = COLORS.reef;
  // Left giant fan coral.
  ctx.beginPath();
  ctx.moveTo(60, VIEW.height);
  ctx.quadraticCurveTo(40, 560, 150, 520);
  ctx.quadraticCurveTo(230, 540, 260, 640);
  ctx.quadraticCurveTo(300, 600, 330, VIEW.height);
  ctx.closePath(); ctx.fill();
  // Centre brain coral mound.
  ctx.beginPath();
  ctx.moveTo(480, VIEW.height);
  ctx.quadraticCurveTo(500, 590, 620, 575);
  ctx.quadraticCurveTo(740, 585, 780, VIEW.height);
  ctx.closePath(); ctx.fill();
  // Right tall staghorn, one big fork only.
  ctx.beginPath();
  ctx.moveTo(1010, VIEW.height);
  ctx.quadraticCurveTo(1000, 560, 1080, 520);
  ctx.quadraticCurveTo(1120, 500, 1150, 540);
  ctx.quadraticCurveTo(1180, 570, 1210, VIEW.height);
  ctx.closePath(); ctx.fill();
  // Dark floor band.
  ctx.fillRect(0, VIEW.height - 26, VIEW.width, 26);
  // Rim light on the coral tops so the silhouettes read against the sky.
  ctx.strokeStyle = COLORS.reefEdge;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(60, VIEW.height - 4);
  ctx.quadraticCurveTo(40, 560, 150, 520);
  ctx.quadraticCurveTo(230, 540, 260, 640);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(500, 596);
  ctx.quadraticCurveTo(620, 575, 740, 592);
  ctx.stroke();
}

function drawSpark(ctx, s) {
  const pulse = 1 + Math.sin(s.pulse) * 0.12;
  const r = s.r * pulse;
  const glow = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r * 3.2);
  glow.addColorStop(0, 'rgba(255, 210, 62, 0.85)');
  glow.addColorStop(0.4, 'rgba(255, 178, 44, 0.28)');
  glow.addColorStop(1, 'rgba(255, 178, 44, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sparkGold;
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.sparkCore;
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  if (s.kind === 'cluster') {
    ctx.fillStyle = '#7a2d00';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x3', s.x, s.y - r - 6);
  } else if (s.kind === 'ember') {
    ctx.fillStyle = '#7a2d00';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('5x', s.x, s.y - r - 8);
    ctx.strokeStyle = 'rgba(255, 120, 20, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 6 + Math.sin(s.pulse) * 3, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawEel(ctx, eel) {
  // Segmented body along the trail, darkest at the tail.
  for (let i = eel.trail.length - 1; i >= 0; i--) {
    const pt = eel.trail[i];
    const f = i / Math.max(1, eel.trail.length - 1);
    const r = EELS.headRadius * (1 - f * 0.55);
    ctx.fillStyle = i === 0 ? COLORS.eelBody : COLORS.eelBelly;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
    if (i > 0) {
      ctx.strokeStyle = 'rgba(255, 60, 60, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r - 3, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // Head: red eyes.
  const head = eel.trail[0];
  if (head) {
    const ex = Math.cos(head.angle), ey = Math.sin(head.angle);
    const px = -ey, py = ex;
    for (const side of [-1, 1]) {
      ctx.fillStyle = COLORS.eelEye;
      ctx.beginPath();
      ctx.arc(head.x + ex * 8 + px * 8 * side, head.y + ey * 8 + py * 8 * side, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Telegraph: a huge "!" above the head while it winds up to lunge.
  if (eel.mode === 'telegraph') {
    const blink = Math.sin(eel.modeT * 18) > -0.4;
    if (blink) {
      ctx.save();
      ctx.font = '900 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#fff';
      ctx.fillStyle = '#ff2020';
      const ty = eel.y - 52;
      ctx.strokeText('!', eel.x, ty);
      ctx.fillText('!', eel.x, ty);
      ctx.restore();
    }
  }
}

function drawMoth(ctx, state) {
  const p = state.player;
  const flap = Math.sin(p.flap) * 0.5;
  const blink = p.hurtT > 0 && Math.floor(p.hurtT * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (blink) ctx.globalAlpha = 0.35;

  // Glow behind the body so the moth reads against the bright sky.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 86);
  glow.addColorStop(0, 'rgba(255, 220, 120, 0.75)');
  glow.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, Math.PI * 2); ctx.fill();

  // Wings: amber with a THICK dark outline and a bright rim — the contrast fix.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.rotate(flap * 0.35 * side);
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-58, -34, -52, -8);
    ctx.quadraticCurveTo(-30, -46, 6, -26);
    ctx.quadraticCurveTo(34, -18, 30, -2);
    ctx.closePath();
    ctx.fillStyle = COLORS.mothWing;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = COLORS.mothOutline;
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.mothRim;
    ctx.stroke();
    // Wing spots.
    ctx.fillStyle = COLORS.mothWingDeep;
    ctx.beginPath(); ctx.arc(-26, -16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -14, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Lower wings, smaller.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(1, side);
    ctx.rotate(-flap * 0.3 * side);
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(-34, 26, -40, 12);
    ctx.quadraticCurveTo(-18, 34, 8, 18);
    ctx.closePath();
    ctx.fillStyle = COLORS.mothWingDeep;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = COLORS.mothOutline;
    ctx.stroke();
    ctx.restore();
  }
  // Glowing body + antennae.
  ctx.fillStyle = COLORS.mothBody;
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = COLORS.mothOutline;
  ctx.stroke();
  ctx.strokeStyle = COLORS.mothOutline;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(16, -4); ctx.quadraticCurveTo(30, -16, 38, -14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, 4); ctx.quadraticCurveTo(30, 16, 38, 14); ctx.stroke();
  ctx.fillStyle = COLORS.mothRim;
  ctx.beginPath(); ctx.arc(38, -14, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(38, 14, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Invulnerability ring while dashing.
  if (p.invulnT > 0) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = '#fff3c4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 62 + Math.sin(state.time * 10) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

/** The dash fire trail: a THICK gradient ribbon (orange core, yellow edge) plus embers. */
function drawDashTrail(ctx, state, particles) {
  const p = state.player;
  const trail = p.trail;
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Outer orange ribbon.
  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (const pt of trail) ctx.lineTo(pt.x, pt.y);
  ctx.strokeStyle = 'rgba(255, 110, 0, 0.85)';
  ctx.lineWidth = 30;
  ctx.stroke();
  // Mid gold ribbon.
  ctx.strokeStyle = 'rgba(255, 190, 40, 0.9)';
  ctx.lineWidth = 18;
  ctx.stroke();
  // Hot yellow core.
  ctx.strokeStyle = 'rgba(255, 246, 180, 0.95)';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();
  // Ember particles sprayed along the trail.
  if (particles && Math.random() < 0.6) {
    const last = trail[trail.length - 1];
    spawnBurst(particles, last.x, last.y, 'ember', 2, 120);
  }
}

function drawParticles(ctx, particles) {
  for (const pt of particles.list) {
    const life = pt.ttl > 0 ? pt.t / pt.ttl : 0;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - life);
    if (pt.kind === 'ring') {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 6 * (1 - life) + 2;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (0.3 + life * 1.4), 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ff7a00';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (0.3 + life * 1.1), 0, Math.PI * 2); ctx.stroke();
    } else if (pt.kind === 'ember') {
      ctx.fillStyle = '#ffb52e';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 - life * 0.6), 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 - life * 0.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

function drawHud(ctx, state) {
  const p = state.player;
  // Hearts, top-left.
  for (let i = 0; i < PLAYER.maxHearts; i++) {
    const x = 34 + i * 40, y = 36;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.15, 1.15);
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-12, -4, -7, -13, 0, -6);
    ctx.bezierCurveTo(7, -13, 12, -4, 0, 8);
    ctx.closePath();
    ctx.fillStyle = i < state.hearts ? '#ff3b30' : 'rgba(60, 20, 10, 0.35)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.hudInk;
    ctx.stroke();
    ctx.restore();
  }

  // SCORE, big, top-centre, with the combo bar beneath it.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 46px sans-serif';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.85)';
  ctx.fillStyle = '#fff8e0';
  ctx.strokeText(`SCORE ${state.score}`, VIEW.width / 2, 52);
  ctx.fillText(`SCORE ${state.score}`, VIEW.width / 2, 52);
  // Combo bar.
  const bw = 220, bx = VIEW.width / 2 - bw / 2, by = 64;
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, bx, by, bw, 14, 7); ctx.fill();
  ctx.fillStyle = state.combo > 1 ? '#ffd23e' : '#c98a2e';
  roundRect(ctx, bx, by, bw * Math.max(0.06, state.comboMeter), 14, 7); ctx.fill();
  ctx.font = '900 17px sans-serif';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.85)';
  ctx.fillStyle = state.combo > 1 ? '#ffdf6b' : '#fff8e0';
  ctx.strokeText(`COMBO x${state.combo}`, VIEW.width / 2, by + 32);
  ctx.fillText(`COMBO x${state.combo}`, VIEW.width / 2, by + 32);
  ctx.restore();

  // WAVE, top-right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '900 30px sans-serif';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.85)';
  ctx.fillStyle = '#fff8e0';
  ctx.strokeText(`WAVE ${state.wave}`, VIEW.width - 28, 46);
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width - 28, 46);
  ctx.restore();

  // DASH bar, bottom-left.
  const dashReady = p.dashCd <= 0;
  const dashFrac = dashReady ? 1 : 1 - p.dashCd / 1.6;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = '900 20px sans-serif';
  ctx.fillStyle = '#fff8e0';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.85)';
  const label = dashReady ? 'DASH — READY' : 'DASH — CHARGING';
  ctx.strokeText(label, 28, VIEW.height - 46);
  ctx.fillText(label, 28, VIEW.height - 46);
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 28, VIEW.height - 36, 190, 13, 6); ctx.fill();
  ctx.fillStyle = dashReady ? '#ff9a1f' : '#c98a2e';
  roundRect(ctx, 28, VIEW.height - 36, 190 * dashFrac, 13, 6); ctx.fill();
  ctx.restore();

  // Wave progress, bottom-right.
  const remaining = state.sparks.filter((s) => !s.taken).length;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.font = '900 20px sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.85)';
  ctx.fillStyle = '#fff8e0';
  const prog = `WAVE ${state.wave} · ${state.sparksCollected}/${state.sparksTotal} SPARKS`;
  ctx.strokeText(prog, VIEW.width - 28, VIEW.height - 30);
  ctx.fillText(prog, VIEW.width - 28, VIEW.height - 30);
  ctx.restore();

  // Big centre flash popup (DASH! / x3 DIVE! / WAVE n).
  if (state.flash) {
    const f = state.flash;
    const a = f.t < 0.1 ? f.t / 0.1 : f.t > f.ttl - 0.25 ? Math.max(0, (f.ttl - f.t) / 0.25) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = '900 64px sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(42, 18, 0, 0.9)';
    ctx.fillStyle = f.text.includes('DIVE') ? '#ffe14d' : '#fff3c4';
    ctx.strokeText(f.text, VIEW.width / 2, VIEW.height * 0.32);
    ctx.fillText(f.text, VIEW.width / 2, VIEW.height * 0.32);
    if (f.sub) {
      ctx.font = '900 24px sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeText(f.sub, VIEW.width / 2, VIEW.height * 0.32 + 38);
      ctx.fillText(f.sub, VIEW.width / 2, VIEW.height * 0.32 + 38);
    }
    ctx.restore();
  }
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 6, 0, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 72px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.95)';
  ctx.fillStyle = '#ffd23e';
  ctx.strokeText('GAME OVER', VIEW.width / 2, 210);
  ctx.fillText('GAME OVER', VIEW.width / 2, 210);

  ctx.font = '900 34px sans-serif';
  ctx.fillStyle = '#fff8e0';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 300);
  ctx.font = '900 96px sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.95)';
  ctx.fillStyle = '#fff3c4';
  ctx.strokeText(`${state.score}`, VIEW.width / 2, 400);
  ctx.fillText(`${state.score}`, VIEW.width / 2, 400);

  ctx.font = '900 30px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`BEST  ${state.best}    ·    WAVE ${state.wave}    ·    ${state.sparksCollected} SPARKS`, VIEW.width / 2, 470);

  ctx.font = '900 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillText('Press R to restart', VIEW.width / 2, 540);
  ctx.restore();
}

function drawTitleHint(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 22px sans-serif';
  ctx.fillStyle = 'rgba(255, 248, 224, 0.95)';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(42, 18, 0, 0.8)';
  const hint = 'Arrows / WASD to fly  ·  SPACE dash  ·  SHIFT dive  ·  eat the golden sparks';
  ctx.strokeText(hint, VIEW.width / 2, VIEW.height - 66);
  ctx.fillText(hint, VIEW.width / 2, VIEW.height - 66);
  ctx.restore();
}

export function drawGame(ctx, state, particles) {
  ctx.save();
  if (state.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state);
  drawReef(ctx);
  for (const s of state.sparks) if (!s.taken) drawSpark(ctx, s);
  for (const eel of state.eels) drawEel(ctx, eel);
  drawDashTrail(ctx, state, particles);
  drawParticles(ctx, particles);
  if (state.phase === 'play') {
    drawMoth(ctx, state);
    drawTitleHint(ctx, state);
  }
  drawHud(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
  ctx.restore();
}
