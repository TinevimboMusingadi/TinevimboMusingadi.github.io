// Physics for the crash site: a small rigid-sphere engine, plus the exact pieces of orbital mechanics and relativity shown at the
// Gravity Field. Pure (no three, no DOM) so all of it is tested in Node. SI units unless a comment says otherwise.
import { GRAVITY, SHIP, WORLD_R, groundAt, siteToWorld, sites, terrain, type Obstacle } from '../world';

/* ---------- rigid spheres ---------- */
export type Kind = 'orb' | 'seed' | 'puff' | 'iron';
interface KindSpec { name: string; r: number; density: number; e: number; mu: number; roll: number; drag: number; toss: number }
/** e restitution, mu friction, roll rolling resistance (high: the ground is soft dust, so things rest on gentle slopes), drag = k in a = -k|v|v (per metre), toss = throwing speed. */
export const KINDS: Record<Kind, KindSpec> = {
  orb: { name: 'cargo orb', r: 0.3, density: 180, e: 0.5, mu: 0.5, roll: 0.11, drag: 0.002, toss: 11 },
  seed: { name: 'alien seed', r: 0.21, density: 90, e: 0.86, mu: 0.6, roll: 0.1, drag: 0.006, toss: 14 },
  puff: { name: 'puffball', r: 0.36, density: 2, e: 0.55, mu: 0.5, roll: 0.12, drag: 1.1, toss: 9 }, // falls at under 2 m/s
  iron: { name: 'iron meteorite', r: 0.2, density: 7800, e: 0.18, mu: 0.7, roll: 0.16, drag: 0.0001, toss: 6.5 },
};
export interface Body {
  kind: Kind; r: number; m: number; x: number; y: number; z: number; px: number; py: number; pz: number; // p* = position one step earlier
  vx: number; vy: number; vz: number; wx: number; wy: number; wz: number; q: [number, number, number, number];
  home: [number, number, number]; contact: boolean; asleep: boolean; still: number; held: boolean; ghost: number; // ghost: seconds during which the visitor can't touch it
}
export interface Visitor { x: number; y: number; z: number; vx: number; vy: number; vz: number }

export const STEP = 1 / 120;
const VMAX = 18; // 0.15 m per step: less than the smallest radius, so nothing can pass through a surface between steps
const HULL_A = SHIP.R + 0.8, HULL_B = 9; // outer hull as a half ellipsoid
const HALF = SHIP.HALL_W / 2, HALL_TOP = SHIP.DECK_Y + 3, CABIN_TOP = SHIP.DECK_Y + SHIP.CABIN_H;
const RAMP = SHIP.DECK_Y / (SHIP.RAMP_END - SHIP.HATCH_Z), RAMP_N = 1 / Math.hypot(1, RAMP);
const OBSTACLE_H = 3;
const VR = 0.38, VM = 80; // visitor: a capsule 1.7 m tall, 80 kg

export function makeBody(kind: Kind, x: number, z: number, size = 1): Body {
  const k = KINDS[kind], r = k.r * size, y = (groundAt(x, z) ?? terrain(x, z)) + r + 0.05;
  return { kind, r, m: (4 / 3) * Math.PI * r ** 3 * k.density, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, q: [0, 0, 0, 1], home: [x, y, z], contact: false, asleep: false, still: 0, held: false, ghost: 0 };
}

/** Where everything starts: around the wreck, along the paths to the sites, and a handful at the Gravity Field. Always the same. */
export function scatter(): Body[] {
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: Body[] = [], order: Kind[] = ['orb', 'seed', 'puff', 'iron', 'seed', 'orb', 'puff', 'iron', 'orb', 'seed'];
  let n = 0;
  const add = (x: number, z: number) => {
    for (let i = 0; i < 12 && out.some((b) => Math.hypot(b.x - x, b.z - z) < 1); i++) { x += rnd() - 0.5; z += rnd() + 0.2; }
    out.push(makeBody(order[n++ % order.length], x, z, 0.85 + rnd() * 0.35));
  };
  for (let i = 0; i < 7; i++) { const k = 0.12 + i * 0.13; add(9 * (1 - k) + (rnd() - 0.5) * 9, 44 - k * 20 + (rnd() - 0.5) * 3); } // between the start and the ramp
  for (let i = 0; i < 7; i++) { const a = (rnd() - 0.5) * 2.1, r = 25 + rnd() * 17; add(Math.sin(a) * r, Math.cos(a) * r); } // around the front of the wreck
  for (const t of sites) { const d = Math.hypot(t.x, t.z), nx = t.x / d, nz = t.z / d; for (let i = 0; i < 2; i++) { const r = 28 + rnd() * (d - 44), w = (i ? 1 : -1) * (1.4 + rnd() * 2.4); add(nx * r - nz * w, nz * r + nx * w); } }
  const g = sites.find((t) => t.id === 'physics')!;
  for (const [x, z] of [[-3, 7.5], [3.2, 7], [-2.6, 5], [3, 9.6], [-1.8, 10], [4.4, 8.4], [-5.2, 9], [2.4, 5]]) { const w = siteToWorld(g, x, z); add(w.x, w.z); }
  return out;
}

export class Sim {
  bodies: Body[]; obstacles: Obstacle[]; time = 0; wind = true;
  /** The most noticeable knock since the caller last cleared it, already weakened by distance from the visitor (0..1). */
  knock = 0;
  alpha = 1; // how far the present lies between the last two steps
  private acc = 0;
  private ear: Visitor | null = null;
  constructor(bodies: Body[], obstacles: Obstacle[] = []) { this.bodies = bodies; this.obstacles = obstacles; }

  advance(dt: number, visitor: Visitor | null = null) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= STEP) { this.step(visitor); this.acc -= STEP; }
    this.alpha = this.acc / STEP;
  }
  wakeNear(x: number, y: number, z: number, d = 1.2) { for (const b of this.bodies) if (b.asleep && (b.x - x) ** 2 + (b.y - y) ** 2 + (b.z - z) ** 2 < d * d) wake(b); }
  hold(b: Body) { b.held = true; wake(b); b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; this.wakeNear(b.x, b.y, b.z); }
  /** Let go at velocity v. If it was poking into something solid, it starts from the visitor's eye instead. */
  release(b: Body, eye: [number, number, number], v: [number, number, number]) {
    const mid = [0.5, 1].every((t) => this.free(eye[0] + (b.x - eye[0]) * t, eye[1] + (b.y - eye[1]) * t, eye[2] + (b.z - eye[2]) * t, b.r));
    if (!mid) [b.x, b.y, b.z] = eye;
    b.px = b.x; b.py = b.y; b.pz = b.z; b.held = false; b.ghost = 0.5; wake(b);
    [b.vx, b.vy, b.vz] = v; b.wx = -v[2] * 0.6; b.wz = v[0] * 0.6; b.wy = 0;
  }
  free(x: number, y: number, z: number, r: number) {
    const t = this.probe; t.x = x; t.y = y; t.z = z; t.r = r; t.vx = t.vy = t.vz = t.wx = t.wy = t.wz = 0;
    this.solid(t); return Math.abs(t.x - x) + Math.abs(t.y - y) + Math.abs(t.z - z) < 0.02;
  }
  private probe = makeBody('orb', 0, 40);

  step(visitor: Visitor | null) {
    const B = this.bodies, n = B.length; this.time += STEP; this.ear = visitor;
    const gust = this.wind ? Math.sin(this.time * 0.37) * Math.sin(this.time * 0.11 + 1) : 0; // a breeze that averages to nothing
    const wx = gust * 1.1, wz = gust * 0.7 * Math.cos(this.time * 0.05);
    for (let i = 0; i < n; i++) {
      const b = B[i]; b.px = b.x; b.py = b.y; b.pz = b.z;
      if (b.held) continue;
      if (b.ghost > 0) b.ghost -= STEP;
      const puff = b.kind === 'puff';
      if (b.asleep) { if (puff && visitor && gust * gust > 0.45 && (b.x - visitor.x) ** 2 + (b.z - visitor.z) ** 2 < 1600) wake(b); else continue; }
      b.vy -= GRAVITY * STEP;
      const ax = puff ? b.vx - wx : b.vx, az = puff ? b.vz - wz : b.vz, k = 1 / (1 + KINDS[b.kind].drag * Math.hypot(ax, b.vy, az) * STEP); // implicit, so stable at any drag
      b.vx += ax * (k - 1); b.vy *= k; b.vz += az * (k - 1);
      const sp = Math.hypot(b.vx, b.vy, b.vz); if (sp > VMAX) { const f = VMAX / sp; b.vx *= f; b.vy *= f; b.vz *= f; }
      b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP; b.contact = false; spin(b);
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) this.pair(B[i], B[j]);
    for (let i = 0; i < n; i++) {
      const b = B[i]; if (b.held) continue;
      if (visitor && b.ghost <= 0) this.shove(b, visitor);
      if (b.asleep) continue;
      this.solid(b);
      if (!(b.y > -40) || !Number.isFinite(b.x + b.z)) { [b.x, b.y, b.z] = b.home; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; }
      if (b.contact && b.vx * b.vx + b.vy * b.vy + b.vz * b.vz < 0.003 && (b.wx * b.wx + b.wy * b.wy + b.wz * b.wz) * b.r * b.r < 0.006) { if ((b.still += STEP) > 0.5) { b.asleep = true; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } } else b.still = 0;
    }
  }

  private heard(b: Body, speed: number) {
    const v = this.ear; if (!v || speed < 0.9) return;
    const d2 = (b.x - v.x) ** 2 + (b.y - v.y) ** 2 + (b.z - v.z) ** 2;
    this.knock = Math.max(this.knock, (Math.min(1, speed / 8) * (b.kind === 'puff' ? 0.15 : 1)) / (1 + d2 / 60));
  }

  private pair(a: Body, b: Body) {
    if (a.held || b.held || (a.asleep && b.asleep)) return;
    const R = a.r + b.r, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; if (Math.abs(dx) > R || Math.abs(dz) > R || Math.abs(dy) > R) return;
    const d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R) return;
    const d = Math.sqrt(d2), nx = d > 1e-6 ? dx / d : 0, ny = d > 1e-6 ? dy / d : 1, nz = d > 1e-6 ? dz / d : 0;
    const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
    if (vn < -0.08) { if (a.asleep) wake(a); if (b.asleep) wake(b); }
    const ia = a.asleep ? 0 : 1 / a.m, ib = b.asleep ? 0 : 1 / b.m, im = ia + ib, push = (R - d) / im;
    a.x -= nx * push * ia; a.y -= ny * push * ia; a.z -= nz * push * ia; b.x += nx * push * ib; b.y += ny * push * ib; b.z += nz * push * ib;
    a.contact = b.contact = true;
    if (vn >= 0) return;
    const ka = KINDS[a.kind], kb = KINDS[b.kind];
    const jn = (-(1 + (vn < -0.4 ? Math.sqrt(ka.e * kb.e) : 0)) * vn) / im;
    a.vx -= nx * jn * ia; a.vy -= ny * jn * ia; a.vz -= nz * jn * ia; b.vx += nx * jn * ib; b.vy += ny * jn * ib; b.vz += nz * jn * ib;
    this.heard(a, -vn);
    // friction at the touching point: relative surface velocity is dv - (ra wa + rb wb) x n
    const sx = a.wx * a.r + b.wx * b.r, sy = a.wy * a.r + b.wy * b.r, sz = a.wz * a.r + b.wz * b.r;
    let tx = b.vx - a.vx - (sy * nz - sz * ny), ty = b.vy - a.vy - (sz * nx - sx * nz), tz = b.vz - a.vz - (sx * ny - sy * nx);
    const tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz;
    const slip = Math.hypot(tx, ty, tz); if (slip < 1e-5) return;
    tx /= slip; ty /= slip; tz /= slip;
    const jt = Math.min(Math.sqrt(ka.mu * kb.mu) * jn, slip / (3.5 * im));
    a.vx += tx * jt * ia; a.vy += ty * jt * ia; a.vz += tz * jt * ia; b.vx -= tx * jt * ib; b.vy -= ty * jt * ib; b.vz -= tz * jt * ib;
    const cx = ny * tz - nz * ty, cy = nz * tx - nx * tz, cz = nx * ty - ny * tx, qa = (2.5 * jt * ia) / a.r, qb = (2.5 * jt * ib) / b.r;
    a.wx += cx * qa; a.wy += cy * qa; a.wz += cz * qa; b.wx += cx * qb; b.wy += cy * qb; b.wz += cz * qb;
  }

  private shove(b: Body, v: Visitor) {
    const dx = b.x - v.x, dz = b.z - v.z, R = VR + b.r; if (dx * dx + dz * dz > R * R) return;
    const dy = b.y - Math.max(v.y + VR, Math.min(v.y + 1.7 - VR, b.y)), d = Math.hypot(dx, dy, dz); if (d >= R || d < 1e-5) return;
    const nx = dx / d, ny = dy / d, nz = dz / d, vn = (b.vx - v.vx) * nx + (b.vy - v.vy) * ny + (b.vz - v.vz) * nz;
    wake(b);
    const share = VM / (VM + b.m), out = Math.min(R - d, 0.05) * share; b.x += nx * out; b.y += ny * out; b.z += nz * out;
    if (vn < 0) { const j = -1.3 * vn * share; b.vx += nx * j; b.vy += ny * j; b.vz += nz * j; this.heard(b, -vn); }
  }

  /** Everything that never moves: obstacles, the ship, the ground and the edge of the world. */
  private solid(b: Body) {
    const O = this.obstacles;
    for (let i = 0; i < O.length; i++) {
      const dx = b.x - O[i][0], dz = b.z - O[i][1], R = O[i][2] + b.r; if (dx > R || dx < -R || dz > R || dz < -R) continue;
      const d = Math.hypot(dx, dz); if (d >= R) continue;
      const top = terrain(O[i][0], O[i][1]) + OBSTACLE_H; if (b.y - b.r > top) continue;
      const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
      if (b.y > top) this.hit(b, nx * 0.6, 0.8, nz * 0.6, Math.min(b.r, (top + b.r - b.y) * 0.8)); // lands on top and slides off
      else this.hit(b, nx, 0, nz, R - d);
    }
    const r = Math.hypot(b.x, b.z), lane = Math.abs(b.x) < HALF && b.z > 0;
    let inside = false;
    if (r < HULL_A + 1 && b.y < HULL_B + 1) {
      const y = Math.max(0, b.y), qv = (r / HULL_A) ** 2 + (y / HULL_B) ** 2, hall = lane && b.y < HALL_TOP;
      inside = qv < 1 && ((r < SHIP.CABIN_R && b.y < CABIN_TOP) || hall);
      if (inside) {
        const top = r < SHIP.CABIN_R ? CABIN_TOP : HALL_TOP; if (b.y > top - b.r) this.hit(b, 0, -1, 0, b.y - top + b.r);
        if (r > SHIP.CABIN_R - b.r) { if (!hall) this.hit(b, -b.x / r, 0, -b.z / r, r - SHIP.CABIN_R + b.r); else if (Math.abs(b.x) > HALF - b.r) this.hit(b, -Math.sign(b.x), 0, 0, Math.abs(b.x) - HALF + b.r); }
      } else if (!hall) {
        const gx = b.x / HULL_A ** 2, gy = y / HULL_B ** 2, gz = b.z / HULL_A ** 2, g = Math.hypot(gx, gy, gz), dist = (qv - 1) / (2 * g);
        if (dist < b.r) this.hit(b, gx / g, gy / g, gz / g, b.r - dist);
      }
    }
    const onRamp = b.z > SHIP.HATCH_Z && b.z < SHIP.RAMP_END, ax = Math.abs(b.x);
    if (onRamp && ax >= HALF && ax < HALF + b.r && b.y < SHIP.DECK_Y - (b.z - SHIP.HATCH_Z) * RAMP) this.hit(b, Math.sign(b.x), 0, 0, HALF + b.r - ax); // side of the ramp
    if (inside || (lane && b.z < SHIP.RAMP_END && b.y < HALL_TOP)) {
      const h = groundAt(b.x, b.z) ?? SHIP.DECK_Y;
      if (onRamp) { const d = (b.y - h) * RAMP_N; if (d < b.r) this.hit(b, 0, RAMP_N, RAMP * RAMP_N, b.r - d); } else if (b.y - h < b.r) this.hit(b, 0, 1, 0, b.r - b.y + h);
    } else {
      const h = terrain(b.x, b.z);
      if (b.y - h < b.r * 3 + 0.3) {
        const E = 0.2, sx = (terrain(b.x + E, b.z) - terrain(b.x - E, b.z)) / (2 * E), sz = (terrain(b.x, b.z + E) - terrain(b.x, b.z - E)) / (2 * E), k = 1 / Math.hypot(sx, 1, sz), d = (b.y - h) * k;
        if (d < b.r) this.hit(b, -sx * k, k, -sz * k, b.r - d);
      }
    }
    const e = Math.hypot(b.x, b.z); if (e > WORLD_R) this.hit(b, -b.x / e, 0, -b.z / e, e - WORLD_R);
  }

  /** Contact with something immovable: push out, bounce, then friction that turns sliding into rolling. */
  private hit(b: Body, nx: number, ny: number, nz: number, depth: number) {
    b.x += nx * depth; b.y += ny * depth; b.z += nz * depth; b.contact = true;
    const vn = b.vx * nx + b.vy * ny + b.vz * nz; if (vn >= 0) return;
    const k = KINDS[b.kind], jn = -(1 + (vn < -0.35 ? k.e : 0)) * vn;
    b.vx += nx * jn; b.vy += ny * jn; b.vz += nz * jn; this.heard(b, -vn);
    let tx = b.vx - b.r * (b.wy * nz - b.wz * ny), ty = b.vy - b.r * (b.wz * nx - b.wx * nz), tz = b.vz - b.r * (b.wx * ny - b.wy * nx);
    const tn = tx * nx + ty * ny + tz * nz; tx -= tn * nx; ty -= tn * ny; tz -= tn * nz;
    const slip = Math.hypot(tx, ty, tz);
    if (slip > 1e-6) {
      tx /= slip; ty /= slip; tz /= slip; const jt = Math.min(k.mu * jn, slip / 3.5), s = (2.5 * jt) / b.r; // a solid ball has I = 2/5 m r^2
      b.vx -= tx * jt; b.vy -= ty * jt; b.vz -= tz * jt; b.wx += (ny * tz - nz * ty) * s; b.wy += (nz * tx - nx * tz) * s; b.wz += (nx * ty - ny * tx) * s;
    }
    const vm = b.vx * nx + b.vy * ny + b.vz * nz, ux = b.vx - vm * nx, uy = b.vy - vm * ny, uz = b.vz - vm * nz, u = Math.hypot(ux, uy, uz), f = u > 0 ? Math.max(0, 1 - (k.roll * jn) / u) : 0;
    b.vx = vm * nx + ux * f; b.vy = vm * ny + uy * f; b.vz = vm * nz + uz * f; b.wx *= f; b.wy *= f; b.wz *= f;
  }
}
function wake(b: Body) { b.asleep = false; b.still = 0; }
function spin(b: Body) {
  const h = STEP / 2, [x, y, z, w] = b.q, { wx, wy, wz } = b;
  const nx = x + h * (wx * w + wy * z - wz * y), ny = y + h * (wy * w + wz * x - wx * z), nz = z + h * (wz * w + wx * y - wy * x), nw = w - h * (wx * x + wy * y + wz * z), l = 1 / Math.hypot(nx, ny, nz, nw);
  b.q[0] = nx * l; b.q[1] = ny * l; b.q[2] = nz * l; b.q[3] = nw * l;
}

/* ---------- Newtonian orbits (leapfrog, which is symplectic: the energy error stays bounded) ---------- */
export interface Probe { x: number; y: number; vx: number; vy: number }
export function orbitStep(p: Probe, gm: number, dt: number) {
  const kick = () => { const r2 = p.x * p.x + p.y * p.y, a = (-gm / (r2 * Math.sqrt(r2))) * (dt / 2); p.vx += p.x * a; p.vy += p.y * a; };
  kick(); p.x += p.vx * dt; p.y += p.vy * dt; kick();
}
export const orbitEnergy = (p: Probe, gm: number) => (p.vx ** 2 + p.vy ** 2) / 2 - gm / Math.hypot(p.x, p.y);
export type Fate = 'crash' | 'escape' | 'circle' | 'ellipse';
/** What will become of a probe: eccentricity from its energy and angular momentum, then the closest approach against the star's radius. */
export function fate(p: Probe, gm: number, starR: number): { fate: Fate; e: number; period: number; peri: number } {
  const E = orbitEnergy(p, gm), L = p.x * p.vy - p.y * p.vx, e = Math.sqrt(Math.max(0, 1 + (2 * E * L * L) / (gm * gm))), peri = (L * L) / gm / (1 + e);
  const inward = p.x * p.vx + p.y * p.vy < -1e-9;
  if (peri < starR && (E < 0 || inward)) return { fate: 'crash', e, period: 0, peri };
  if (E >= 0) return { fate: 'escape', e, period: Infinity, peri };
  return { fate: e < 0.06 ? 'circle' : 'ellipse', e, period: 2 * Math.PI * Math.sqrt((-gm / (2 * E)) ** 3 / gm), peri };
}

/* ---------- light near a Schwarzschild black hole. Lengths in units of rs ---------- */
export const B_CRIT = (3 * Math.sqrt(3)) / 2; // 2.598 rs
/** One RK4 step of u'' + u = 1.5 u^2 (u = rs / r, primes are d/dphi). */
function geodesic(u: number, w: number, h: number): [number, number] {
  const f = (v: number) => 1.5 * v * v - v;
  const k1u = w, k1w = f(u), k2u = w + (h / 2) * k1w, k2w = f(u + (h / 2) * k1u), k3u = w + (h / 2) * k2w, k3w = f(u + (h / 2) * k2u), k4u = w + h * k3w, k4w = f(u + h * k3u);
  return [u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u), w + (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w)];
}
/** Bending angle of a ray that comes from and returns to infinity, in radians; null if it falls in. */
export function deflection(b: number, h = 0.002): number | null {
  let u = 0, w = 1 / b, phi = 0;
  while (phi < 60) { const [nu, nw] = geodesic(u, w, h); if (nu >= 1) return null; if (nu <= 0 && phi > 0) return phi + (h * u) / (u - nu) - Math.PI; u = nu; w = nw; phi += h; }
  return null;
}
export interface Ray { captured: boolean; duration: number; pts: Float64Array } // pts: x, y pairs, equally spaced in a distant observer's time
/** Path of a ray travelling towards +x with impact parameter b, from x = -far until it leaves that range or reaches the horizon. */
export function traceRay(b: number, far: number, n = 80): Ray {
  const s = Math.sign(b) || 1, B = Math.abs(b), r0 = Math.hypot(far, B);
  let u = 1 / r0, phi = Math.asin(B / r0), t = 0, w = Math.sqrt(Math.max(0, 1 / (B * B) - u * u * (1 - u)));
  const X = [-Math.cos(phi) / u], Y = [Math.sin(phi) / u], T = [0]; let captured = false;
  for (let i = 0; i < 200000; i++) {
    const h = Math.min(0.02, (0.03 * u * u) / Math.hypot(w, u)); // about 0.03 rs along the path
    const rate = (v: number) => 1 / (B * v * v * (1 - v)); // dt/dphi
    const [nu, nw] = geodesic(u, w, h); if (nu >= 0.98) { captured = true; break; }
    t += (h / 2) * (rate(u) + rate(Math.max(nu, 1e-6))); u = nu; w = nw; phi += h;
    X.push(-Math.cos(phi) / u); Y.push(Math.sin(phi) / u); T.push(t);
    if (w < 0 && 1 / u > r0) break;
  }
  const pts = new Float64Array(n * 2); let k = 0;
  for (let i = 0; i < n; i++) { const q = (t * i) / (n - 1); while (k < T.length - 2 && T[k + 1] < q) k++; const f = Math.min(1, (q - T[k]) / (T[k + 1] - T[k] || 1)); pts[i * 2] = X[k] + (X[k + 1] - X[k]) * f; pts[i * 2 + 1] = s * (Y[k] + (Y[k + 1] - Y[k]) * f); }
  return { captured, duration: t, pts };
}

/* ---------- clocks ---------- */
/** Exact period of a pendulum of length L swinging to amplitude A (radians), by the arithmetic-geometric mean. */
export function pendulumPeriod(L: number, g: number, A = 0) {
  let a = 1, b = Math.cos(A / 2); for (let i = 0; i < 6; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return (2 * Math.PI * Math.sqrt(L / g)) / a;
}
/** Lorentz factor for speed beta = v / c. */
export const gamma = (beta: number) => 1 / Math.sqrt(1 - beta * beta);
