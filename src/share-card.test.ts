import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { HOME, headTags } from "./routes";
// The head comes from the page list now (AD-24), not from index.html.
const html = headTags(HOME);
const meta = (key: string) =>
  html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]+)"`))?.[1];

/** A baseline JPEG's pixel size, from its SOF0 marker. */
function jpegSize(path: string): { w: number; h: number } {
  const b = readFileSync(path);
  expect(b.readUInt16BE(0)).toBe(0xffd8);
  for (let o = 2; o < b.length; ) {
    const marker = b.readUInt16BE(o);
    if (marker >= 0xffc0 && marker <= 0xffc2) return { w: b.readUInt16BE(o + 7), h: b.readUInt16BE(o + 5) };
    o += 2 + b.readUInt16BE(o + 2);
  }
  throw new Error("no SOF marker");
}

describe("the share card", () => {
  it("is a 1200x630 landscape JPEG, the shape link previews expect", () => {
    // The previous one was a 768x1670 portrait of one app's title screen:
    // previews cropped it to a sliver of the Shady Spade.
    expect(meta("og:image")).toBe("https://vijaygoyal.org/og-image.jpg?v=b8cbfff6");
    expect(meta("twitter:image")).toBe("https://vijaygoyal.org/og-image.jpg?v=b8cbfff6");
    expect(meta("og:image:width")).toBe("1200");
    expect(meta("og:image:height")).toBe("630");
    const file = resolve(process.cwd(), "public/og-image.jpg");
    expect(existsSync(file)).toBe(true);
    expect(jpegSize(file)).toEqual({ w: 1200, h: 630 });
  });

  it("stays light enough to fetch on a phone link preview", () => {
    // The PNG it replaced was 455 kB.
    expect(statSync(resolve(process.cwd(), "public/og-image.jpg")).size).toBeLessThan(150_000);
  });

  it("describes itself for anyone who cannot see it", () => {
    expect(meta("twitter:image:alt")).toBe(meta("og:image:alt"));
    expect(meta("og:image:alt")).not.toMatch(/lotus/i);
    expect(meta("og:image:alt")).toMatch(/xBill.*Shady Spade|Shady Spade.*xBill/);
  });

  it("leaves no stale card behind to be linked by mistake", () => {
    expect(existsSync(resolve(process.cwd(), "public/og-image.webp"))).toBe(false);
    expect(existsSync(resolve(process.cwd(), "public/og-image.png"))).toBe(false);
  });
});
