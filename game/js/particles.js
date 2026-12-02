// Dawnreef Ember — Polished: particles and ring bursts.
// One job: spawn, age and list the visual particles render.js draws.

export function createParticles() {
  return { list: [] };
}

export function spawnBurst(particles, x, y, kind, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const v = speed * (0.5 + Math.random() * 0.8);
    particles.list.push({
      kind, x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: kind === 'ring' ? 26 : 3 + Math.random() * 4,
      t: 0, ttl: kind === 'ring' ? 0.7 : 0.5 + Math.random() * 0.4,
    });
  }
}

export function spawnRing(particles, x, y) {
  particles.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, r: 85, t: 0, ttl: 0.7 });
  particles.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, r: 55, t: 0, ttl: 0.55 });
  spawnBurst(particles, x, y, 'spark', 18, 220);
  spawnBurst(particles, x, y, 'ember', 10, 140);
}

export function updateParticles(particles, dt) {
  for (const pt of particles.list) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
  }
  particles.list = particles.list.filter((pt) => pt.t < pt.ttl);
  if (particles.list.length > 400) particles.list.splice(0, particles.list.length - 400);
}
