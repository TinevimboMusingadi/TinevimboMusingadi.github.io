// Downloads the site's fonts (all SIL Open Font License) into app/fonts so builds never depend on Google Fonts. Run once: node scripts/fonts.mjs
import { writeFile, access } from 'node:fs/promises';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const want = {
  'cormorant': 'Cormorant+Garamond:wght@300..600', 'cormorant-italic': 'Cormorant+Garamond:ital,wght@1,300..600',
  'garamond': 'EB+Garamond:wght@400..800', 'garamond-italic': 'EB+Garamond:ital,wght@1,400..800',
  'inter': 'Inter:wght@400..700', 'caveat': 'Caveat:wght@400..700', 'jetbrains': 'JetBrains+Mono:wght@400', 'michroma': 'Michroma', 'saira': 'Saira:wght@400..700',
};
const get = async (url) => { const r = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
await Promise.all(Object.entries(want).map(async ([name, q]) => {
  const file = new URL(`../app/fonts/${name}.woff2`, import.meta.url);
  if (await access(file).then(() => true, () => false)) return;
  for (let i = 1; ; i++) try { // a poor connection can cut either response short, so retry the whole face
    const css = await (await get(`https://fonts.googleapis.com/css2?family=${q}&display=swap`)).text();
    const url = css.split('/* latin */')[1]?.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/)?.[1];
    if (!url) throw new Error(`no latin file for ${name}`);
    const buf = Buffer.from(await (await get(url)).arrayBuffer());
    if (buf.subarray(0, 4).toString() !== 'wOF2' || buf.readUInt32BE(8) !== buf.length) throw new Error(`${name} arrived incomplete`);
    await writeFile(file, buf); console.log(name, buf.length); return;
  } catch (e) { if (i === 8) throw e; await new Promise((f) => setTimeout(f, 1000)); }
}));
