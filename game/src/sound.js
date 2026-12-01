// Tiny WebAudio synth for Frostline Hollow: no audio files, every sound is a
// short oscillator blip made at play time. Silent until the first user gesture
// (browsers block audio before one), and never throws when audio is unavailable.
export function createSound() {
  let context = null;
  let enabled = true;

  function ensure() {
    if (context !== null) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  /** A short tone: frequency slides from `from` to `to` over `seconds`. */
  function blip(from, to, seconds, type, volume) {
    if (!enabled) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  return {
    pickup() { blip(660, 990, 0.09, 'sine', 0.12); },
    chop() { blip(180, 90, 0.08, 'triangle', 0.16); },
    craft() { blip(440, 660, 0.16, 'sine', 0.12); blip(660, 880, 0.18, 'sine', 0.08); },
    eat() { blip(520, 700, 0.1, 'sine', 0.1); },
    hurt() { blip(160, 60, 0.25, 'sawtooth', 0.18); },
    wolfDie() { blip(220, 50, 0.4, 'sawtooth', 0.14); },
    howl() { blip(320, 520, 0.7, 'sine', 0.05); },
    dawn() { blip(392, 784, 0.5, 'sine', 0.1); },
    toggle() { enabled = !enabled; return enabled; },
  };
}
