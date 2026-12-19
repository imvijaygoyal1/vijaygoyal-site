import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const pub = (p: string) => resolve(process.cwd(), "public", p.replace(/^\//, ""));
const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");

function pngSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString()).toBe("PNG");
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** The top-left pixel's alpha. On the first scanline every PNG filter leaves
 *  the first pixel as stored (its left and upper neighbours are zero). */
function cornerAlpha(path: string): number {
  const b = readFileSync(path);
  const depth = b[24]!;
  const colourType = b[25]!;
  const chunks: Buffer[] = [];
  const types: string[] = [];
  for (let o = 8; o < b.length; ) {
    const len = b.readUInt32BE(o);
    const type = b.subarray(o + 4, o + 8).toString();
    types.push(type);
    if (type === "IDAT") chunks.push(b.subarray(o + 8, o + 8 + len));
    o += 12 + len;
  }
  // Only 8-bit RGB (2) or RGBA (6) is read here; anything else — a palette,
  // grey+alpha, 16-bit, or a tRNS chunk that makes a colour transparent —
  // fails loudly rather than passing as opaque unread.
  if (depth !== 8 || (colourType !== 2 && colourType !== 6) || types.includes("tRNS")) {
    throw new Error(`${path}: unsupported PNG (depth ${depth}, colour type ${colourType}, ${types.join(",")})`);
  }
  if (colourType === 2) return 255; // RGB with no tRNS has no transparency at all
  const raw = inflateSync(Buffer.concat(chunks));
  return raw[4]!; // first scanline: filter byte, R, G, B, A
}

describe("the Home Screen icons", () => {
  it("links an apple-touch-icon that exists at 180x180", () => {
    const href = html.match(/<link rel="apple-touch-icon" href="([^"]+)"/)?.[1];
    expect(href).toBe("/apple-touch-icon.png");
    expect(pngSize(pub(href!))).toEqual({ w: 180, h: 180 });
  });

  it("links a manifest whose icons exist at their declared sizes", () => {
    const href = html.match(/<link rel="manifest" href="([^"]+)"/)?.[1];
    expect(href).toBe("/site.webmanifest");
    const manifest = JSON.parse(readFileSync(pub(href!), "utf8")) as {
      icons: { src: string; sizes: string }[];
      theme_color: string;
      background_color: string;
    };
    expect(manifest.icons.map((i) => i.sizes).sort()).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons) {
      expect(existsSync(pub(icon.src)), icon.src).toBe(true);
      const [w, h] = icon.sizes.split("x").map(Number);
      expect(pngSize(pub(icon.src))).toEqual({ w, h });
    }
    expect(manifest.theme_color).toBe(html.match(/name="theme-color" content="([^"]+)"/)?.[1]);
    // The splash ground, the icon ground and the page ground are one colour.
    expect(manifest.background_color).toBe(manifest.theme_color);
    expect(readFileSync(resolve(process.cwd(), "scripts/icons/render.mjs"), "utf8")).toContain(
      `const GROUND = "${manifest.background_color}"`,
    );
  });

  it("renders every icon opaque, since iOS paints transparency black", () => {
    for (const name of ["apple-touch-icon.png", "icon-192.png", "icon-512.png"]) {
      expect(cornerAlpha(pub(name)), name).toBe(255);
    }
  });
});
