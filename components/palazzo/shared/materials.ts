'use client';
// Shared, cached materials with small procedural textures. Reuse these everywhere: never create a material inside a render.
import * as THREE from 'three';
const cache = new Map<string, THREE.Material>();
function once<T extends THREE.Material>(k: string, make: () => T): T { if (!cache.has(k)) cache.set(k, make()); return cache.get(k) as T; }

function canvasTex(size: number, draw: (c: CanvasRenderingContext2D, rnd: () => number) => void, rx = 1, ry = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  draw(cv.getContext('2d')!, rnd);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function stone(base: string, pit: string, blocks: boolean) {
  return (c: CanvasRenderingContext2D, rnd: () => number) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    if (blocks) for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
      c.fillStyle = `rgba(${rnd() > 0.5 ? '255,244,214' : '110,80,46'},${0.04 + rnd() * 0.09})`;
      c.fillRect(((x + (y % 2) * 0.5) % 3) * 171, y * 128, 171, 128);
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = pit; c.globalAlpha = 0.04 + rnd() * 0.16; c.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 20, 1 + rnd() * 2.5); }
    c.globalAlpha = 1;
    if (blocks) { c.strokeStyle = 'rgba(70,48,26,.38)'; c.lineWidth = 2.5; for (let y = 0; y < 4; y++) { c.beginPath(); c.moveTo(0, y * 128); c.lineTo(512, y * 128); c.stroke(); for (let x = 0; x < 3; x++) { const px = ((x + (y % 2) * 0.5) * 171) % 512; c.beginPath(); c.moveTo(px, y * 128); c.lineTo(px, y * 128 + 128); c.stroke(); } } }
  };
}
/** Warm travertine blocks. One texture tile is meant to cover about 4 x 4 m: set rx, ry to surface size / 4. */
export const travertine = (rx = 1, ry = 1) => once(`trav${rx},${ry}`, () => new THREE.MeshStandardMaterial({ map: canvasTex(512, stone('#d9c39a', '#5a3d22', true), rx, ry), roughness: 0.92 }));
export const travertinePlain = () => once('travp', () => new THREE.MeshStandardMaterial({ map: canvasTex(512, stone('#e0cda6', '#6b4a2a', false)), roughness: 0.9 }));
export const marble = (tint = '#efe6d6') => once(`marb${tint}`, () => new THREE.MeshStandardMaterial({
  map: canvasTex(512, (c, rnd) => { c.fillStyle = tint; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { c.strokeStyle = `rgba(120,96,72,${0.05 + rnd() * 0.16})`; c.lineWidth = 0.6 + rnd() * 2; let x = rnd() * 512, y = rnd() * 512; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (rnd() - 0.35) * 80; y += (rnd() - 0.45) * 80; c.lineTo(x, y); } c.stroke(); } }), roughness: 0.38 }));
export const wood = () => once('wood', () => new THREE.MeshStandardMaterial({ map: canvasTex(512, (c, rnd) => { c.fillStyle = '#5a3820'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { c.fillStyle = rnd() > 0.5 ? '#3a2212' : '#7a5030'; c.globalAlpha = 0.1 + rnd() * 0.25; c.fillRect(rnd() * 512, 0, 1 + rnd() * 3, 512); } c.globalAlpha = 1; }), roughness: 0.6 }));
/** Black-and-white-ish chequered marble floor; one tile covers 2 x 2 m. */
export const chequer = (rx = 1, ry = 1, a = '#e8dcc2', b = '#7a4a34') => once(`chq${rx},${ry}${a}${b}`, () => new THREE.MeshStandardMaterial({ map: canvasTex(256, (c) => { c.fillStyle = a; c.fillRect(0, 0, 256, 256); c.fillStyle = b; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128); c.strokeStyle = 'rgba(40,24,12,.35)'; c.strokeRect(0, 0, 128, 128); c.strokeRect(128, 128, 128, 128); }, rx, ry), roughness: 0.45 }));
export const gold = () => once('gold', () => new THREE.MeshStandardMaterial({ color: '#c9993f', emissive: '#5a3a08', emissiveIntensity: 0.35, metalness: 0.55, roughness: 0.34 }));
export const bronze = () => once('bronze', () => new THREE.MeshStandardMaterial({ color: '#7a5a34', emissive: '#2a1a08', emissiveIntensity: 0.4, metalness: 0.5, roughness: 0.45 }));
export const flat = (color: string, roughness = 0.9) => once(`flat${color}${roughness}`, () => new THREE.MeshStandardMaterial({ color, roughness }));
export const glow = (color: string, intensity = 1.4) => once(`glow${color}${intensity}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity }));
export const glass = (color = '#9fc4d0', opacity = 0.28) => once(`glass${color}${opacity}`, () => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.1, depthWrite: false }));
export const seats = () => once('seats', () => new THREE.MeshStandardMaterial({ color: '#d2b98c', roughness: 0.95, side: THREE.DoubleSide }));
