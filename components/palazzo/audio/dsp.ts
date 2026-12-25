// Sample generators, free of Web Audio so they can be tested in Node.

export const midiHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Small seeded generator (mulberry32), so every visit gets the same instruments. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One Karplus-Strong string added into `out`. `soft` 0..1 darkens the pluck, `t60` is the decay in seconds. */
function string(out: Float32Array, rate: number, hz: number, t60: number, soft: number, pick: number, level: number, rand: () => number) {
  const damp = 0.5; // two-point average in the loop: half a sample of delay
  const period = rate / hz - damp;
  const n = Math.floor(period - 0.1);
  const frac = period - n; // 0.1..1.1, made up by an allpass so the string is in tune
  const c = (1 - frac) / (1 + frac);
  const loop = 10 ** (-3 / (hz * t60));
  const noise = new Float32Array(n);
  let lp = 0, mean = 0;
  for (let i = 0; i < n; i++) { lp += (1 - soft) * (rand() * 2 - 1 - lp); noise[i] = lp; mean += lp / n; }
  const line = new Float32Array(n);
  const p = Math.max(1, Math.floor(n * pick)); // plucking point: notches the harmonics that have a node there
  for (let i = 0; i < n; i++) line[i] = noise[i] - mean - 0.8 * (noise[(i - p + n) % n] - mean);
  let prev = 0, ax = 0, ay = 0, j = 0;
  for (let i = 0; i < out.length; i++) {
    const y = line[j];
    out[i] += y * level;
    const x = loop * (y * (1 - damp) + prev * damp);
    prev = y;
    ay = c * x + ax - c * ay;
    ax = x;
    line[j] = ay;
    if (++j === n) j = 0;
  }
}

function finish(out: Float32Array, rate: number) {
  const inS = Math.floor(rate * 0.0015), outS = Math.floor(rate * 0.12);
  for (let i = 0; i < inS; i++) out[i] *= i / inS;
  for (let i = 0; i < outS; i++) out[out.length - 1 - i] *= i / outS;
  let peak = 1e-6;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}

/** A gut-strung double course: two strings a hair apart. */
export function lutePluck(rate: number, midi: number) {
  const out = new Float32Array(Math.floor(rate * 2.4));
  const hz = midiHz(midi), rand = rng(midi * 7919);
  const t60 = Math.max(1.4, 4.2 - (midi - 38) * 0.06);
  string(out, rate, hz * 1.0006, t60, 0.62, 0.17, 0.6, rand);
  string(out, rate, hz * 0.9994, t60 * 0.9, 0.7, 0.21, 0.4, rand);
  return finish(out, rate);
}

/** A thumbed metal key: a dark string, the key's high inharmonic overtone, and a trace of shell buzz. */
export function mbiraPluck(rate: number, midi: number) {
  const out = new Float32Array(Math.floor(rate * 1.1));
  const hz = midiHz(midi), rand = rng(midi * 104729);
  string(out, rate, hz, 1.5, 0.88, 0.45, 1, rand);
  finish(out, rate);
  const w = (2 * Math.PI * hz) / rate;
  let buzz = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    const body = 0.55 * out[i] + 0.5 * Math.sin(w * i) * Math.exp(-t * 4.5);
    buzz += 0.4 * ((rand() * 2 - 1) * Math.max(0, body - 0.25) - buzz);
    out[i] = body + 0.09 * Math.sin(w * 5.9 * i) * Math.exp(-t * 22) + 0.3 * buzz;
  }
  return finish(out, rate);
}

/** Stone hall: a few early reflections, then a tail that grows darker as it fades. Under 2.5 s. */
export function hallImpulse(rate: number, seed: number) {
  const out = new Float32Array(Math.floor(rate * 2.3));
  const rand = rng(seed);
  const pre = Math.floor(rate * 0.022);
  let lp = 0;
  for (let i = pre; i < out.length; i++) {
    const t = (i - pre) / rate;
    lp += (0.12 + 0.5 * Math.exp(-t * 2.4)) * (rand() * 2 - 1 - lp);
    out[i] = lp * Math.exp(-t * 3.1) * Math.min(1, t / 0.03 + 0.15);
  }
  for (let r = 0; r < 7; r++) out[pre + Math.floor(rate * (0.004 + 0.075 * rand()))] += (rand() < 0.5 ? -1 : 1) * (0.75 - r * 0.07);
  const fade = Math.floor(rate * 0.2);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

export function whiteNoise(rate: number, seconds: number, seed: number) {
  const out = new Float32Array(Math.floor(rate * seconds));
  const rand = rng(seed);
  for (let i = 0; i < out.length; i++) out[i] = rand() * 2 - 1;
  return out;
}

/** One wooden escapement click; tock is lower than tick. */
export function clockTick(rate: number, tock: boolean) {
  const out = new Float32Array(Math.floor(rate * 0.06));
  const hz = tock ? 1250 : 1900, rand = rng(tock ? 5 : 9);
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] = (Math.sin(2 * Math.PI * hz * t) + 0.5 * (rand() * 2 - 1)) * Math.exp(-t * 130) * Math.min(1, t / 0.0008) * 0.6;
  }
  return out;
}

/** Straight up to 0.34, then bends towards a ceiling of 0.48 (-6.4 dBFS), which nothing can pass. */
export function ceilingCurve() {
  const n = 2049, curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    curve[i] = Math.sign(x) * (a < 0.34 ? a : 0.34 + 0.14 * Math.tanh((a - 0.34) / 0.14));
  }
  return curve;
}
