// Makes the app icons out of the two pictures in design/ (see design/icon.html) and the launch images of the iPhones.
// node scripts/icons.mjs prints the <link> lines of the launch images, to be kept in index.html.
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const icon = (from, px, file) => sharp(`design/${from}.png`).resize(px, px, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile(`public/${file}`);
await icon('icon', 512, 'icon-512.png');
await icon('icon', 192, 'icon-192.png');
await icon('icon-maskable', 512, 'icon-maskable-512.png');
await icon('icon', 180, 'apple-touch-icon.png');
await icon('icon', 32, 'favicon-32.png');

// Without its own launch image an iPhone shows a white page before the first paint. The plain colour of the page runs
// straight into the opening film.
const PHONES = [[440, 956, 3], [430, 932, 3], [428, 926, 3], [420, 912, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [402, 874, 3], [393, 852, 3], [390, 844, 3], [375, 812, 3], [375, 667, 2], [320, 568, 2]];
mkdirSync('public/start', { recursive: true });
for (const [w, h, d] of PHONES) {
  const width = w * d, height = h * d;
  await sharp({ create: { width, height, channels: 3, background: '#041c17' } }).png({ palette: true, colours: 2, compressionLevel: 9 }).toFile(`public/start/${width}x${height}.png`);
  console.log(`<link rel="apple-touch-startup-image" href="start/${width}x${height}.png" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)">`);
}
