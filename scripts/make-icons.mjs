// Generates the PWA icon set in public/icons from one SVG mark, using Playwright's chromium.
// Run: node scripts/make-icons.mjs
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "icons");
const ACCENT = "#5b4bdb";
const WHITE = "#ffffff";

// Glyph: a pen nib with a breather hole and a slit, drawn on a 512 grid.
// `scale` shrinks the glyph around the centre (used for the maskable safe zone).
function glyph(scale = 1) {
  return `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <path d="M256 136 C312 136 344 186 344 252 L344 300 L256 392 L168 300 L168 252 C168 186 200 136 256 136 Z" fill="${WHITE}"/>
    <rect x="251" y="262" width="10" height="112" rx="5" fill="${ACCENT}"/>
    <circle cx="256" cy="232" r="18" fill="${ACCENT}"/>
  </g>`;
}

// Rounded-square app mark (used for icon.svg and the 192/512 "any" icons).
const roundedSvg = (size = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="${ACCENT}"/>
  ${glyph(1)}
</svg>`;

// Full-bleed square, glyph inside the 80% safe zone (maskable + iOS, which masks corners itself).
const bleedSvg = (size = 512) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${ACCENT}"/>
  ${glyph(0.78)}
</svg>`;

const targets = [
  { file: "icon-192.png", size: 192, svg: roundedSvg, omitBackground: true },
  { file: "icon-512.png", size: 512, svg: roundedSvg, omitBackground: true },
  { file: "icon-maskable-512.png", size: 512, svg: bleedSvg, omitBackground: false },
  { file: "apple-touch-icon-180.png", size: 180, svg: bleedSvg, omitBackground: false },
];

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "icon.svg"), roundedSvg(512) + "\n");

const browser = await chromium.launch();
try {
  for (const t of targets) {
    const page = await browser.newPage({ viewport: { width: t.size, height: t.size }, deviceScaleFactor: 1 });
    await page.setContent(
      `<!doctype html><html><head><style>html,body{margin:0;padding:0;background:transparent}svg{display:block;width:${t.size}px;height:${t.size}px}</style></head><body>${t.svg(t.size)}</body></html>`,
    );
    await page.screenshot({
      path: join(OUT, t.file),
      clip: { x: 0, y: 0, width: t.size, height: t.size },
      omitBackground: t.omitBackground,
    });
    await page.close();
    console.log("wrote", join("public/icons", t.file));
  }
} finally {
  await browser.close();
}
