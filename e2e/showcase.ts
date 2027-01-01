import { expect, type Page, type Locator } from "@playwright/test";

export async function openShowcase(page: Page, hash = "") {
  page.on("pageerror",error=>console.error("Showcase error:",error.message));
  await page.goto("/" + hash);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  await expect(page.locator("html")).toHaveClass(/showcase-ready/);
}

// Drive the real page scroll, not the animation's internal render routine.
export async function scrubTo(page: Page, beat: number) {
  await page.locator("#home").evaluate((el, n) => {
    const stage = el.querySelector<HTMLElement>(".stage")!;
    window.scrollTo(0, (el.clientHeight - stage.clientHeight) * n / 7);
  }, beat);
  await expect(page.locator('.meter button[aria-current="step"]')).toHaveAttribute("data-scene", String(beat));
}

// Centering a sticky link with scrollIntoView would change the active chapter.
// Click where a visitor would, without auto-scrolling the target first.
export async function activate(link: Locator) {
  await expect(link).toBeInViewport();
  await expect.poll(() => link.evaluate(el => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.left + r.width/2, r.top + r.height/2));
  }), {message:"Tap target must be uncovered: "+link}).toBeTruthy();
  const box = await link.boundingBox();
  if (!box) throw Error("Missing target: " + link);
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const page = link.page();
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

export async function unoccluded(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 0.97 });
  expect(await target.evaluate(el => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  }), String(target)).toBe(true);
}
