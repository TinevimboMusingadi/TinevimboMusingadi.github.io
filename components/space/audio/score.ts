// Plays the score in composition.ts, the crash film's sound bed, and the small effects of the world. Everything is synthesised; nothing is
// fetched, and nothing touches the browser until startMusic() is called from a user gesture.
import type { Place } from '../world';
import type { Cue, SpaceState } from '../store';
import { buildEvents, ringTime, type NoteEvent, type Part } from './composition';
import { ceilingCurve, mbiraKey, midiHz, rng, voidImpulse, whiteNoise } from './dsp';
import { LEVEL, MAX_VOICES, mixes, type Mix } from './mix';

type Phase = SpaceState['phase'];
const TIMER_MS = 100, AHEAD = 0.3;
const FALL_S = 11.6; // the drone climbs until the film's touchdown, then holds if that is late
const GROUND = 0.8; // during the film, impacts this strong are the ground; weaker ones are blows to the hull on the way down
const MAX_FX = 12, MAX_FX_FILM = 20; // effect sources sounding at once; there is no music under the film, so it may use more
const PARTS = Object.keys(LEVEL) as Part[];
const PAN: Partial<Record<Part, number>> = { glass: 0.25, mbira: -0.3, mbiraHome: 0.15 };

interface Sample { midi: number; buffer: AudioBuffer }
interface Engine {
  ctx: AudioContext; master: GainNode; buses: Record<Part, GainNode>;
  tone: BiquadFilterNode; far: BiquadFilterNode; dry: GainNode; wet: GainNode; mbiraDry: GainNode;
  wind: GainNode; sfx: GainNode; bed: GainNode; noise: AudioBuffer; keys: Sample[]; events: NoteEvent[]; length: number;
}
interface Rig { out: GainNode; sources: AudioScheduledSourceNode[] }

let ctx: AudioContext | null = null;
let engine: Engine | null = null;
let building: Promise<void> | null = null;
let rig: Rig | null = null;
let wanted = false;
let place: Place = 'crash';
let phase: Phase = 'title';
let phaseAt = 0; // performance.now() when the phase began
let struck = false; // the ship has hit the ground in this film
let timer: ReturnType<typeof setInterval> | undefined;
let sleep: ReturnType<typeof setTimeout> | undefined;
let next = 0, loop = 0;
let loopStart = -1; // context time of the current loop's first beat
let lead = 0.2; // silence before the first note
let voiceEnds: number[] = [], fxEnds: number[] = [];
const lastCue = new Map<Cue, number>();

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Glide a parameter; about 99% there after `seconds`. */
const glide = (p: AudioParam, value: number, seconds: number) => { if (ctx) p.setTargetAtTime(value, ctx.currentTime, seconds / 5); };
const farHz = (m: Mix) => 700 * 10 ** m.near; // 700 Hz to 7 kHz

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
function filterNode(c: AudioContext, type: BiquadFilterType, hz: number, q: number, to?: AudioNode) {
  const f = c.createBiquadFilter();
  f.type = type; f.frequency.value = hz; f.Q.value = q;
  if (to) f.connect(to);
  return f;
}
function lfo(c: AudioContext, hz: number, depth: number, into: AudioParam) {
  const o = c.createOscillator();
  o.frequency.value = hz;
  o.connect(gainNode(c, depth)).connect(into);
  o.start();
}

async function build(c: AudioContext) {
  const rate = c.sampleRate;
  // Render the instruments a buffer at a time so the 3D view never stalls.
  const keys: Sample[] = [];
  for (let m = 48; m <= 80; m += 4) { keys.push({ midi: m, buffer: toBuffer(c, mbiraKey(rate, m)) }); await pause(0); }
  const left = voidImpulse(rate, 31); await pause(0);
  const right = voidImpulse(rate, 47); await pause(0);
  if (ctx !== c) return; // disposed meanwhile

  // The compressor adds its own make-up gain (about 6 dB with these settings), which `trim` takes back out.
  const ceiling = c.createWaveShaper();
  ceiling.curve = ceilingCurve();
  ceiling.connect(c.destination);
  const master = gainNode(c, 0, ceiling), trim = gainNode(c, 0.6, master);
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.3;
  comp.connect(trim);
  const hall = c.createConvolver();
  hall.buffer = toBuffer(c, left, right);
  hall.connect(comp);

  const mix = mixes[place];
  const dry = gainNode(c, mix.dry, comp), wet = gainNode(c, mix.wet, hall);
  const tone = filterNode(c, 'lowpass', mix.tone, 0.4);
  tone.connect(dry); tone.connect(wet);
  // Far away the mbira is all echo; at Base Camp it is right here.
  const mbiraDry = gainNode(c, mix.near, dry);
  const far = filterNode(c, 'lowpass', farHz(mix), 0.6, mbiraDry);
  far.connect(wet);

  const buses = {} as Record<Part, GainNode>;
  for (const part of PARTS) {
    const pan = c.createStereoPanner();
    pan.pan.value = PAN[part] ?? 0;
    pan.connect(part === 'mbira' || part === 'mbiraHome' ? far : tone);
    let into: AudioNode = pan;
    if (part === 'pad') {
      const body = filterNode(c, 'lowpass', 720, 1.1, pan); // the pad breathes: its filter drifts on two unrelated slow cycles
      lfo(c, 0.047, 260, body.frequency); lfo(c, 0.021, 170, body.frequency);
      into = body;
    } else if (part === 'glass') { // a slow repeat, fading off between the cliffs
      const echo = c.createDelay(2), back = gainNode(c, 0.42, echo);
      echo.delayTime.value = 0.66;
      into = gainNode(c, 1, pan);
      into.connect(gainNode(c, 0.5, echo));
      echo.connect(back); echo.connect(pan);
    }
    buses[part] = gainNode(c, LEVEL[part] * (mix.parts[part] ?? 0), into);
  }

  const noise = toBuffer(c, whiteNoise(rate, 4, 91));
  const wind = gainNode(c, mix.wind, comp);
  const air = filterNode(c, 'bandpass', 330, 0.8, wind);
  lfo(c, 0.07, 150, air.frequency);
  const breeze = c.createBufferSource();
  breeze.buffer = noise; breeze.loop = true; breeze.connect(air); breeze.start();

  const sfx = gainNode(c, 0.8, comp);
  sfx.connect(gainNode(c, 0.5, hall));
  const bed = gainNode(c, 1, comp);
  bed.connect(gainNode(c, 0.25, hall));
  engine = { ctx: c, master, buses, tone, far, dry, wet, mbiraDry, wind, sfx, bed, noise, keys, ...buildEvents() };
}

function playNote(e: Engine, n: NoteEvent, at: number, vel: number) {
  const { ctx: c } = e, ring = ringTime(n), end = at + ring, env = c.createGain(), g = env.gain, hz = midiHz(n.m);
  env.connect(e.buses[n.part]);
  const sources: AudioScheduledSourceNode[] = [];
  const osc = (type: OscillatorType, f: number, cents: number, level = 1) => {
    const o = c.createOscillator();
    o.type = type; o.frequency.value = f; o.detune.value = cents;
    o.connect(level === 1 ? env : gainNode(c, level, env));
    o.start(at); o.stop(end + 0.02);
    sources.push(o);
    return o;
  };
  g.setValueAtTime(0, at);
  switch (n.part) {
    case 'pad': case 'bass': {
      const pad = n.part === 'pad', release = ring - n.d;
      g.linearRampToValueAtTime(vel, at + (pad ? 2.6 : 0.9));
      g.linearRampToValueAtTime(vel * 0.75, end - release);
      g.linearRampToValueAtTime(0, end);
      if (pad) { osc('sawtooth', hz, -7); osc('sawtooth', hz, 6); }
      else { osc('sine', hz, 0); osc('triangle', hz * 2, 3, 0.35); } // the octave carries the bass on laptop speakers
      break;
    }
    case 'pulse': {
      g.linearRampToValueAtTime(vel, at + 0.02);
      g.exponentialRampToValueAtTime(0.001, end);
      const o = osc('sine', hz * 2, 0);
      o.frequency.setValueAtTime(hz * 2.5, at);
      o.frequency.exponentialRampToValueAtTime(hz * 2, at + 0.09);
      break;
    }
    case 'glass':
      g.linearRampToValueAtTime(vel, at + 0.012);
      g.setTargetAtTime(0, at + 0.012, ring / 6);
      osc('sine', hz, 0); osc('sine', hz * 2.76, 0, 0.16); // a struck bar's second mode sits at 2.76 times the first
      break;
    default: {
      let best = e.keys[0];
      for (const s of e.keys) if (Math.abs(s.midi - n.m) < Math.abs(best.midi - n.m)) best = s;
      const s = c.createBufferSource();
      s.buffer = best.buffer;
      s.playbackRate.value = 2 ** ((n.m - best.midi) / 12);
      g.setValueAtTime(vel, at);
      g.setValueAtTime(vel, end - 0.3);
      g.linearRampToValueAtTime(0, end);
      s.connect(env); s.start(at); s.stop(end + 0.02);
      sources.push(s);
    }
  }
  sources[0].onended = () => env.disconnect();
  voiceEnds.push(end);
}

function schedule() {
  const e = engine;
  if (!e || !wanted || phase === 'crash' || e.ctx.state !== 'running' || document.hidden) return;
  const now = e.ctx.currentTime, parts = mixes[place].parts;
  if (loopStart < 0) loopStart = now + lead;
  // If the timer was held up, carry on from here instead of playing the missed notes in a burst.
  const late = now + 0.03 - (loopStart + e.events[next].t);
  if (late > 0) loopStart += late;
  voiceEnds = voiceEnds.filter((t) => t > now);
  for (;;) {
    const n = e.events[next], at = loopStart + n.t;
    if (at > now + AHEAD) break;
    if (parts[n.part]) {
      const rand = rng((loop * 4001 + next) * 2 + 1); // small, different every time round
      const loose = n.part === 'pulse' ? 0.004 : n.part === 'glass' ? 0.03 : 0.012;
      const when = Math.max(now + 0.005, at + (rand() * 2 - 1) * loose);
      const busy = voiceEnds.reduce((k, t) => k + (t > when ? 1 : 0), 0);
      if (busy < MAX_VOICES) playNote(e, n, when, n.v * (0.92 + 0.16 * rand()));
    }
    if (++next === e.events.length) { next = 0; loop++; loopStart += e.length; }
  }
}

// The fall ------------------------------------------------------------------------------------------------------------

/** Rising drone, hull rumble and the scream of thin air. Joins at the right height if sound starts partway through the film. */
function startRig(e: Engine) {
  if (rig || struck) return;
  const c = e.ctx, now = c.currentTime, u = Math.min(1, (performance.now() - phaseAt) / 1000 / FALL_S), left = Math.max(0.05, FALL_S * (1 - u));
  const out = gainNode(c, 0, e.bed), sources: AudioScheduledSourceNode[] = [];
  out.gain.setTargetAtTime(1, now, 0.5);
  const climb = (p: AudioParam, from: number, to: number) => { p.setValueAtTime(from * (to / from) ** u, now); p.exponentialRampToValueAtTime(to, now + left); };
  const lp = filterNode(c, 'lowpass', 200, 1.4, gainNode(c, 0.085, out));
  climb(lp.frequency, 190, 1100);
  [[55, 104], [55.5, 105.6], [82.4, 147]].forEach(([a, b]) => { // a fifth that closes to a tritone as the ground comes up
    const o = c.createOscillator();
    o.type = 'sawtooth'; climb(o.frequency, a, b); o.connect(lp); o.start(); sources.push(o);
  });
  const hiss = (type: BiquadFilterType, f0: number, f1: number, q: number, g0: number, g1: number, offset: number) => {
    const s = c.createBufferSource(), g = gainNode(c, g0, out), f = filterNode(c, type, f0, q, g);
    s.buffer = e.noise; s.loop = true;
    climb(f.frequency, f0, f1); climb(g.gain, g0, g1);
    s.connect(f); s.start(now, offset); sources.push(s);
  };
  hiss('lowpass', 85, 240, 0.8, 0.12, 0.6, 0);
  hiss('bandpass', 420, 2300, 2.4, 0.01, 0.13, 1.7);
  rig = { out, sources };
}
function endRig(seconds: number) {
  if (!rig || !ctx) return;
  const { out, sources } = rig, now = ctx.currentTime;
  rig = null;
  out.gain.cancelScheduledValues(now);
  out.gain.setTargetAtTime(0, now, seconds / 5);
  sources.forEach((s) => s.stop(now + seconds + 0.05));
  sources[0].onended = () => out.disconnect();
}

/** Tell the score where the story is. During the crash phase playCue('impact', strength) marks the blows, and one of GROUND or more ends the fall. */
export function setPhase(to: Phase): void {
  if (to === phase) return;
  const was = phase;
  phase = to; phaseAt = typeof performance === 'undefined' ? 0 : performance.now();
  if (to === 'crash') { struck = false; if (engine && wanted) startRig(engine); return; }
  if (was === 'crash') {
    endRig(0.7);
    const e = live();
    if (e && !struck) boom(e, 0.4); // film skipped: the crash is heard as something already over
    next = 0; loop = 0; loopStart = -1; lead = 1.6;
    schedule();
  }
}

// Running and resting -------------------------------------------------------------------------------------------------

function run() {
  clearTimeout(sleep);
  clearInterval(timer);
  timer = setInterval(schedule, TIMER_MS);
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  if (engine) { glide(engine.master.gain, 1, 2); if (phase === 'crash') startRig(engine); }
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
  ctx = null; engine = null; building = null; rig = null;
  next = 0; loop = 0; loopStart = -1; lead = 0.2; voiceEnds = []; fxEnds = []; lastCue.clear();
  phase = 'title'; place = 'crash'; struck = false;
}

/** Move the arrangement to another part of the planet. The clock and harmony carry on underneath. */
export function setPlace(to: Place): void {
  if (to === place) return;
  place = to;
  const e = engine;
  if (!e) return;
  const mix = mixes[to];
  for (const part of PARTS) glide(e.buses[part].gain, LEVEL[part] * (mix.parts[part] ?? 0), 3);
  glide(e.tone.frequency, mix.tone, 2.5);
  glide(e.far.frequency, farHz(mix), 3);
  glide(e.mbiraDry.gain, mix.near, 3);
  glide(e.dry.gain, mix.dry, 3);
  glide(e.wet.gain, mix.wet, 3);
  glide(e.wind.gain, mix.wind, 3);
}

// Effects -------------------------------------------------------------------------------------------------------------

const live = () => (engine && wanted && engine.ctx.state === 'running' ? engine : null);
function room(e: Engine, end: number) {
  const now = e.ctx.currentTime;
  fxEnds = fxEnds.filter((t) => t > now);
  if (fxEnds.length >= (phase === 'crash' ? MAX_FX_FILM : MAX_FX)) return false;
  fxEnds.push(end);
  return true;
}
/** A burst of filtered noise that swells to `level` and dies away; the filter glides from f0 to f1. */
function puff(e: Engine, delay: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, level: number, attack: number) {
  const c = e.ctx, at = c.currentTime + 0.005 + delay;
  if (!room(e, at + dur)) return;
  const s = c.createBufferSource(), g = gainNode(c, 0, e.sfx), f = filterNode(c, type, f0, q, g);
  s.buffer = e.noise; s.loop = true;
  f.frequency.setValueAtTime(f0, at);
  f.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  s.connect(f);
  s.start(at, Math.random() * 3.5); s.stop(at + dur + 0.02);
  s.onended = () => g.disconnect();
}
function tone(e: Engine, delay: number, dur: number, f0: number, f1: number, level: number, attack = 0.004, type: OscillatorType = 'sine') {
  const c = e.ctx, at = c.currentTime + 0.005 + delay;
  if (!room(e, at + dur)) return;
  const o = c.createOscillator(), g = gainNode(c, 0, e.sfx);
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(level, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, at + dur);
  o.connect(g);
  o.start(at); o.stop(at + dur + 0.02);
  o.onended = () => g.disconnect();
}
/** Something very heavy meets the ground, then metal settles. */
function boom(e: Engine, k: number) {
  tone(e, 0, 1.6, 96, 31, 0.75 * k);
  tone(e, 0, 0.5, 190, 62, 0.35 * k, 0.003, 'triangle');
  puff(e, 0, 2.6, 'lowpass', 900, 70, 0.7, 0.9 * k, 0.008);
  puff(e, 0.05, 0.9, 'bandpass', 1500, 300, 0.8, 0.3 * k, 0.01);
  tone(e, 0.5, 2.4, 147, 139, 0.07 * k, 0.3);
  puff(e, 1.1, 1.8, 'bandpass', 520, 260, 7, 0.16 * k, 0.5);
}

const GAP: Partial<Record<Cue, number>> = { bump: 70, step: 120, land: 120, impact: 250 }; // ms; a tumbling pile must not become a machine gun

/** One sound for each thing the world reports. `strength` is 0..1 and scales loudness. Silent while sound is off. */
export function playCue(cue: Cue, strength = 1): void {
  if (cue === 'impact' && phase === 'crash' && strength >= GROUND) { struck = true; endRig(0.12); }
  const e = live();
  if (!e) return;
  const now = performance.now();
  if (now - (lastCue.get(cue) ?? -1e9) < (GAP[cue] ?? 40)) return;
  lastCue.set(cue, now);
  const k = Number.isFinite(strength) ? Math.max(0.05, Math.min(1, strength)) : 1, vary = 0.88 + Math.random() * 0.24;
  switch (cue) {
    case 'step': // a boot in dust, heard through a suit
      puff(e, 0, 0.13, 'lowpass', 850 * vary, 240, 0.6, 0.15 * k, 0.012);
      tone(e, 0, 0.09, 92 * vary, 58, 0.1 * k);
      break;
    case 'jump':
      puff(e, 0, 0.34, 'bandpass', 480, 1300 * vary, 1.1, 0.13 * k, 0.05);
      tone(e, 0, 0.14, 74, 118, 0.09 * k);
      break;
    case 'land':
      tone(e, 0, 0.24, 98 * vary, 42, 0.32 * k);
      puff(e, 0.01, 0.45, 'lowpass', 1100, 180, 0.6, 0.22 * k, 0.02);
      break;
    case 'throw':
      puff(e, 0, 0.32, 'bandpass', 700, 2100 * vary, 1.6, 0.17 * k, 0.09);
      break;
    case 'pickup':
      tone(e, 0, 0.3, 330, 332, 0.06 * k, 0.015);
      tone(e, 0.08, 0.42, 494, 496, 0.06 * k, 0.015);
      break;
    case 'bump':
      tone(e, 0, 0.16, 210 * vary, 96, 0.24 * k, 0.003, 'triangle');
      puff(e, 0, 0.08, 'bandpass', 1500 * vary, 650, 1.4, 0.14 * k, 0.002);
      break;
    case 'open': // the visor display wakes: a bright fourth and a breath
      tone(e, 0, 0.9, 740, 740, 0.04 * k, 0.02);
      tone(e, 0.07, 1.1, 988, 988, 0.035 * k, 0.02);
      puff(e, 0, 0.3, 'highpass', 3200, 5200, 0.5, 0.022 * k, 0.08);
      break;
    case 'impact':
      boom(e, phase === 'crash' ? k : 0.6 * k);
      break;
    case 'launch':
      puff(e, 0, 2.4, 'lowpass', 240, 1500, 0.8, 0.45 * k, 0.35);
      puff(e, 0.1, 2, 'bandpass', 600, 2600, 1.5, 0.1 * k, 0.5);
      tone(e, 0, 1.9, 58, 172, 0.2 * k, 0.25, 'triangle');
      break;
  }
}
