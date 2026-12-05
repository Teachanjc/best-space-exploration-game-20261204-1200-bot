let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ac();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, slide) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  shoot() { tone(720, 0.09, 'square', 0.05, 240); },
  boom() { tone(140, 0.35, 'sawtooth', 0.12, 40); },
  hit() { tone(220, 0.12, 'triangle', 0.1, 90); },
  pickup() { tone(880, 0.12, 'sine', 0.09, 1320); },
  scan() { tone(520, 0.5, 'sine', 0.07, 1040); },
  relic() { tone(660, 0.4, 'sine', 0.09, 990); tone(990, 0.5, 'sine', 0.07, 1480); },
  dock() { tone(440, 0.25, 'triangle', 0.09, 660); },
  alarm() { tone(330, 0.3, 'square', 0.06, 220); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.09), i * 140)); },
  lose() { [400, 320, 240, 160].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sawtooth', 0.07), i * 160)); },
};
