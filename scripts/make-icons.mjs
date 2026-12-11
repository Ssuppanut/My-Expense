// Draws the app icon and writes public/icon.svg plus the PNG sizes the PWA and iOS need.
// Run with: node scripts/make-icons.mjs  (needs the Playwright Chromium browser)
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

const BG = '#171717'; // the app's primary (near black)
const SIZE = 512;
const C = SIZE / 2;
const R = 140; // ring radius; the outer edge (R + 26) stays inside the maskable safe zone
const STROKE = 52;
const GAP = 5; // degrees between segments
// Share of the ring and the category colors of the app palette, largest first.
const SEGMENTS = [
  [0.34, '#8B5CF6'],
  [0.24, '#F97316'],
  [0.18, '#EC4899'],
  [0.14, '#3B82F6'],
  [0.1, '#10B981'],
];

const point = (deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [C + R * Math.cos(a), C + R * Math.sin(a)].map((n) => n.toFixed(2));
};

function ring() {
  let start = 0;
  return SEGMENTS.map(([share, color]) => {
    const sweep = share * 360;
    const a0 = start + GAP / 2;
    const a1 = start + sweep - GAP / 2;
    start += sweep;
    const [x0, y0] = point(a0);
    const [x1, y1] = point(a1);
    const large = a1 - a0 > 180 ? 1 : 0;
    return `<path d="M${x0} ${y0}A${R} ${R} 0 ${large} 1 ${x1} ${y1}" fill="none" stroke="${color}" stroke-width="${STROKE}"/>`;
  }).join('');
}

const plus = `<rect x="${C - 44}" y="${C - 12}" width="88" height="24" rx="12" fill="#fff"/><rect x="${C - 12}" y="${C - 44}" width="24" height="88" rx="12" fill="#fff"/>`;

/** rounded: the standalone icon with its own corners; otherwise a full square for the OS to mask. */
const svg = (rounded) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><rect width="${SIZE}" height="${SIZE}"${rounded ? ' rx="112"' : ''} fill="${BG}"/>${ring()}${plus}</svg>\n`;

writeFileSync(out('icon.svg'), svg(true));

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, px] of [
  ['pwa-512.png', 512],
  ['pwa-192.png', 192],
  ['apple-touch-icon.png', 180],
]) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${px}px;height:${px}px}</style>${svg(false)}`,
  );
  await page.screenshot({ path: out(name), clip: { x: 0, y: 0, width: px, height: px } });
}
await browser.close();
console.log('icons written');
