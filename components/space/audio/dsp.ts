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

function finish(out: Float32Array, rate: number, inS: number, outS: number) {
  const a = Math.floor(rate * inS), b = Math.floor(rate * outS);
  for (let i = 0; i < a; i++) out[i] *= i / a;
  for (let i = 0; i < b; i++) out[out.length - 1 - i] *= i / b;
  let peak = 1e-6;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < out.length; i++) out[i] /= peak;
  return out;
}

/** A mbira key: a Karplus-Strong loop started by a soft thumb, a steady fundamental, and the key's short inharmonic chime. */
export function mbiraKey(rate: number, midi: number) {
  const hz = midiHz(midi), rand = rng(midi * 65537 + 3);
  const out = new Float32Array(Math.floor(rate * 1.2));
  const period = rate / hz - 0.5; // the two-point average below adds half a sample of delay
  const n = Math.floor(period - 0.1), frac = period - n, c = (1 - frac) / (1 + frac); // allpass makes up the fraction
  const loop = 10 ** (-3 / (hz * 1.9));
  const line = new Float32Array(n);
  let lp = 0, mean = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { lp += 0.16 * (rand() * 2 - 1 - lp); line[i] = lp; }
  for (const v of line) mean += v / n;
  for (let i = 0; i < n; i++) line[i] -= mean;
  let prev = 0, ax = 0, ay = 0, j = 0, top = 1e-6;
  for (let i = 0; i < out.length; i++) {
    const y = line[j], x = loop * (y + prev) * 0.5;
    out[i] = y; top = Math.max(top, Math.abs(y));
    prev = y; ay = c * x + ax - c * ay; ax = x; line[j] = ay;
    if (++j === n) j = 0;
  }
  const w = (2 * Math.PI * hz) / rate;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    out[i] = 0.5 * (out[i] / top) + 0.55 * Math.sin(w * i) * Math.exp(-t * 3.6) + 0.12 * Math.sin(w * 5.4 * i) * Math.exp(-t * 26);
  }
  return finish(out, rate, 0.002, 0.15);
}

/** Open air between far cliffs: a slow bloom, no early walls, darkening as it fades. 2.8 s, to keep the convolver light. */
export function voidImpulse(rate: number, seed: number) {
  const out = new Float32Array(Math.floor(rate * 2.8)), rand = rng(seed), pre = Math.floor(rate * 0.04);
  let lp = 0;
  for (let i = pre; i < out.length; i++) {
    const t = (i - pre) / rate;
    lp += (0.08 + 0.42 * Math.exp(-t * 1.7)) * (rand() * 2 - 1 - lp);
    out[i] = lp * Math.exp(-t * 2.1) * Math.min(1, t / 0.16);
  }
  const fade = Math.floor(rate * 0.4);
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return out;
}

export function whiteNoise(rate: number, seconds: number, seed: number) {
  const out = new Float32Array(Math.floor(rate * seconds)), rand = rng(seed);
  for (let i = 0; i < out.length; i++) out[i] = rand() * 2 - 1;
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
