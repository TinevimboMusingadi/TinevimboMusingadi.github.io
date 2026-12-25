import { GRAVITY } from '../world';

// Free fall down to 70 km (speed from energy), then an exponential atmosphere after Allen and Eggers (1958): with entry speed vE and drag
// parameter B, speed at height h is vE exp(-B e^(-h/H)). The heights are timed to the shots of CrashFilm; how speed, load and heating follow
// from height is the real relation.
const V_ENTRY = 3400, H = 11, B = 3, SIN = 0.35, AIR = 70; // m/s, km, -, sine of the entry angle, km
const PATH: [t: number, km: number][] = [[0, 260], [4.4, 225], [7.8, 70], [9.3, 30], [10.8, 9], [11.65, 0]]; // seconds into the film
export const GROUND = 0.8; // 'impact' cues this strong are the ground; weaker ones are blows on the way down

export function entry(t: number) {
  const i = PATH.findIndex((p) => t < p[0]), b = PATH[i], a = PATH[i - 1];
  const km = b && a ? a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]) : 0;
  const y = B * Math.exp(-km / H), v = Math.sqrt(V_ENTRY ** 2 - 2 * GRAVITY * Math.max(0, km - AIR) * 1000) * Math.exp(-y);
  return {
    km, v, // km, m/s
    load: (v * v * SIN * y) / (H * 1000) / 9.81, // deceleration in Earth g
    heat: (Math.sqrt(y) * Math.exp(-3 * y)) / 0.2476, // convective heating goes as sqrt(density) times speed cubed; share of its peak
    call: km > 225 ? 'Passing an uncharted world' : km > AIR ? 'Something has us. Losing height' : km > 24 ? 'Peak heating. No signal through the plasma' : km > 9 ? 'Peak load' : 'Brace',
  };
}
export const gravityText = `${GRAVITY.toFixed(1)} m/s²`;
