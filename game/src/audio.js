// Emberfall Vale — tiny WebAudio bleeps, synthesized, no audio files.
// Nothing is loaded from anywhere; the sounds are oscillators only.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac) return;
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
  }
  const sounds = {
    chop: () => tone(180, 0.08, 'square', 0.08, 90),
    pickup: () => { tone(660, 0.09, 'sine', 0.09); setTimeout(() => tone(880, 0.12, 'sine', 0.09), 70); },
    hit: () => tone(220, 0.12, 'sawtooth', 0.1, 110),
    hurt: () => tone(140, 0.25, 'sawtooth', 0.12, 60),
    eat: () => tone(520, 0.1, 'sine', 0.1, 780),
    build: () => { tone(300, 0.1, 'triangle', 0.1, 420); setTimeout(() => tone(420, 0.14, 'triangle', 0.1, 560), 90); },
    deny: () => tone(160, 0.15, 'square', 0.07, 120),
    swish: () => tone(900, 0.06, 'sine', 0.03, 500),
    howl: () => tone(500, 0.9, 'sine', 0.06, 900),
    howlFar: () => tone(420, 0.7, 'sine', 0.03, 700),
    gameover: () => { tone(220, 0.5, 'sawtooth', 0.1, 110); setTimeout(() => tone(165, 0.8, 'sawtooth', 0.1, 82), 300); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'sine', 0.09), i * 130)); },
  };
  return {
    unlock: ensure,
    playEvents(events) {
      for (const e of events) {
        const fn = sounds[e];
        if (fn) fn();
      }
    },
  };
}
