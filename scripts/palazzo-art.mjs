// Download the palazzo's public-domain artworks, resize them to public/palazzo/art/*.webp and write content/palazzo-art.ts.
// Run: node scripts/palazzo-art.mjs   (originals are cached in ART_SRC, a temp folder by default; outputs are committed)
// Titles, artists, dates and licences come from the museums' open-access APIs. Only `hall` and `note` are written here.
import sharp from 'sharp';
import fs from 'fs';
import os from 'os';
import path from 'path';

const SRC = process.env.ART_SRC || path.join(os.tmpdir(), 'palazzo-art-src');
const OUT = path.resolve('public/palazzo/art');
const DATA = path.resolve('content/palazzo-art.ts');
const MAX_BYTES = 15e6, TARGET = 130e3, LONG = 900;
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; art-fetch/1.0)' };

// [file name, museum, object id, hall, note]
const picks = [
  ['leonardo-virgin', 'met', 337496, 'arena', 'A small, softly shaded study of a head by Leonardo. The whole building borrows from his notebooks, so his hand comes first.'],
  ['durer-melencolia', 'cma', 108501, 'arena', 'A winged thinker sits among her tools, stuck on a problem. Anyone who has debugged past midnight knows the look.'],
  ['el-greco-toledo', 'met', 436575, 'arena', 'A storm gathers over Toledo, with the river running below the city. It is a portrait of a place and its weather, and the arena has open sky of its own.'],
  ['benin-idia-mask', 'met', 318622, 'arena', 'An ivory portrait of Idia, queen mother of Benin, carved at the royal court in what is now Nigeria. It belongs beside the masters of Europe, as the work of their equals.'],
  ['christus-goldsmith', 'met', 459052, 'arena', 'A goldsmith weighs a ring while two customers wait. It hangs here for everyone who makes careful things with their hands.'],
  ['kalf-still-life', 'cma', 138359, 'arena', 'Glass, fruit and silver come out of the dark in this Dutch still life. A lesson in how much can be done with one good light.'],
  ['monaco-noah', 'met', 436914, 'origins', 'Noah, painted in Florence, holding his ark. His is a very old flood-warning story, hung in the room about my flood-warning gadget.'],
  ['collaert-watermill', 'met', 659729, 'origins', 'A river put to work by a mill, from a print series that celebrated new inventions. Water and engineering meet here, as they did in my first real project.'],
  ['durer-jerome', 'cma', 146883, 'research', 'Saint Jerome works at his desk in a sunlit study, with a lion dozing on the floor. This is what a good research day feels like.'],
  ['tarocchi-logic', 'cma', 106365, 'research', 'Logic, one of the liberal arts, holds a small veiled dragon and studies it. My research also tries to look under the veil, at how models reason.'],
  ['galle-clockwork', 'met', 723469, 'engines', 'A workshop full of clocks and wheels, from a print series that celebrated new inventions. It suits a room about making machines run faster.'],
  ['shona-gano', 'cma', 110842, 'engines', 'A ceremonial axe from Zimbabwe, the work of a blacksmith who was also a carver. Engineering at home began at the forge.'],
  ['durer-northern-sky', 'met', 358366, 'observatory', 'The northern sky drawn as a disc of figures, with the twelve signs of the zodiac around it. It is a map of space, which is what this room is trying to make.'],
  ['blaeu-celestial-globe', 'met', 207816, 'observatory', 'A celestial globe by the mapmaker Blaeu, with the stars laid out on a sphere you could turn by hand. It is a model of the universe that fits on a table, which is the kind I like.'],
  ['andreani-elephants', 'cma', 112115, 'victories', 'Elephants carry burning torches in the triumph of Julius Caesar, one sheet of a long printed parade. Every victory in this room deserves an entrance like that.'],
  ['benin-plaque', 'cma', 160767, 'victories', 'A cast plaque made by the royal brasscasters of Benin for the palace. It honours rank and achievement in metal that was built to last.'],
  ['bronzino-young-man', 'met', 435802, 'library', 'A young man in black keeps his place in a book with one finger. He looks slightly annoyed that you interrupted his reading.'],
  ['ethiopian-luke', 'cma', 160940, 'library', 'Saint Luke, from an Ethiopian gospel book painted in the Tigray region. Africa has been making beautiful books for a very long time.'],
  ['bruegel-harvesters', 'met', 435809, 'life', 'Harvesters stop to eat and rest together under a tree while others keep working. Take away the wheat and it is a braai day.'],
  ['leyden-musicians', 'cma', 112050, 'life', 'Two people sit close and play music together. This room is about friends, and few things make friends faster than a tune.'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  let last;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(420000) });
      if (r.ok) return r;
      last = `HTTP ${r.status}`;
    } catch (e) { last = e.message; }
    await sleep(3000 * (i + 1));
  }
  throw new Error(`${url}: ${last}`);
}
const json = async (url) => (await get(url)).json();

const museums = {
  async met(id) {
    const a = await json(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`);
    if (a.isPublicDomain !== true) throw new Error(`met ${id} is not public domain`);
    return { title: a.title, artist: a.artistDisplayName || a.culture, year: a.objectDate, museum: 'The Metropolitan Museum of Art', href: a.objectURL, licence: 'Public domain (CC0)', images: [a.primaryImage, a.primaryImageSmall], host: 'images.metmuseum.org' };
  },
  async cma(id) {
    const { data: a } = await json(`https://openaccess-api.clevelandart.org/api/artworks/${id}`);
    if (a.share_license_status !== 'CC0') throw new Error(`cma ${id} is not CC0`);
    const artist = a.creators?.[0]?.description?.replace(/ \(.*\)$/, '') || a.culture?.[0];
    return { title: a.title, artist, year: a.creation_date, museum: 'Cleveland Museum of Art', href: a.url, licence: 'CC0', images: [a.images.web?.url, a.images.print?.url], host: 'openaccess-cdn.clevelandart.org' };
  },
};

async function download(rec, file) {
  if (fs.existsSync(file)) return;
  for (const url of rec.images.filter(Boolean).flatMap((u) => [u, u, u])) { // three tries each, best size first
    if (new URL(url).host !== rec.host) throw new Error(`unexpected image host: ${url}`);
    try {
      const r = await get(url);
      if (!(r.headers.get('content-type') || '').startsWith('image/jpeg') || Number(r.headers.get('content-length')) > MAX_BYTES) { await r.body?.cancel(); continue; }
      const chunks = [];
      let n = 0;
      for await (const c of r.body) { n += c.length; if (n > MAX_BYTES) break; chunks.push(c); }
      if (n > MAX_BYTES) continue;
      fs.writeFileSync(file, Buffer.concat(chunks));
      return;
    } catch (e) { console.warn(`${url}: ${e.message}, trying again`); }
  }
  throw new Error(`no JPEG under the size limit for ${rec.href}`);
}

fs.mkdirSync(SRC, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const artworks = [], failed = [];
for (const [id, museum, objectId, hall, note] of picks) try {
  const { images, host, ...rec } = await museums[museum](objectId);
  rec.title = rec.title.replace(/\s+/g, ' ').trim();
  const file = path.join(SRC, `${id}.jpg`);
  await download({ ...rec, images, host }, file);
  if ((await sharp(file).metadata()).format !== 'jpeg') throw new Error(`${id}: not a JPEG`);
  let q = 76, out;
  do {
    out = await sharp(file).rotate().resize({ width: LONG, height: LONG, fit: 'inside', withoutEnlargement: true }).webp({ quality: q }).toBuffer({ resolveWithObject: true });
    q -= 6;
  } while (out.data.length > TARGET && q >= 46);
  fs.writeFileSync(path.join(OUT, `${id}.webp`), out.data);
  artworks.push({ id, src: `/palazzo/art/${id}.webp`, w: out.info.width, h: out.info.height, ...rec, note, hall });
  console.log(`${hall} | ${id} | ${out.info.width}x${out.info.height} | ${Math.round(out.data.length / 1024)} KB | ${rec.title} | ${rec.artist} | ${rec.year}`);
  await sleep(700);
} catch (e) { failed.push(id); console.error(`${id}: ${e.message}`); }
if (failed.length) throw new Error(`run again, missing: ${failed.join(', ')}`);

// Keep everything above the array (the interface) exactly as it is.
const marker = 'export const artworks: Artwork[] = ';
const head = fs.readFileSync(DATA, 'utf8').split(marker)[0];
fs.writeFileSync(DATA, `${head}${marker}[\n${artworks.map((a) => `  ${JSON.stringify(a)},`).join('\n')}\n];\n`);
