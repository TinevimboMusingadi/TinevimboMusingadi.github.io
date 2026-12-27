// Download the real NASA / Poly Haven assets for the space world and optimise them into public/space/real.
// Run: node scripts/space-assets.mjs [map|sky|ground|model|photo ...]   (outputs are committed; needs internet, about 80 MB)
// Sources stay in SPACE_ASSET_SRC (default: a temp folder) so a second run skips what is already there.
// The glTF tools are installed there too, never in this repo. Credits and licences live in content/space-assets.ts.
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';
import sharp from 'sharp';

const SRC = path.resolve(process.env.SPACE_ASSET_SRC || path.join(os.tmpdir(), 'space-assets-src'));
const OUT = path.resolve('public/space/real');
const MAX_FILE = 80e6, UA = 'Mozilla/5.0 (compatible; asset-fetch/1.0)';
const want = process.argv.slice(2), on = (k) => !want.length || want.includes(k);
const SCI = 'https://assets.science.nasa.gov/content/dam/science/';
const N3D = 'https://raw.githubusercontent.com/nasa/NASA-3D-Resources/master/3D%20Models/';
const PH = 'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/red_mud_stones/red_mud_stones_';
const img = (id) => `https://images-assets.nasa.gov/image/${id}/${id}~orig.jpg`;
fs.mkdirSync(SRC, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

// Resumes a partial file after a dropped connection.
async function get(url, name) {
  const file = path.join(SRC, name), part = file + '.part';
  if (fs.existsSync(file)) return file;
  for (let i = 1; ; i++) {
    try {
      let have = fs.existsSync(part) ? fs.statSync(part).size : 0;
      const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'identity', ...(have ? { Range: `bytes=${have}-` } : {}) }, signal: AbortSignal.timeout(300000) });
      if (r.status === 416) { fs.rmSync(part); throw new Error('stale partial file'); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      if (have && r.status !== 206) { fs.rmSync(part); have = 0; }
      const total = have + Number(r.headers.get('content-length') || 0);
      if (total > MAX_FILE) throw new Error('file is over the size limit');
      for await (const chunk of r.body) { have += chunk.length; if (have > MAX_FILE) throw new Error('file is over the size limit'); fs.appendFileSync(part, chunk); }
      if (r.headers.get('content-length') && have !== total) throw new Error('short read');
      fs.renameSync(part, file); return file;
    } catch (e) {
      if (i === 8) throw new Error(`${url}: ${e.message}`);
      console.log(`  retry ${i} ${name}: ${e.message}`); await new Promise((ok) => setTimeout(ok, 1500 * i));
    }
  }
}
// Steps the quality down until the file fits.
async function webp(pipe, name, maxKB, q = 86) {
  let b; do { b = await pipe.clone().webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer(); q -= 4; } while (b.length > maxKB * 1000 && q > 20);
  fs.writeFileSync(path.join(OUT, name), b); console.log(name, Math.round(b.length / 1000) + ' KB', 'q' + (q + 4));
}

if (on('map')) {
  // The source repeats longitude 0 in its last column and the pole in its last row: drop both so the seam closes.
  const f = await get(SCI + 'psd/photojournal/pia/pia07/pia07782/PIA07782.tif', 'PIA07782.tif');
  await webp(sharp(f).extract({ left: 0, top: 0, width: 3600, height: 1800 }).resize(2048, 1024, { fit: 'fill' }), 'jupiter.webp', 320, 90);
}
if (on('sky')) {
  const { EXRLoader } = await import('three/examples/jsm/loaders/EXRLoader.js'), { FloatType } = await import('three');
  const b = fs.readFileSync(await get(SCI + 'cds/svs/a000000/a004800/a004851/starmap_2020_4k.exr', 'starmap_2020_4k.exr'));
  const { data, width: w, height: h } = new EXRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const ch = data.length / (w * h), px = Buffer.alloc(w * h * 3);
  // Linear light to sRGB, with a small toe cut so empty sky stays black. EXRLoader hands rows back bottom first.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
    const v = Math.max(0, data[((h - 1 - y) * w + x) * ch + (ch > 2 ? c : 0)] * 1.0 - 0.0008);
    px[(y * w + x) * 3 + c] = 255 * Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  }
  await webp(sharp(px, { raw: { width: w, height: h, channels: 3 } }), 'starmap.webp', 690, 82);
}
if (on('ground')) {
  await webp(sharp(await get(PH + 'diff_1k.jpg', 'red_mud_stones_diff_1k.jpg')), 'ground-color.webp', 190, 80);
  // A light blur drops the grain finer than the game camera can see, which is most of the file size.
  await webp(sharp(await get(PH + 'nor_gl_1k.jpg', 'red_mud_stones_nor_gl_1k.jpg')).blur(0.8), 'ground-normal.webp', 170, 76);
}
if (on('photo')) {
  const p = async (url, src, out, size = 1200) => webp(sharp(await get(url, src)).resize({ width: size, withoutEnlargement: true }), out, 148);
  await p(SCI + 'cds/svs/a010000/a013300/a013326/Black_Hole_Accretion_Disk_Sim_4k_ProRes-00386_print.jpg', 'bh386.jpg', 'black-hole.webp');
  await p(img('PIA15817'), 'PIA15817.jpg', 'helix-nebula.webp');
  await p(img('as11-40-5877'), 'as11-40-5877.jpg', 'moon-bootprint.webp');
}

if (on('model')) {
  const bin = path.join(SRC, 'gltf-tool');
  if (!fs.existsSync(path.join(bin, 'node_modules/@gltf-transform/cli'))) {
    fs.mkdirSync(bin, { recursive: true }); fs.writeFileSync(path.join(bin, 'package.json'), '{"private":true}');
    execFileSync('npm', ['i', '@gltf-transform/cli@4.5.1', '--ignore-scripts', '--no-audit', '--no-fund', '--fetch-retries=8'], { cwd: bin, stdio: 'inherit', shell: process.platform === 'win32' });
  }
  const req = createRequire(path.join(bin, 'package.json'));
  const load = (n) => { const d = path.join(bin, 'node_modules', n), p = JSON.parse(fs.readFileSync(path.join(d, 'package.json'), 'utf8')); const e = p.exports?.['.'] ?? p.exports; return import(pathToFileURL(path.join(d, e?.import?.default ?? e?.import ?? e?.default?.default ?? e?.default ?? p.module ?? p.main))); };
  const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions'), fn = await load('@gltf-transform/functions'), { MeshoptSimplifier } = await load('meshoptimizer');
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await req('draco3dgltf').createDecoderModule() });
  await MeshoptSimplifier.ready;

  const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  // Freezes a skinned mesh in its rest pose, so it needs no skeleton at run time.
  function bake(doc) {
    for (const node of doc.getRoot().listNodes()) {
      const skin = node.getSkin(), mesh = node.getMesh(); if (!skin || !mesh) continue;
      const ibm = skin.getInverseBindMatrices(), mats = skin.listJoints().map((j, i) => mul(j.getWorldMatrix(), ibm.getElement(i, [])));
      const own = mesh.clone(); for (const p of own.listPrimitives()) own.removePrimitive(p);
      for (const p0 of mesh.listPrimitives()) {
        const p = p0.clone(), J = p.getAttribute('JOINTS_0'), W = p.getAttribute('WEIGHTS_0');
        for (const [sem, one] of [['POSITION', 1], ['NORMAL', 0]]) {
          const src = p.getAttribute(sem); if (!src) continue; const a = src.clone().setNormalized(false).setArray(new Float32Array(src.getCount() * 3)), v = [], j = [], w = [];
          for (let i = 0; i < src.getCount(); i++) {
            src.getElement(i, v); J.getElement(i, j); W.getElement(i, w); const o = [0, 0, 0]; let s = 0;
            for (let k = 0; k < 4; k++) { if (!w[k]) continue; const m = mats[j[k]]; s += w[k]; for (let r = 0; r < 3; r++) o[r] += w[k] * (m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * one); }
            const l = one ? s || 1 : Math.hypot(...o) || 1; a.setElement(i, o.map((x) => x / l));
          }
          p.setAttribute(sem, a);
        }
        p.setAttribute('JOINTS_0', null).setAttribute('WEIGHTS_0', null); own.addPrimitive(p);
      }
      node.setSkin(null).setMesh(null); doc.getRoot().listScenes()[0].addChild(doc.createNode(node.getName()).setMesh(own));
    }
    for (const s of doc.getRoot().listSkins()) s.dispose();
  }
  // size: [axis, metres] the finished model should measure along that axis. turn: yaw in degrees so the front faces +Z.
  async function model(url, src, out, { size, turn = 0, tex = 512, error = 0, flat = false, pose = -1 }) {
    const doc = await io.read(await get(N3D + url, src)), root = doc.getRoot();
    // Freeze the clips at one moment (pose, in seconds) using the last keyframe before it, then drop them.
    for (const a of root.listAnimations()) {
      for (const c of a.listChannels()) {
        const out = c.getSampler().getOutput(), t = c.getTargetNode(), times = c.getSampler().getInput().getArray();
        const v = out.getElement(Math.max(0, times.findLastIndex((x) => x <= pose)), []);
        if (pose >= 0 && t && c.getSampler().getInterpolation() !== 'CUBICSPLINE') ({ translation: () => t.setTranslation(v), rotation: () => t.setRotation(v), scale: () => t.setScale(v) })[c.getTargetPath()]?.();
        c.dispose();
      }
      a.dispose();
    }
    bake(doc);
    for (const e of root.listExtensionsUsed()) if (/^KHR_materials_|draco/.test(e.extensionName)) e.dispose();
    for (const m of root.listMaterials()) if (flat) {
      // Fewer distinct materials means fewer draw calls: textured parts share one finish per texture.
      m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setEmissiveTexture(null).setEmissiveFactor([0, 0, 0]).setAlphaMode('OPAQUE').setDoubleSided(true).setName('');
      if (m.getBaseColorTexture()) m.setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.55).setMetallicFactor(0);
    }
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) if (/^(COLOR_|TANGENT|TEXCOORD_[1-9])/.test(s)) p.setAttribute(s, null);
    // One number format everywhere, otherwise parts that share a material still cannot be joined.
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const s of p.listSemantics()) {
      const a = p.getAttribute(s); if (a.getArray() instanceof Float32Array) continue;
      const v = [], f = a.clone().setArray(new Float32Array(a.getCount() * a.getElementSize())).setNormalized(false);
      for (let i = 0; i < a.getCount(); i++) f.setElement(i, a.getElement(i, v)); p.setAttribute(s, f);
    }
    if (flat) for (const m of root.listMeshes()) for (const p of m.listPrimitives()) if (!p.getAttribute('TEXCOORD_0')) p.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(p.getAttribute('POSITION').getCount() * 2)).setBuffer(root.listBuffers()[0]));
    // Give every part its own mesh at the scene root, so the join below can merge parts that repeat (wheels, struts).
    for (const n of root.listNodes()) if (n.getMesh()) {
      fn.clearNodeParent(n); const m = n.getMesh().clone(); for (const p of m.listPrimitives()) { m.removePrimitive(p); const q = p.clone(); for (const s of p.listSemantics()) q.setAttribute(s, p.getAttribute(s).clone()); if (p.getIndices()) q.setIndices(p.getIndices().clone()); m.addPrimitive(q); }
      n.setMesh(m);
    }
    const steps = [fn.dedup(), fn.flatten(), fn.prune(), fn.palette({ min: 3 }), fn.join({ keepNamed: false }), fn.weld()];
    if (error) steps.push(fn.simplify({ simplifier: MeshoptSimplifier, ratio: 0, error }));
    await doc.transform(...steps);
    const scene = root.listScenes()[0], top = doc.createNode(out), a = turn * Math.PI / 360; top.setRotation([0, Math.sin(a), 0, Math.cos(a)]);
    for (const c of scene.listChildren()) top.addChild(c); scene.addChild(top);
    let b = fn.getBounds(scene); const k = size[1] / (b.max[size[0]] - b.min[size[0]]);
    top.setScale([k, k, k]); b = fn.getBounds(scene); top.setTranslation([-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2]);
    // Quantised attributes are plain integers: three.js reads them without any decoder.
    await doc.transform(fn.flatten(), fn.join({ keepNamed: false }), fn.quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 }), fn.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82 }), fn.prune());
    const bytes = await io.writeBinary(doc); fs.writeFileSync(path.join(OUT, out + '.glb'), bytes);
    let tris = 0, prims = 0; for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { prims++; tris += (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3; }
    b = fn.getBounds(scene);
    console.log(out + '.glb', Math.round(bytes.length / 1000) + ' KB', tris + ' triangles', prims + ' draw calls', 'was', (1 / k).toFixed(3), 'units/m, metres', b.min.map((v) => v.toFixed(2)).join(' '), 'to', b.max.map((v) => v.toFixed(2)).join(' '));
  }
  await model('Astronaut/Astronaut.glb', 'astronaut.glb', 'astronaut', { size: [1, 2] });
  // At 3 seconds the camera mast is up and the arm is still folded.
  await model('Mars%202020%20Perseverance%20Rover/Mars%202020%20Perseverance%20Rover.glb', 'perseverance.glb', 'rover', { size: [0, 2.7], error: 0.002, flat: true, pose: 3 });
  await model('Deep%20Space%20Network%2070-meter/Deep%20Space%20Network%2070-meter.glb', 'dsn70.glb', 'dish', { size: [0, 70] });
  await model('Hubble%20Space%20Telescope%20(A)/Hubble%20Space%20Telescope%20(A).glb', 'hubble.glb', 'telescope', { size: [1, 13.2] });
}
