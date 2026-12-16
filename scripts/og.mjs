// Generates public/og.jpg (1200x630) for link previews.
import sharp from 'sharp';
const W = 1200, H = 630;
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><radialGradient id="v" cx="40%" cy="40%" r="80%"><stop offset="55%" stop-color="#f3e9d2"/><stop offset="100%" stop-color="#d9c49b"/></radialGradient></defs>
  <rect width="100%" height="100%" fill="url(#v)"/>
  <g stroke="#3b2a1a" stroke-opacity=".07">${Array.from({ length: 40 }, (_, i) => `<line x1="${i * 32}" y1="0" x2="${i * 32}" y2="${H}"/><line x1="0" y1="${i * 32}" x2="${W}" y2="${i * 32}"/>`).join('')}</g>
  <circle cx="930" cy="315" r="250" fill="none" stroke="#3b2a1a" stroke-width="1.5" stroke-opacity=".5"/>
  <text x="70" y="120" font-family="Georgia, serif" font-size="20" letter-spacing="4" fill="#6b5640">FOLIO I · HARARE · MMXXVI</text>
  <text x="66" y="250" font-family="Georgia, serif" font-size="104" fill="#3b2a1a">Tinevimbo</text>
  <text x="66" y="360" font-family="Georgia, serif" font-style="italic" font-size="104" fill="#b5432a">Musingadi</text>
  <text x="70" y="440" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#6b5640">Researcher. Engineer. Inventor.</text>
  <text x="70" y="540" font-family="Georgia, serif" font-size="22" fill="#3b2a1a">Reasoning models · Interpretability · TPUs · Agents</text>
</svg>`);
const portrait = await sharp('public/photos/econet-portrait.webp').resize(380, 380, { fit: 'cover', position: 'top' })
  .composite([{ input: Buffer.from('<svg width="380" height="380"><circle cx="190" cy="190" r="190"/></svg>'), blend: 'dest-in' }]).png().toBuffer();
await sharp(bg).composite([{ input: portrait, left: 740, top: 125 }]).jpeg({ quality: 85 }).toFile('public/og.jpg');
console.log('og.jpg written');
