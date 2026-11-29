// WebAudio 로 만드는 효과음 — 점프, 동전, 정답, 오답, 클리어
let ctx = null;
let master = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.3;
  master.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(v) { muted = !!v; }

function beep({ freq = 440, to = null, dur = 0.16, type = 'sine', vol = 0.5, delay = 0 }) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to != null) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.013);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.13, vol = 0.24, delay = 0, hp = 500 }) {
  if (muted) return;
  const c = ensure();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = hp;
  const gain = c.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  jump() { beep({ freq: 320, to: 640, dur: 0.15, type: 'triangle', vol: 0.3 }); },
  land() { noise({ dur: 0.05, vol: 0.09, hp: 1000 }); },
  coin() {
    beep({ freq: 1240, dur: 0.07, type: 'square', vol: 0.16 });
    beep({ freq: 1860, dur: 0.1, type: 'square', vol: 0.13, delay: 0.055 });
  },
  click() { beep({ freq: 640, to: 800, dur: 0.06, type: 'square', vol: 0.12 }); },
  correct() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => beep({ freq: f, dur: 0.16, type: 'triangle', vol: 0.28, delay: i * 0.075 }));
    beep({ freq: 1568, dur: 0.26, type: 'sine', vol: 0.15, delay: 0.3 });
  },
  wrong() {
    beep({ freq: 230, to: 150, dur: 0.22, type: 'sawtooth', vol: 0.2 });
    beep({ freq: 175, to: 110, dur: 0.26, type: 'sawtooth', vol: 0.16, delay: 0.11 });
  },
  gate() {
    beep({ freq: 880, to: 1320, dur: 0.18, type: 'sine', vol: 0.22 });
    beep({ freq: 1320, dur: 0.14, type: 'sine', vol: 0.14, delay: 0.1 });
  },
  clear() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5, 1568];
    notes.forEach((f, i) => beep({ freq: f, dur: 0.24, type: 'triangle', vol: 0.3, delay: i * 0.115 }));
    noise({ dur: 0.5, vol: 0.11, delay: 0.1, hp: 2400 });
  },
  levelUp() {
    [660, 880, 1174].forEach((f, i) => beep({ freq: f, dur: 0.18, type: 'square', vol: 0.14, delay: i * 0.09 }));
    beep({ freq: 1568, dur: 0.3, type: 'triangle', vol: 0.18, delay: 0.3 });
  },
  warp() {
    beep({ freq: 190, to: 920, dur: 0.34, type: 'sine', vol: 0.2 });
    noise({ dur: 0.3, vol: 0.09, hp: 1300 });
  },
  bump() { beep({ freq: 140, dur: 0.08, type: 'square', vol: 0.13 }); },
  pop() { beep({ freq: 520, to: 900, dur: 0.1, type: 'sine', vol: 0.2 }); },
};
