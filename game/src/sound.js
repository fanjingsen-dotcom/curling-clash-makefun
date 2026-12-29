// Tiny WebAudio rink sounds: stone rumble, collision clack, score chime. No audio files.
let context = null;

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, gainValue, type = 'sine') {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playThrow() { tone(140, 0.35, 0.08, 'triangle'); }
export function playClack() { tone(880, 0.08, 0.12, 'square'); }
export function playScore() { tone(660, 0.18, 0.1); setTimeout(() => tone(990, 0.25, 0.1), 140); }
