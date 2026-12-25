'use client';
// Shared cached materials. Never create a material inside a render or a frame.
import * as THREE from 'three';
const cache = new Map<string, THREE.Material>();
export function once<T extends THREE.Material>(k: string, make: () => T): T { if (!cache.has(k)) cache.set(k, make()); return cache.get(k) as T; }
export const C = { void: '#05060f', hull: '#c9ced8', hullDark: '#4a5162', ember: '#ff7a3c', plasma: '#58e1ff', violet: '#b98cff', lichen: '#7dffb0', gold: '#ffd76a', dust: '#a85f45', rock: '#5b3d44' } as const;
/** Painted metal panels with seams, rivets and scorch. One tile covers about 4 x 4 m. */
export const hull = (tint: string = C.hull, rx = 1, ry = 1) => once(`hull${tint}${rx},${ry}`, () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d')!; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26; i++) { const x = Math.floor(r() * 8) * 64, y = Math.floor(r() * 8) * 64, w = 64 * (1 + Math.floor(r() * 3)), h = 64 * (1 + Math.floor(r() * 2)); c.fillStyle = `rgba(20,26,44,${r() * 0.17})`; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(10,14,28,.5)'; c.lineWidth = 2; c.strokeRect(x, y, w, h); }
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(40,22,14,${r() * 0.12})`; c.beginPath(); c.ellipse(r() * 512, r() * 512, 6 + r() * 50, 2 + r() * 8, 0, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ color: tint, map: t, roughness: 0.55, metalness: 0.35 });
});
export const flat = (color: string, roughness = 0.85, metalness = 0) => once(`f${color}${roughness}${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
/** Low-poly rock and crystal look. */
export const facet = (color: string, roughness = 0.9) => once(`fc${color}${roughness}`, () => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true }));
export const glow = (color: string, intensity = 1.6) => once(`g${color}${intensity}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity }));
/** Hologram light: additive, never writes depth, ignores fog. */
export const holo = (color: string, opacity = 0.35) => once(`h${color}${opacity}`, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
export const glass = (color = '#9fdcff', opacity = 0.22) => once(`gl${color}${opacity}`, () => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0.2, depthWrite: false }));
