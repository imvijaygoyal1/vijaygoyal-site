// Renders the favicon's mark to the PNG icons a phone uses when the site is
// saved to its Home Screen: public/apple-touch-icon.png (180), icon-192.png
// and icon-512.png. Square and opaque: iOS applies its own corner mask, and
// a transparent corner shows up black. Run after changing public/favicon.svg:
//   node scripts/icons/render.mjs
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The page's --ground, which the manifest's background and theme colours use too.
const GROUND = "#0b0b0d";
const source = readFileSync(fileURLToPath(new URL("../../public/favicon.svg", import.meta.url)), "utf8");
// Full-bleed ground instead of the favicon's own rounded tile.
const svg = source
  .replace(/<rect [^>]*\/>/, `<rect width="64" height="64" fill="${GROUND}"/>`)
  .replace("<svg ", '<svg width="100%" height="100%" ');
if (!svg.includes(`fill="${GROUND}"`)) throw new Error("favicon.svg's tile <rect> was not replaced");
const browser = await chromium.launch();
for (const [name, size] of [["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<html><body style="margin:0;background:${GROUND}">${svg}</body></html>`);
  const out = fileURLToPath(new URL(`../../public/${name}`, import.meta.url));
  await page.screenshot({ path: out, type: "png", omitBackground: false });
  await page.close();
  console.log("wrote", out);
}
await browser.close();
