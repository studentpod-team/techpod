// Cute robot sound for the TechPod bot. Everything is synthesised with Web Audio (no audio files):
//  - blip(): one tiny pitched "syllable" per typed letter, like a WALL-E / Animal Crossing style babble
//  - emote(): short feelings (EVE-like "woo-ooh", giggle, beep-boop, dizzy wobble, squeak, yawn, wake-up)
// Sound only ever starts from a user click, so browser autoplay rules are respected.

const MUTE_KEY = 'techpod:bot-muted';
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch { /* storage unavailable */ }

export const isMuted = () => muted;
export const setMuted = (v: boolean) => {
  muted = v;
  try { localStorage.setItem(MUTE_KEY, v ? '1' : '0'); } catch { /* storage unavailable */ }
};
export const toggleMuted = () => { setMuted(!muted); return muted; };

let ctx: AudioContext | undefined;
let master: GainNode | undefined;

const ensure = () => {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); // keeps stacked notes from clipping
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(comp);
    comp.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

type Note = {
  f0: number; // start frequency (Hz)
  f1?: number; // end frequency (glide)
  at: number; // start offset (s)
  dur: number; // length (s)
  type?: OscillatorType;
  gain?: number;
  vib?: [number, number]; // vibrato [rate Hz, depth Hz]: the warble that makes it feel alive
  band?: number; // band-pass centre: gives the "tiny speaker" tone
};

const play = (notes: Note[]) => {
  if (muted) return;
  const c = ensure();
  if (!c || !master) return;
  const t0 = c.currentTime + 0.01;
  for (const n of notes) {
    const t = t0 + n.at;
    const osc = c.createOscillator();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f0, t);
    if (n.f1) osc.frequency.exponentialRampToValueAtTime(n.f1, t + n.dur);

    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(n.gain ?? 0.16, t + Math.min(0.02, n.dur / 3));
    env.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

    let out: AudioNode = osc;
    if (n.band) {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = n.band;
      f.Q.value = 2.5;
      osc.connect(f);
      out = f;
    }
    out.connect(env).connect(master);

    if (n.vib) {
      const lfo = c.createOscillator();
      const depth = c.createGain();
      lfo.frequency.value = n.vib[0];
      depth.gain.value = n.vib[1];
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + n.dur + 0.05);
    }
    osc.start(t);
    osc.stop(t + n.dur + 0.05);
  }
};

export type Emote = 'hello' | 'giggle' | 'beep' | 'dizzy' | 'squeak' | 'yawn' | 'wake';

const EMOTES: Record<Emote, Note[]> = {
  // EVE-like "woo-ooh": a rising then falling warble.
  hello: [
    { f0: 380, f1: 800, at: 0, dur: 0.26, vib: [7, 12], gain: 0.15 },
    { f0: 800, f1: 520, at: 0.24, dur: 0.22, vib: [7, 12], gain: 0.13 },
  ],
  giggle: [880, 1175, 880, 1175, 1568].map((f, i) => ({ f0: f, f1: f * 1.06, at: i * 0.07, dur: 0.06, type: 'triangle' as const, gain: 0.11 })),
  beep: [
    { f0: 1250, at: 0, dur: 0.07, type: 'square', gain: 0.05, band: 2000 },
    { f0: 830, at: 0.1, dur: 0.1, type: 'square', gain: 0.05, band: 1500 },
  ],
  dizzy: [{ f0: 760, f1: 320, at: 0, dur: 0.7, type: 'triangle', vib: [11, 70], gain: 0.14 }],
  squeak: [
    { f0: 900, f1: 1700, at: 0, dur: 0.1, type: 'triangle', gain: 0.12 },
    { f0: 1000, f1: 1900, at: 0.13, dur: 0.1, type: 'triangle', gain: 0.12 },
    { f0: 1100, f1: 2000, at: 0.26, dur: 0.1, type: 'triangle', gain: 0.12 },
  ],
  yawn: [{ f0: 520, f1: 170, at: 0, dur: 0.9, vib: [4, 8], gain: 0.14 }],
  wake: [
    { f0: 350, f1: 1500, at: 0, dur: 0.14, type: 'triangle', gain: 0.13 },
    { f0: 600, f1: 1300, at: 0.16, dur: 0.12, type: 'triangle', gain: 0.12 },
  ],
};

export const emote = (name: Emote) => play(EMOTES[name]);

// One syllable for one typed letter. The pitch comes from the letter, so a sentence sounds like it is "talking".
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; // major pentatonic-ish: always sounds cheerful, never off-key
export const blip = (ch: string) => {
  const code = ch.toLowerCase().charCodeAt(0);
  if (Number.isNaN(code)) return;
  const f = 520 * 2 ** (SCALE[code % SCALE.length] / 12);
  play([{ f0: f, f1: f * 1.1, at: 0, dur: 0.07, type: 'triangle', gain: 0.1, band: f * 2.2, vib: [8, 6] }]);
};
