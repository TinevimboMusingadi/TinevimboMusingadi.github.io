// GLSL for the sky. Colours are written straight in display (sRGB) space: three applies fog after tone mapping in that same space,
// so the dome's horizon and scene.fog agree exactly. Every fragment shader is branch-free and has no loops, except the BAKE_ ones,
// which run once at start-up into small textures.

/** Directions only: the camera's position is ignored, so the sky never gets nearer, and depth is pushed to the far plane. */
export const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vD;
void main() {
  vUv = uv;
  vD = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * vD, 1.0);
  gl_Position.z = gl_Position.w * 0.99999;
}`;
export const BAKE_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const NOISE = /* glsl */ `
float hash(vec3 p) {
  vec3 a = fract(p * 0.1031);
  vec3 b = a + dot(a, a.zyx + 31.32);
  return fract((b.x + b.y) * b.z);
}
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), u.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), u.x), u.y);
  float b = mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), u.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), u.x), u.y);
  return mix(a, b, u.z);
}
float fbm(vec3 p) {
  return noise(p) * 0.5 + noise(p * 2.03 + 11.7) * 0.26 + noise(p * 4.11 + 5.3) * 0.14 + noise(p * 8.27 + 29.1) * 0.08 + noise(p * 16.4 + 3.9) * 0.04;
}
`;

/** Milky Way and nebulae over the upper hemisphere. u = azimuth as in SphereGeometry, v = elevation / 90 degrees. */
export const BAKE_NEBULA = /* glsl */ `
varying vec2 vUv;
uniform vec3 band;
${NOISE}
void main() {
  float ph = vUv.x * 6.2831853;
  float el = vUv.y * 1.5707963;
  vec3 d = vec3(-cos(ph) * cos(el), sin(el), sin(ph) * cos(el));
  float w = fbm(d * 2.6 + 40.0);
  float b = dot(d, band) + (w - 0.5) * 0.24;
  float n = fbm(d * 5.0 + w * 2.4 + 60.0);
  float fine = fbm(d * 15.0 + n * 2.0 + 80.0);
  float glow = exp(-b * b * 22.0);
  float core = exp(-b * b * 120.0);
  float lane = smoothstep(0.44, 0.66, fbm(d * vec3(7.0) + w * 3.0 + 20.0)) * exp(-b * b * 70.0);
  vec3 milky = vec3(0.30, 0.27, 0.42) * glow * (0.3 + 0.9 * n) + vec3(0.42, 0.34, 0.36) * core * (0.25 + fine);
  float c1 = smoothstep(0.46, 0.78, fbm(d * 2.1 + 90.0 + w)) * (0.35 + 0.65 * glow);
  float c2 = smoothstep(0.47, 0.75, fbm(d * 2.4 + 130.0 + w * 1.5)) * (0.35 + 0.65 * glow);
  float wisps = 0.45 + 1.2 * smoothstep(0.3, 0.75, fine);
  vec3 neb = (vec3(0.62, 0.16, 0.50) * c1 + vec3(0.08, 0.38, 0.62) * c2) * wisps;
  vec3 col = (milky + neb) * (1.0 - 0.8 * lane);
  gl_FragColor = vec4(col + (hash(vec3(gl_FragCoord.xy, 7.0)) - 0.5) / 160.0, 1.0);
}`;

/** Cloud bands of the gas giant. u = longitude, v = sin(latitude) * 0.5 + 0.5. The storm winds the bands around itself. */
export const BAKE_GIANT = /* glsl */ `
varying vec2 vUv;
${NOISE}
void main() {
  float lon0 = (vUv.x - 0.5) * 6.2831853;
  float s0 = vUv.y * 2.0 - 1.0;
  vec2 k = vec2((lon0 + 0.12) / 0.27, (s0 - 0.33) / 0.13);
  float d = length(k);
  float a = 5.5 * exp(-d * d * 0.55);
  vec2 q = vec2(k.x * cos(a) - k.y * sin(a), k.x * sin(a) + k.y * cos(a));
  float lon = q.x * 0.27 - 0.12;
  float s = q.y * 0.13 + 0.33;
  float c = sqrt(max(0.0, 1.0 - s * s));
  vec3 p = vec3(c * sin(lon), s, c * cos(lon));
  float w1 = fbm(p * vec3(3.0, 9.0, 3.0) + 30.0);
  float w2 = fbm(p * vec3(6.0, 26.0, 6.0) + vec3(w1 * 3.0, 50.0, w1 * 4.0));
  float l = s + (w1 - 0.5) * 0.10 + (w2 - 0.5) * 0.07;
  float broad = noise(vec3(l * 7.0 + 20.0, 3.5, 1.5));
  float thin = noise(vec3(l * 25.0 + 60.0, 8.5, 1.5));
  float streak = fbm(vec3(p.x * 5.0 + w2 * 3.0, l * 70.0 + 100.0, p.z * 5.0 + 40.0));
  vec3 col = mix(vec3(0.33, 0.30, 0.52), vec3(0.95, 0.80, 0.68), smoothstep(0.22, 0.74, broad));
  col = mix(col, vec3(0.72, 0.38, 0.38), smoothstep(0.55, 0.9, thin) * 0.75);
  col = mix(col, vec3(0.40, 0.58, 0.74), smoothstep(0.6, 0.95, 1.0 - thin) * 0.6);
  col = col * (0.70 + 0.62 * streak);
  col = mix(col, vec3(0.36, 0.40, 0.62) * (0.7 + 0.6 * w2), smoothstep(0.66, 0.97, abs(s0)));
  float spiral = 0.5 + 0.5 * sin(d * 9.0 + atan(k.y, k.x) * 2.0 + w2 * 5.0);
  vec3 storm = mix(vec3(0.80, 0.33, 0.20), vec3(1.0, 0.78, 0.56), spiral * 0.75);
  col = mix(col, storm, 0.9 * (1.0 - smoothstep(0.62, 1.0, d)));
  col = mix(col, vec3(1.0, 0.90, 0.78), 0.55 * exp(-(d - 1.08) * (d - 1.08) * 60.0));
  col = mix(col, vec3(0.32, 0.10, 0.10), 0.85 * (1.0 - smoothstep(0.06, 0.2, d)));
  gl_FragColor = vec4(col, 1.0);
}`;

/**
 * Real light paths around a non-spinning black hole (lengths in Schwarzschild radii). For every pixel we follow the photon backwards,
 * acceleration = -1.5 h^2 x / r^5, and store where it first and second meets the disc plane. Two half-float pairs: hit 1 in xy, hit 2 in zw.
 */
export const BAKE_LENS = /* glsl */ `
varying vec2 vUv;
uniform vec2 size;
uniform vec2 tilt;
void main() {
  vec3 n = vec3(0.0, tilt.x, tilt.y);
  vec3 e2 = vec3(0.0, -tilt.y, tilt.x);
  vec3 p = vec3((vUv * 2.0 - 1.0) * size, 60.0);
  vec3 v = vec3(0.0, 0.0, -1.0);
  vec3 h = cross(p, v);
  float h2 = dot(h, h);
  vec2 hit1 = vec2(0.0);
  vec2 hit2 = vec2(0.0);
  float count = 0.0;
  for (int i = 0; i < 220; i++) {
    float r = length(p);
    float live = step(1.02, r) * step(r, 90.0);
    float dt = live * max(0.03, 0.075 * (r - 0.6));
    vec3 m = p + v * dt * 0.5;
    float rm = max(length(m), 0.8);
    v = v - m * (1.5 * h2 * dt / (rm * rm * rm * rm * rm));
    vec3 q = m + v * dt * 0.5;
    float s0 = dot(p, n);
    float s1 = dot(q, n);
    float crossed = live * step(s0 * s1, 0.0) * step(0.000001, abs(s0 - s1));
    vec3 x = mix(p, q, clamp(s0 / (s0 - s1 + step(abs(s0 - s1), 0.000001)), 0.0, 1.0));
    vec2 disc = vec2(x.x, dot(x, e2));
    hit1 = mix(hit1, disc, crossed * step(count, 0.5));
    hit2 = mix(hit2, disc, crossed * step(0.5, count) * step(count, 1.5));
    count = count + crossed;
    p = q;
  }
  vec2 end = vec2(p.x, dot(p, e2)) * step(1.6, length(p));
  hit1 = mix(hit1, end, step(count, 0.5));
  // Keep the underside image only; stray far crossings would smear across the disc when the texture is filtered.
  float keep = step(1.5, count) * step(hit2.y, 0.5) * step(length(hit2), 14.0);
  hit2 = mix(vec2(0.0, -40.0), hit2, keep);
  gl_FragColor = vec4(hit1, hit2);
}`;

export const DOME = /* glsl */ `
varying vec2 vUv;
varying vec3 vD;
uniform sampler2D map;
uniform vec3 sun;
uniform vec3 horizon;
uniform sampler2D stars;
uniform mat3 turn;
uniform float sky;
void main() {
  vec3 d = normalize(vD);
  float y = max(d.y, 0.0);
  float up = smoothstep(0.02, 0.42, y);
  vec3 e = turn * d;
  vec3 real = texture2D(stars, vec2(atan(-e.x, e.z) * 0.15915494 + 0.5, asin(clamp(e.y, -1.0, 1.0)) * 0.31830989 + 0.5)).rgb;
  vec3 col = mix(horizon, vec3(0.115, 0.085, 0.235), smoothstep(0.0, 0.26, y));
  col = mix(col, vec3(0.018, 0.022, 0.070), smoothstep(0.12, 0.75, y));
  float s = max(dot(d, sun), 0.0);
  float s4 = s * s * s * s;
  float low = exp(-y * 5.0) * smoothstep(-0.03, 0.03, d.y);
  col = col + vec3(0.62, 0.24, 0.08) * s4 * low + vec3(0.75, 0.42, 0.20) * pow(s, 60.0) * 0.8 * smoothstep(-0.03, 0.03, d.y);
  col = mix(col, vec3(1.0, 0.90, 0.74), smoothstep(0.99930, 0.99955, s));
  col = col + texture2D(map, vec2(vUv.x, vUv.y * 2.0 - 1.0)).rgb * up * mix(0.74, 0.34, sky);
  col = col + real * real * vec3(1.55, 1.42, 1.65) * up * sky + real * up * sky * 0.45;
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  gl_FragColor = vec4(col + grain / 170.0, 1.0);
}`;

export const STAR_VERT = /* glsl */ `
attribute vec3 tint;
attribute vec3 star;
uniform float time;
uniform float dpr;
varying vec3 vC;
varying float vBig;
void main() {
  float y = normalize(position).y;
  float tw = 1.0 - (0.18 + 0.4 * (1.0 - smoothstep(0.05, 0.6, y))) * (0.5 + 0.5 * sin(time * star.z + star.y));
  vC = tint * tw * smoothstep(0.03, 0.34, y);
  vBig = smoothstep(4.0, 7.0, star.x);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
  gl_Position.z = gl_Position.w * 0.99999;
  gl_PointSize = star.x * max(dpr, 0.85);
}`;
export const STAR = /* glsl */ `
varying vec3 vC;
varying float vBig;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  float edge = max(0.0, 1.0 - r2);
  float spike = max(0.0, 1.0 - abs(p.x * p.y) * 40.0) * edge * edge * 0.55;
  float soft = mix(edge, exp(-r2 * 16.0) * 1.3 + spike, vBig);
  gl_FragColor = vec4(vC * soft, 0.0);
}`;

export const GIANT = /* glsl */ `
varying vec2 vUv;
varying vec3 vD;
uniform sampler2D map;
uniform sampler2D ring;
uniform vec3 sun;
uniform vec2 size;
uniform vec2 tilt;
uniform float time;
uniform float real;
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * size;
  vec3 n = vec3(0.0, tilt.x, tilt.y);
  float r = length(p);
  float disc = 1.0 - smoothstep(0.991, 1.0, r);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 N = vec3(p, z);
  float s = dot(N, n);
  float lon = atan(N.x, N.z * tilt.x - N.y * tilt.y + 0.00001);
  float u = lon * 0.15915494 + 0.5 - time * 0.00022 - real * 0.09;
  float v = mix(s * 0.5 + 0.5, asin(clamp(s, -1.0, 1.0)) * 0.31830989 + 0.5, real);
  float jet = sin(s * 24.0) * mix(0.022, 0.006, real) * smoothstep(0.12, 0.3, abs(s - 0.33));
  float ph = fract(time * 0.018);
  float ph2 = fract(ph + 0.5);
  vec3 cloud = mix(texture2D(map, vec2(u + jet * ph, v)).rgb, texture2D(map, vec2(u + jet * ph2, v)).rgb, abs(ph * 2.0 - 1.0));
  float mu = dot(N, sun);
  float day = smoothstep(-0.16, 0.62, mu);
  vec3 body = cloud * mix(vec3(1.0, 0.42, 0.26), vec3(1.0), smoothstep(0.0, 0.5, mu)) * day * (0.45 + 0.62 * sqrt(z));
  float t = -s / dot(n, sun);
  float shade = texture2D(ring, vec2((length(N + sun * t) - 1.2) / 1.1, 0.5)).a * step(0.0, t);
  body = body * (1.0 - 0.8 * shade);
  float rim = 1.0 - z;
  body = body + vec3(0.42, 0.55, 0.95) * rim * rim * rim * day * 0.55 + vec3(0.046, 0.038, 0.100) + vec3(0.05, 0.05, 0.13) * rim * rim;
  vec2 o = p / max(r, 0.001);
  vec3 air = vec3(0.40, 0.48, 0.90) * exp(-max(r - 1.0, 0.0) * 26.0) * smoothstep(-0.25, 0.7, dot(o, sun.xy)) * 0.42 * (1.0 - disc);
  float zr = -p.y * tilt.x / tilt.y;
  vec3 P = vec3(p, zr);
  vec4 ice = texture2D(ring, vec2((length(P) - 1.2) / 1.1, 0.5));
  float b = dot(P, sun);
  float dark = (1.0 - smoothstep(0.95, 1.05, length(P - sun * b))) * step(b, 0.0);
  float ra = ice.a * mix(1.0, step(z, zr), disc);
  vec3 rc = ice.rgb * (1.0 - 0.94 * dark);
  float haze = mix(0.12, 1.0, smoothstep(0.02, 0.24, normalize(vD).y));
  vec3 col = (body * disc + air) * (1.0 - ra) + rc * ra;
  gl_FragColor = vec4(col, 1.0 - (1.0 - disc) * (1.0 - ra)) * haze;
}`;

export const HOLE = /* glsl */ `
varying vec2 vUv;
uniform sampler2D lens;
uniform sampler2D grain;
uniform vec2 size;
uniform float time;
// Redshift of gas on a circular orbit: sqrt(1 - 1.5 / r) / (1 + orbital rate * the ray's angular momentum), exact for this metric.
vec3 glowAt(vec2 q, float x, float swirl) {
  float r = max(length(q), 1.2);
  float body = smoothstep(2.85, 3.35, r) * (1.0 - smoothstep(4.6, 8.4, r));
  float g = sqrt(max(0.0, 1.0 - 1.5 / r)) / max(0.2, 1.0 + sqrt(0.5 / (r * r * r)) * x * 0.988);
  float heat = g * sqrt(3.0 / r);
  float power = body * g * g * g * (3.0 / r) * (3.0 / r) * swirl * 5.2;
  return mix(vec3(1.0, 0.26, 0.05), vec3(0.80, 0.86, 1.0), smoothstep(0.35, 1.25, heat)) * power;
}
void main() {
  vec2 p = (vUv * 2.0 - 1.0) * size;
  vec4 hit = texture2D(lens, vUv);
  float r = max(length(hit.xy), 1.2);
  float an = atan(hit.y, hit.x) * 0.15915494;
  float om = 0.9 / (r * sqrt(r));
  float ph = fract(time * 0.04);
  float ph2 = fract(ph + 0.5);
  float n1 = texture2D(grain, vec2(an * 2.0 + om * ph * 7.0, r * 0.34)).r;
  float n2 = texture2D(grain, vec2(an * 2.0 + om * ph2 * 7.0 + 0.37, r * 0.34)).r;
  float n = mix(n1, n2, abs(ph * 2.0 - 1.0));
  float b = length(p);
  vec3 front = glowAt(hit.xy, p.x, 0.25 + 2.3 * n * n);
  vec3 back = glowAt(hit.zw, p.x, 0.36);
  float side = 1.0 - 0.55 * p.x / max(b, 0.5);
  float ringD = (b - 2.64) * 11.0;
  vec3 photon = vec3(1.0, 0.72, 0.46) * exp(-ringD * ringD) * 0.75 * side;
  float fade = max(0.0, 1.0 - dot(p / size, p / size));
  vec3 halo = vec3(0.50, 0.20, 0.10) * exp(-abs(b - 2.6) * 0.55) * 0.34 * side * smoothstep(2.5, 3.0, b);
  vec3 lit = 1.0 - exp(-(front + back + photon + halo) * 1.15);
  float shadow = 1.0 - smoothstep(2.48, 2.64, b);
  float a = max(shadow, min(1.0, dot(front, vec3(0.4))));
  float edge = smoothstep(0.0, 0.3, fade);
  gl_FragColor = vec4(lit * edge, a * edge);
}`;

export const MOON = /* glsl */ `
varying vec2 vUv;
uniform sampler2D grain;
uniform vec3 sun;
uniform vec3 tint;
uniform float seed;
void main() {
  vec2 p = vUv * 2.08 - 1.04;
  float r = length(p);
  float disc = 1.0 - smoothstep(0.965, 1.0, r);
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec2 q = p * (0.55 - 0.18 * z) + seed;
  float h = texture2D(grain, q).g;
  float h2 = texture2D(grain, q + sun.xy * 0.012).g;
  float mu = dot(vec3(p, z), sun) + (h - h2) * 1.6;
  vec3 col = tint * (0.55 + 0.75 * h) * smoothstep(-0.04, 0.5, mu) + vec3(0.060, 0.055, 0.125) * (0.6 + 0.5 * h);
  gl_FragColor = vec4(col, 1.0) * disc;
}`;

export const AURORA = /* glsl */ `
varying vec2 vUv;
uniform sampler2D grain;
uniform float time;
void main() {
  float fold = texture2D(grain, vec2(vUv.x * 1.3 + time * 0.0016, time * 0.0011)).r;
  float rays = texture2D(grain, vec2(vUv.x * 5.0 + fold * 0.9 - time * 0.0030, 0.3 + time * 0.0024)).r;
  float foot = 0.04 + fold * 0.42;
  float h = vUv.y - foot;
  float veil = smoothstep(0.0, 0.07, h) * exp(-max(h, 0.0) * 5.5) * (1.0 - smoothstep(0.7, 1.0, vUv.y));
  float side = vUv.x * (1.0 - vUv.x) * 4.0;
  vec3 col = mix(vec3(0.16, 0.95, 0.62), vec3(0.50, 0.26, 0.95), smoothstep(0.03, 0.34, h));
  gl_FragColor = vec4(col * veil * side * (0.30 + 0.70 * smoothstep(0.2, 0.85, rays)) * 0.36, 0.0);
}`;

export const METEOR = /* glsl */ `
varying vec2 vUv;
uniform float power;
void main() {
  float y = abs(vUv.y * 2.0 - 1.0);
  float x = vUv.x;
  float line = max(0.0, 1.0 - y / (0.12 + 0.88 * x * x)) * x * x * (1.0 - smoothstep(0.96, 1.0, x));
  gl_FragColor = vec4(mix(vec3(0.35, 0.75, 1.0), vec3(1.0, 0.95, 0.85), x * x) * line * power, 0.0);
}`;
