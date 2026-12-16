// Resize curated photos from the local Pictures folder into public/photos as WebP.
// Run: npm run photos   (source folder only exists on Tinevimbo's machine; outputs are committed)
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const SRC = process.env.PHOTO_SRC || 'C:/Users/Tinevimbo/Pictures/kingtine/attachments';
const OUT = path.resolve('public/photos');
const P = '7d9453c0-d738-4079-ad73-08cec0cd7fc4-1_all_';
const pick = {
  'econet-prize': '425372.jpg',
  'econet-panel': '430043.jpg',
  'econet-portrait': '421917.jpg',
  'isef-poster': '76646.jpg',
  'isef-booth': '76644.jpg',
  'isef-flag': P + '2425.jpg',
  'isef-friends': P + '2391.jpg',
  'ai4i-trophy': P + '8371.jpg',
  'ai4i-stage': '163441.jpg',
  'indaba-sponsors': P + '9335.jpg',
  'cassava-prize': P + '9468.jpg',
  'tpu-sprint-badge': P + '9100.jpg',
  'indaba-friends': '333041.jpg',
  'indaba-selfie': '333042.jpg',
  'indaba-crew': '320809.jpg',
  'indaba-trio': '341734.jpg',
  'buskers-2022': '48053.jpg',
  'talk-laptop': '100626.jpg',
  'talk-cloud-symposium': '189985.jpg',
  'talk-night': '189988.jpg',
  'talk-ai-week': '76641.jpg',
  'teaching': '317862.jpg',
  'skills-week': '292187.jpg',
  'hackathon-room': '119534.jpg',
  'poster-session': P + '2493.jpg',
  'poster-screen': P + '2548.jpg',
  'braai': '117741.jpg',
  'mt-ziwa': '118976.jpg',
  'sky-selfie': '163437.jpg',
  'nyanga': '117687.jpg',
};

fs.mkdirSync(OUT, { recursive: true });
const meta = {};
for (const [name, file] of Object.entries(pick)) {
  const src = path.join(SRC, file);
  if (!fs.existsSync(src)) { console.warn('missing', src); continue; }
  const img = sharp(src).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true });
  const info = await img.webp({ quality: 78 }).toFile(path.join(OUT, name + '.webp'));
  meta[name] = { w: info.width, h: info.height };
  console.log(name, info.width + 'x' + info.height, Math.round(info.size / 1024) + 'KB');
}
fs.writeFileSync('content/photo-sizes.json', JSON.stringify(meta, null, 2));
