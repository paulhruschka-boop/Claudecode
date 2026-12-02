// Erzeugt die App-Icons (PNG) aus einer SVG-Vorlage – benötigt Playwright/Chromium.
// Aufruf: node scripts/generate-icons.mjs  (nur nötig, wenn du das Icon ändern willst – die PNGs liegen im Repo)
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const pulse = (stroke) =>
  `<path d="M3 12h4l2.5-6 4 13 2.5-7H21" fill="none" stroke="white" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;

const svg = ({ rounded, inset }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a4d"/><stop offset="1" stop-color="#ff2d55"/></linearGradient>
    <radialGradient id="s" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#g)"/>
  <rect width="512" height="512" rx="${rounded ? 112 : 0}" fill="url(#s)"/>
  <g transform="translate(${inset} ${inset}) scale(${(512 - inset * 2) / 24})">${pulse(2.2)}</g>
</svg>`;

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon.svg", svg({ rounded: true, inset: 92 }));
writeFileSync("app/icon.svg", svg({ rounded: true, inset: 92 }));

const targets = [
  { file: "public/icons/icon-192.png", size: 192, rounded: true, inset: 92 },
  { file: "public/icons/icon-512.png", size: 512, rounded: true, inset: 92 },
  { file: "public/icons/maskable-512.png", size: 512, rounded: false, inset: 132 },
  { file: "public/icons/apple-touch-icon.png", size: 180, rounded: false, inset: 100 },
  { file: "app/apple-icon.png", size: 180, rounded: false, inset: 100 },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${t.size}px;height:${t.size}px}</style>${svg(t)}`,
  );
  await page.screenshot({ path: t.file, omitBackground: true });
}
await browser.close();
console.log("Icons erzeugt");
