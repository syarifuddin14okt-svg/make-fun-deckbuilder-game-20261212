// Synthesized WebAudio sound: bell chimes, card snaps and thuds, no audio files.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1600;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.09, 0.07); tone(660, 0.08, 'triangle', 0.05, 920); },
  hit() { noise(0.14, 0.13); tone(150, 0.18, 'sawtooth', 0.1, 60); },
  block() { tone(420, 0.14, 'triangle', 0.1, 300); tone(840, 0.1, 'sine', 0.05); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.11, 90); },
  bell() { tone(880, 0.7, 'sine', 0.1); tone(1320, 0.5, 'sine', 0.05); tone(1760, 0.35, 'sine', 0.03); },
  coin() { tone(1180, 0.09, 'square', 0.045); tone(1560, 0.14, 'square', 0.04, null, 0.07); },
  heal() { tone(520, 0.25, 'sine', 0.08, 780); tone(780, 0.3, 'sine', 0.06, 1040, 0.1); },
  power() { tone(330, 0.35, 'triangle', 0.09, 660); tone(990, 0.3, 'sine', 0.05, null, 0.12); },
  death() { tone(392, 0.5, 'sine', 0.1, 196); tone(196, 0.9, 'sine', 0.09, 98, 0.3); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'sine', 0.09, null, i * 0.16)); },
  click() { tone(740, 0.05, 'triangle', 0.05); },
  turn() { tone(494, 0.12, 'triangle', 0.06); tone(659, 0.14, 'triangle', 0.06, null, 0.08); },
};
