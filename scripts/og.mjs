// Generates public/og.jpg (1200x630) for link previews.
import sharp from 'sharp';
const W = 1200, H = 630;
const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Inter, Segoe UI, Arial, sans-serif">
  <rect width="100%" height="100%" fill="#fff"/>
  <text x="70" y="250" font-size="78" font-weight="700" letter-spacing="-2" fill="#111827">Tinevimbo</text>
  <text x="70" y="340" font-size="78" font-weight="700" letter-spacing="-2" fill="#111827">Musingadi</text>
  <text x="72" y="410" font-size="32" fill="#1d4ed8">AI researcher and engineer</text>
  <text x="72" y="456" font-size="26" fill="#4b5563">Harare, Zimbabwe</text>
</svg>`);
const portrait = await sharp('public/photos/econet-portrait.webp').resize(470, H, { fit: 'cover', position: 'top' }).toBuffer();
await sharp(bg).composite([{ input: portrait, left: W - 470, top: 0 }]).jpeg({ quality: 85 }).toFile('public/og.jpg');
console.log('og.jpg written');
