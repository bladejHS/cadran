// The CADRAN icon on paper: a flat 24-hour dial, the areas as arcs, one ink hand with a red tip. node scripts/draw-icon.mjs design, then node scripts/icons.mjs.
import sharp from 'sharp';
const out = process.argv[2];
const arc = (r, a0, a1, w, color, cap = 'butt') => {
  const p = (a) => [512 + r * Math.sin((a * Math.PI) / 180), 512 - r * Math.cos((a * Math.PI) / 180)];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="${cap}"/>`;
};
function svg(scale) {
  const ticks = Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180, r1 = i % 6 ? 236 : 226, r2 = 250; return `<line x1="${512 + r1 * Math.sin(a)}" y1="${512 - r1 * Math.cos(a)}" x2="${512 + r2 * Math.sin(a)}" y2="${512 - r2 * Math.cos(a)}" stroke="#1d1b17" stroke-width="${i % 6 ? 6 : 10}" stroke-linecap="round" opacity="${i % 6 ? 0.35 : 0.8}"/>`; }).join('');
  const hand = 40;
  const hx = 512 + 300 * Math.sin((hand * Math.PI) / 180), hy = 512 - 300 * Math.cos((hand * Math.PI) / 180);
  const tx = 512 + 175 * Math.sin((hand * Math.PI) / 180), ty = 512 - 175 * Math.cos((hand * Math.PI) / 180);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#f5f1e8"/>
  <g transform="translate(512 512) scale(${scale}) translate(-512 -512)">
    <circle cx="512" cy="512" r="380" fill="#fffdf8" stroke="#1d1b17" stroke-width="10"/>
    ${arc(318, 195, 345, 64, '#1d1b17')}
    ${arc(318, 352, 52, 64, '#3b62b5')}
    ${arc(318, 66, 118, 64, '#a9821a')}
    ${arc(318, 128, 182, 64, '#c4603b')}
    ${ticks}
    <line x1="${512 - 40 * Math.sin((hand * Math.PI) / 180)}" y1="${512 + 40 * Math.cos((hand * Math.PI) / 180)}" x2="${tx}" y2="${ty}" stroke="#1d1b17" stroke-width="22" stroke-linecap="round"/>
    <line x1="${tx}" y1="${ty}" x2="${hx}" y2="${hy}" stroke="#c4432a" stroke-width="22" stroke-linecap="round"/>
    <circle cx="512" cy="512" r="30" fill="#1d1b17"/><circle cx="512" cy="512" r="10" fill="#f5f1e8"/>
  </g></svg>`;
}
await sharp(Buffer.from(svg(1.12))).png().toFile(`${out}/icon.png`);
await sharp(Buffer.from(svg(0.9))).png().toFile(`${out}/icon-maskable.png`);
