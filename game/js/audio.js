// Dawnreef Ember — Polished: tiny WebAudio bleeps.
// One job: short synthesized sounds. Never blocks the game if audio fails.

let ctx = null;

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = audioCtx();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish: a failure here must never stop the game.
  }
}

export const sfx = {
  pickup(combo) { tone(520 + combo * 90, 0.12, 'sine', 0.12, 780 + combo * 90); },
  dash() { tone(220, 0.22, 'sawtooth', 0.1, 660); },
  dive() { tone(880, 0.3, 'sine', 0.12, 180); },
  hurt() { tone(180, 0.3, 'square', 0.14, 70); },
  wave() { tone(392, 0.16, 'triangle', 0.12); setTimeout(() => tone(523, 0.2, 'triangle', 0.12), 130); },
};
