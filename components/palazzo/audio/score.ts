// Plays the piece in composition.ts and the small sound effects. Everything is synthesised; nothing is fetched, and
// nothing touches the browser until startMusic() is called from a user gesture.
import type { Place } from '../store';
import { buildEvents, ringTime, type NoteEvent, type Part } from './composition';
import { ceilingCurve, clockTick, hallImpulse, lutePluck, mbiraPluck, midiHz, rng, whiteNoise } from './dsp';
import { LEVEL, MAX_VOICES, mixes } from './mix';

const TIMER_MS = 100, AHEAD = 0.3;
const PARTS = Object.keys(LEVEL) as Part[];
const PAN: Partial<Record<Part, number>> = { lute: -0.12, broken: 0.28, recorder: 0.22, mbira: 0.18, mbiraLife: -0.2, glass: 0.1, tick: -0.35 };

interface Sample { midi: number; buffer: AudioBuffer }
interface Engine {
  ctx: AudioContext;
  master: GainNode;
  buses: Record<Part, GainNode>;
  tone: BiquadFilterNode;
  dry: GainNode;
  wet: GainNode;
  wind: GainNode;
  sfx: GainNode;
  vibrato: GainNode;
  noise: AudioBuffer;
  lute: Sample[];
  mbira: Sample[];
  ticks: AudioBuffer[];
  events: NoteEvent[];
  length: number;
}

let ctx: AudioContext | null = null;
let engine: Engine | null = null;
let building: Promise<void> | null = null;
let wanted = false;
let place: Place = 'plaza';
let timer: ReturnType<typeof setInterval> | undefined;
let sleep: ReturnType<typeof setTimeout> | undefined;
let next = 0; // index of the next event
let loop = 0;
let loopStart = -1; // context time of the current loop's first beat
let voiceEnds: number[] = [];

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Glide a parameter; about 99% there after `seconds`. */
const glide = (p: AudioParam, value: number, seconds: number) => { if (ctx) p.setTargetAtTime(value, ctx.currentTime, seconds / 5); };

function toBuffer(c: AudioContext, ...channels: Float32Array[]) {
  const b = c.createBuffer(channels.length, channels[0].length, c.sampleRate);
  channels.forEach((data, i) => b.getChannelData(i).set(data));
  return b;
}
function gainNode(c: AudioContext, value: number, to?: AudioNode) {
  const g = c.createGain();
  g.gain.value = value;
  if (to) g.connect(to);
  return g;
}

async function build(c: AudioContext) {
  const rate = c.sampleRate;
  // Render the instruments a buffer at a time so the 3D view never stalls.
  const lute: Sample[] = [], mbira: Sample[] = [];
  for (let m = 39; m <= 83; m += 4) { lute.push({ midi: m, buffer: toBuffer(c, lutePluck(rate, m)) }); await pause(0); }
  for (let m = 50; m <= 80; m += 5) { mbira.push({ midi: m, buffer: toBuffer(c, mbiraPluck(rate, m)) }); await pause(0); }
  const impulse = toBuffer(c, hallImpulse(rate, 11), hallImpulse(rate, 23));
  await pause(0);
  if (ctx !== c) return; // disposed meanwhile

  // The compressor adds its own make-up gain (about 6 dB with these settings), which `trim` takes back out.
  const ceiling = c.createWaveShaper();
  ceiling.curve = ceilingCurve();
  ceiling.connect(c.destination);
  const master = gainNode(c, 0, ceiling);
  const trim = gainNode(c, 0.6, master);
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.3;
  comp.connect(trim);

  const hall = c.createConvolver();
  hall.buffer = impulse;
  hall.connect(comp);
  const mix = mixes[place];
  const dry = gainNode(c, mix.dry, comp), wet = gainNode(c, mix.wet, hall);
  const tone = c.createBiquadFilter();
  tone.type = 'lowpass'; tone.frequency.value = mix.tone; tone.Q.value = 0.4;
  tone.connect(dry); tone.connect(wet);

  const buses = {} as Record<Part, GainNode>;
  for (const part of PARTS) {
    const pan = c.createStereoPanner();
    pan.pan.value = PAN[part] ?? 0;
    pan.connect(tone);
    let into: AudioNode = pan;
    if (part === 'viols' || part === 'recorder') {
      const body = c.createBiquadFilter();
      body.type = 'lowpass'; body.frequency.value = part === 'viols' ? 950 : 2400; body.Q.value = 0.8;
      body.connect(pan);
      into = body;
    }
    buses[part] = gainNode(c, LEVEL[part] * (mix.parts[part] ?? 0), into);
  }

  const vibrato = gainNode(c, 5); // cents
  const lfo = c.createOscillator();
  lfo.frequency.value = 4.6; lfo.connect(vibrato); lfo.start();

  const noise = toBuffer(c, whiteNoise(rate, 4, 77));
  const wind = gainNode(c, mix.wind ?? 0, comp);
  const air = c.createBiquadFilter();
  air.type = 'bandpass'; air.frequency.value = 420; air.Q.value = 0.7; air.connect(wind);
  const gust = c.createOscillator(), gustDepth = gainNode(c, 190);
  gust.frequency.value = 0.09; gust.connect(gustDepth); gustDepth.connect(air.frequency); gust.start();
  const breeze = c.createBufferSource();
  breeze.buffer = noise; breeze.loop = true; breeze.connect(air); breeze.start();

  const sfx = gainNode(c, 0.8, comp);
  sfx.connect(gainNode(c, 0.45, hall));

  engine = {
    ctx: c, master, buses, tone, dry, wet, wind, sfx, vibrato, noise, lute, mbira,
    ticks: [toBuffer(c, clockTick(rate, false)), toBuffer(c, clockTick(rate, true))], ...buildEvents(),
  };
}

function nearest(set: Sample[], midi: number) {
  let best = set[0];
  for (const s of set) if (Math.abs(s.midi - midi) < Math.abs(best.midi - midi)) best = s;
  return best;
}

function playNote(e: Engine, n: NoteEvent, at: number, vel: number) {
  const { ctx: c } = e, bus = e.buses[n.part], ring = ringTime(n), end = at + ring;
  const env = c.createGain();
  env.connect(bus);
  const sources: AudioScheduledSourceNode[] = [], wobbly: AudioParam[] = [];
  const osc = (type: OscillatorType, hz: number, cents: number, into: AudioNode, wobble: boolean) => {
    const o = c.createOscillator();
    o.type = type; o.frequency.value = hz; o.detune.value = cents;
    if (wobble) { e.vibrato.connect(o.detune); wobbly.push(o.detune); }
    o.connect(into);
    o.start(at); o.stop(end + 0.02);
    sources.push(o);
  };
  const g = env.gain;
  switch (n.part) {
    case 'viols': case 'recorder': {
      const slow = n.part === 'viols', hz = midiHz(n.m);
      const attack = slow ? Math.min(0.32, n.d * 0.4) : 0.07;
      const release = slow ? 0.45 : 0.16;
      g.setValueAtTime(0, at);
      g.linearRampToValueAtTime(vel, at + attack);
      g.linearRampToValueAtTime(vel * 0.8, Math.max(at + attack, end - release));
      g.linearRampToValueAtTime(0, end);
      if (slow) { osc('sawtooth', hz, -5, env, true); osc('sawtooth', hz, 6, env, false); }
      else { osc('triangle', hz, 0, env, true); osc('sine', hz * 2, 3, env, false); }
      break;
    }
    case 'glass': {
      const hz = midiHz(n.m);
      g.setValueAtTime(0, at);
      g.linearRampToValueAtTime(vel, at + 0.03);
      g.setTargetAtTime(0, at + 0.03, ring / 6);
      osc('sine', hz, 0, env, false);
      osc('sine', hz, 4, env, false); // beats slowly, like a rubbed glass rim
      break;
    }
    default: {
      const s = c.createBufferSource();
      if (n.part === 'tick') s.buffer = e.ticks[n.m];
      else {
        const sample = nearest(n.part === 'mbira' || n.part === 'mbiraLife' ? e.mbira : e.lute, n.m);
        s.buffer = sample.buffer;
        s.playbackRate.value = 2 ** ((n.m - sample.midi) / 12);
        const damp = Math.min(0.3, ring * 0.4);
        g.setValueAtTime(vel, end - damp);
        g.linearRampToValueAtTime(0, end);
      }
      g.setValueAtTime(vel, at);
      s.connect(env);
      s.start(at); s.stop(end + 0.02);
      sources.push(s);
    }
  }
  sources[0].onended = () => {
    env.disconnect();
    for (const p of wobbly) e.vibrato.disconnect(p);
  };
  voiceEnds.push(end);
}

function schedule() {
  const e = engine;
  if (!e || !wanted || e.ctx.state !== 'running' || document.hidden) return;
  const now = e.ctx.currentTime, parts = mixes[place].parts;
  if (loopStart < 0) loopStart = now + 0.15;
  // If the timer was held up, carry on from here instead of playing the missed notes in a burst.
  const late = now + 0.03 - (loopStart + e.events[next].t);
  if (late > 0) loopStart += late;
  voiceEnds = voiceEnds.filter((t) => t > now);
  for (;;) {
    const n = e.events[next], at = loopStart + n.t;
    if (at > now + AHEAD) break;
    if (parts[n.part]) {
      const rand = rng((loop * 4001 + next) * 2 + 1); // small, different every time round
      const loose = n.part === 'tick' ? 0 : n.part === 'viols' ? 0.02 : 0.011;
      const when = Math.max(now + 0.005, at + (rand() * 2 - 1) * loose);
      const busy = voiceEnds.reduce((k, t) => k + (t > when ? 1 : 0), 0);
      if (busy < MAX_VOICES) playNote(e, n, when, n.v * (0.93 + 0.14 * rand()));
    }
    if (++next === e.events.length) { next = 0; loop++; loopStart += e.length; }
  }
}

function run() {
  clearTimeout(sleep);
  clearInterval(timer);
  timer = setInterval(schedule, TIMER_MS);
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  if (engine) glide(engine.master.gain, 1, 2);
  schedule();
}
function rest(seconds: number) {
  clearInterval(timer);
  timer = undefined;
  if (engine) glide(engine.master.gain, 0, seconds);
  clearTimeout(sleep);
  sleep = setTimeout(() => { ctx?.suspend().catch(() => {}); }, seconds * 1000 + 40);
}
function onVisibility() {
  if (!wanted) return;
  if (document.hidden) rest(0.2); else run();
}

/** Call from a click or key press. Safe to call again at any time. */
export async function startMusic(): Promise<void> {
  if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return;
  const already = wanted;
  wanted = true;
  if (!ctx) {
    ctx = new AudioContext();
    document.addEventListener('visibilitychange', onVisibility);
  }
  const c = ctx;
  clearTimeout(sleep);
  // Must happen before the first await, while the browser still counts this as the user's gesture.
  if (c.state !== 'running') c.resume().catch(() => {});
  if (!engine) {
    building ??= build(c).finally(() => { if (ctx === c) building = null; });
    await building;
  } else if (already && timer !== undefined) return;
  if (wanted && ctx === c && !document.hidden) run();
}

export function stopMusic(): void {
  if (!ctx || !wanted) return;
  wanted = false;
  rest(0.6);
}

export function disposeMusic(): void {
  wanted = false;
  clearInterval(timer);
  clearTimeout(sleep);
  timer = undefined;
  if (ctx) {
    document.removeEventListener('visibilitychange', onVisibility);
    ctx.close().catch(() => {});
  }
  ctx = null; engine = null; building = null;
  next = 0; loop = 0; loopStart = -1; voiceEnds = [];
}

/** Move the arrangement to another part of the building. The clock and harmony carry on underneath. */
export function setPlace(to: Place): void {
  if (to === place) return;
  place = to;
  const e = engine;
  if (!e) return;
  const mix = mixes[to];
  for (const part of PARTS) glide(e.buses[part].gain, LEVEL[part] * (mix.parts[part] ?? 0), 2.5);
  glide(e.tone.frequency, mix.tone, 2);
  glide(e.dry.gain, mix.dry, 2.5);
  glide(e.wet.gain, mix.wet, 2.5);
  glide(e.wind.gain, mix.wind ?? 0, 3);
}

// Sound effects ------------------------------------------------------------------------------------------------------

const live = () => (engine && wanted && engine.ctx.state === 'running' ? engine : null);

/** A burst of filtered noise that swells to `level` and dies away; the filter glides from f0 to f1. */
function puff(e: Engine, delay: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, level: number, attack: number) {
  const c = e.ctx, at = c.currentTime + 0.005 + delay;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = e.noise;
  f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  s.connect(f); f.connect(g); g.connect(e.sfx);
  s.start(at, Math.random() * 3.5 * (dur < 0.5 ? 1 : 0.5), dur + 0.02);
  s.onended = () => g.disconnect();
}
function thump(e: Engine, delay: number, dur: number, f0: number, f1: number, level: number, type: OscillatorType = 'sine') {
  const c = e.ctx, at = c.currentTime + 0.005 + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  o.connect(g); g.connect(e.sfx);
  o.start(at); o.stop(at + dur + 0.02);
  o.onended = () => g.disconnect();
}

/** A heavy leaf: the latch, a groan of the hinges, the drag over stone, and a deep settle. */
export function playDoor(): void {
  const e = live();
  if (!e) return;
  puff(e, 0, 0.09, 'bandpass', 1500, 700, 2, 0.3, 0.003);
  puff(e, 0.08, 1.3, 'bandpass', 210, 330, 9, 0.5, 0.35);
  puff(e, 0.08, 1.4, 'lowpass', 160, 90, 0.7, 0.45, 0.5);
  thump(e, 1.35, 0.5, 82, 44, 0.3);
}

export function playStep(surface: 'stone' | 'wood'): void {
  const e = live();
  if (!e) return;
  const vary = 0.88 + Math.random() * 0.24;
  if (surface === 'stone') {
    puff(e, 0, 0.07, 'bandpass', 1700 * vary, 900, 1.1, 0.11, 0.002);
    puff(e, 0.035, 0.09, 'highpass', 2600, 3200, 0.5, 0.018, 0.02);
    thump(e, 0, 0.08, 120 * vary, 70, 0.09);
  } else {
    puff(e, 0, 0.06, 'bandpass', 620 * vary, 380, 2.5, 0.12, 0.002);
    thump(e, 0, 0.13, 165 * vary, 105, 0.13, 'triangle');
  }
}

export function playPage(): void {
  const e = live();
  if (!e) return;
  puff(e, 0, 0.28, 'bandpass', 2300, 5200, 0.9, 0.08, 0.12);
  puff(e, 0.2, 0.16, 'bandpass', 4200, 1800, 1.2, 0.06, 0.02);
}
