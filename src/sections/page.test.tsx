import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { LINKS } from "../lib/links";
import { ICON_SIZE, PRODUCTS, RELEASES, SCENE, SCREEN_H, SCREEN_W, STAGES, TOOLKIT } from "./content";
import { factLine, history, liveRelease, releaseRows, shippedLine } from "../lib/releases";
import { HOME, headTags } from "../routes";

const content = readFileSync(resolve(process.cwd(), "docs/CONTENT.md"), "utf8");
const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");

/** Whole URLs, not substrings: a truncated link must not pass because it is a
 *  prefix of a sourced one. */
const SOURCED = new Set(
  [...content.matchAll(/(?:https?:\/\/|mailto:)[^\s)`>*|]+/g)].map((m) => m[0]),
);
const isSourced = (href: string) =>
  SOURCED.has(href) || (href.startsWith("mailto:") && SOURCED.has(href.slice("mailto:".length)));

describe("the page", () => {
  it("leads with the positioning line as its only h1", () => {
    render(<App />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toBe("I turn ideas into products.");
  });

  it("renders every section, in order, each with an anchor", () => {
    const { container } = render(<App />);
    const ids = [...container.querySelectorAll("main > section")].map((s) => s.id);
    expect(ids).toEqual(["opening", "work", "process", "toolkit", "about", "contact"]);
  });

  it("shows each product's thinking in its own article", () => {
    const { container } = render(<App />);
    for (const product of PRODUCTS) {
      const item = container.querySelector(`#${product.id}`) as HTMLElement;
      expect(item).not.toBeNull();
      expect(within(item).getByRole("heading", { name: product.heading })).toBeDefined();
      for (const beat of product.beats) {
        expect(within(item).getByRole("heading", { name: beat.heading })).toBeDefined();
      }
    }
  });

  it("puts both real captures and both real icons on one night stage", () => {
    const { container } = render(<App />);
    const scene = container.querySelector("#work [data-night]")!;
    expect(scene).not.toBeNull();
    expect(scene.querySelector("canvas[data-bed]")!.getAttribute("aria-hidden")).toBe("true");

    for (const product of PRODUCTS) {
      const device = scene.querySelector(`[data-device="${product.accent}"]`)!;
      expect(JSON.parse(device.getAttribute("data-spots")!)).toEqual(product.spots);
      const shot = device.querySelector("img")!;
      expect(shot.getAttribute("alt")).toBe(product.screenAlt);
      expect(shot.getAttribute("width")).toBe(String(SCREEN_W));
      const svg = device.querySelector("svg")!;
      expect(svg.getAttribute("viewBox")).toBe(`0 0 ${SCREEN_W} ${SCREEN_H}`);
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      for (const part of ["[data-hole]", "[data-veil]", "[data-frame]"]) {
        expect(svg.querySelector(part), `${product.id} ${part}`).not.toBeNull();
      }
      const icon = scene.querySelector(`img[data-icon="${product.accent}"]`)!;
      expect(icon.getAttribute("alt")).toBe(product.iconAlt);
      expect(icon.getAttribute("width")).toBe(String(ICON_SIZE));
    }

    // Running labels change constantly; they are decoration for sighted
    // readers and must not be read out on every frame.
    for (const part of ["[data-night-beat]", "[data-night-caption]", "[data-night-readout]"]) {
      expect(scene.querySelector(part)!.getAttribute("aria-hidden"), part).toBe("true");
    }
  });

  it("gives every mask its own id, so two captures never share a hole", () => {
    const { container } = render(<App />);
    const ids = [...container.querySelectorAll("[data-night] mask")].map((m) => m.id);
    expect(new Set(ids).size).toBe(PRODUCTS.length);
  });

  it("gives every anchor a label, inside the capture's bounds", () => {
    for (const product of PRODUCTS) {
      expect(product.spots.length).toBeGreaterThan(1);
      for (const spot of product.spots) {
        expect(spot.label.length, product.id).toBeGreaterThan(2);
        expect(spot.x).toBeGreaterThanOrEqual(0);
        expect(spot.y).toBeGreaterThanOrEqual(0);
        expect(spot.x + spot.w, `${product.id} ${spot.label}`).toBeLessThanOrEqual(SCREEN_W);
        expect(spot.y + spot.h, `${product.id} ${spot.label}`).toBeLessThanOrEqual(SCREEN_H);
      }
    }
  });

  it("renders all six stages and the whole toolkit", () => {
    const { container } = render(<App />);
    expect(container.querySelectorAll(".stage")).toHaveLength(STAGES.length);
    expect(container.querySelectorAll(".toolkit div")).toHaveLength(TOOLKIT.length);
  });

  it("sources every outbound URL from CONTENT.md, in the page and the noscript block", () => {
    const { container } = render(<App />);
    const hrefs = [...container.querySelectorAll("a[href]")]
      .map((a) => a.getAttribute("href")!)
      .filter((href) => !href.startsWith("#"));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of new Set(hrefs)) {
      expect(isSourced(href), `${href} is not a URL CONTENT.md sources`).toBe(true);
    }
    for (const href of Object.values(LINKS)) expect(isSourced(href), href).toBe(true);
    for (const [, href] of html.matchAll(/<a href="((?:https?:|mailto:)[^"]+)"/g)) {
      expect(isSourced(href!), `index.html: ${href}`).toBe(true);
    }
  });

  it("rejects a URL that is only a prefix of a sourced one", () => {
    expect(isSourced("https://shadyspade.vijaygoyal.org/priv")).toBe(false);
  });

  it("points every in-page link at a section that exists", () => {
    const { container } = render(<App />);
    for (const a of container.querySelectorAll('a[href^="#"]')) {
      const id = a.getAttribute("href")!.slice(1);
      expect(container.querySelector(`#${id}`), `#${id}`).not.toBeNull();
    }
  });

  it("never calls the apps iOS apps, in the copy or the head (Apple marketing guidelines)", () => {
    const { container } = render(<App />);
    // Any "iOS … app(s)/product(s)/application" within a few words.
    const IOS_APP = /\bios\b[^.]{0,20}\b(app|apps|application|product)s?\b/i;
    const card = readFileSync(resolve(process.cwd(), "scripts/og/card.html"), "utf8");
    for (const text of [container.textContent!, headTags(HOME), card, ...SCENE.beats]) {
      expect(text).not.toMatch(IOS_APP);
    }
    expect(shippedLine(RELEASES)).toMatch(/^Two iPhone apps, one with Apple Watch, on the App Store\./);
  });

  it("sets no Apple product name in an uppercase label (Apple marketing guidelines)", () => {
    // Apple: never set its product names in all capitals. Every rule in
    // styles.css that uppercases text, applied to the rendered page.
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    const selectors = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter((m) => /text-transform:\s*uppercase/.test(m[2]!))
      .flatMap((m) => m[1]!.split(",").map((sel) => sel.trim()));
    expect(selectors.length).toBeGreaterThan(3);
    const { container } = render(<App />);
    let checked = 0;
    for (const sel of selectors) {
      for (const el of container.querySelectorAll(sel)) {
        checked++;
        expect(el.textContent, sel).not.toMatch(/iPhone|iPad|Apple Watch|Mac\b|App Store/i);
      }
    }
    expect(checked).toBeGreaterThan(3);
    // The scene's beat label is uppercase and swapped at run time, so only the
    // first beat is in the render: check every beat it can show.
    for (const beat of SCENE.beats) expect(beat).not.toMatch(/iPhone|iPad|Apple Watch|Mac\b|App Store/i);
  });

  it("puts the same count of apps on the share card as in the share description", () => {
    const card = readFileSync(resolve(process.cwd(), "scripts/og/card.html"), "utf8");
    const phrase = "Two iPhone apps, one with Apple Watch";
    expect(HOME.ogDescription).toContain(phrase);
    const preview = new DOMParser().parseFromString(card, "text/html");
    const phones = preview.querySelectorAll(".phone .screen img");
    expect(phones).toHaveLength(PRODUCTS.length);
    expect(phones).toHaveLength(2);
    for (const product of PRODUCTS) {
      expect(preview.querySelectorAll(`.phone img[src$="${product.accent}-screen.webp"]`)).toHaveLength(1);
    }
    expect(shippedLine(RELEASES)).toContain(phrase);
  });

  it("describes nobody as an iOS developer", () => {
    const { container } = render(<App />);
    expect(container.textContent).not.toMatch(/ios developer/i);
    expect(html).not.toMatch(/ios developer/i);
  });

  it("shows no photograph until a real one exists, and no empty box in its place", () => {
    // AD-14: no generated portrait, and no stock stand-in pretending to be
    // one. The marked-out "Photograph" box read as an unfinished page.
    const { container } = render(<App />);
    expect(container.querySelector(".about img")).toBeNull();
    expect(container.querySelector(".photo-pending")).toBeNull();
    expect(container.querySelector("#about")!.textContent).not.toContain("Photograph");
  });
});

describe("the facts on the page", () => {
  const content = readFileSync(resolve(process.cwd(), "src/sections/content.ts"), "utf8");

  it("types no release fact by hand: versions, counts and approvals come from data/releases.json", () => {
    expect(content).not.toMatch(/\bv\d+\.\d+ live\b/);
    expect(content).not.toMatch(/\b\d+ tests\b/);
    expect(content).not.toMatch(/\b\d+ (releases|submissions)\b/);
    expect(content).not.toMatch(/approved first time/);
  });

  it("shows each product's live version and count exactly as the record derives them", () => {
    const { container } = render(<App />);
    const text = container.textContent ?? "";
    expect(text).toContain(factLine(RELEASES, "xbill"));
    expect(text).toContain(factLine(RELEASES, "shady-spade", "with Apple Watch"));
    expect(text).toContain(shippedLine(RELEASES));
  });

  it("lists every recorded submission under its product, newest first", () => {
    const { container } = render(<App />);
    for (const product of PRODUCTS) {
      const rows = container.querySelectorAll(`#${product.id} .releases li`);
      expect(rows, product.id).toHaveLength(history(RELEASES, product.id).length);
      // The newest submission leads, which may be a rejection, so the first
      // row is compared with the record's first row, exactly (review I2:
      // assuming it was the live version broke on the first rejection, and a
      // substring check let "v1.10" pass for "v1.1").
      const versions = [...rows].map((li) => li.querySelector(".release-version")!.textContent);
      expect(versions).toEqual(releaseRows(RELEASES, product.id).map((r) => r.version));
      const item = container.querySelector(`#${product.id}`)!;
      expect(item.textContent).toContain(`v${liveRelease(RELEASES, product.id).version} live`);
    }
  });
});
