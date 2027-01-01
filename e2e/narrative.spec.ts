import { openShowcase, scrubTo, unoccluded } from "./showcase";
import { expect, test } from "@playwright/test";

const SECTIONS = ["opening", "work", "process", "toolkit", "about", "contact"];

test("renders the page with every section, in order", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("I turn ideas into products.");
  const ids = await page.locator("main :is(#opening,#work,#process,#toolkit,#about,#contact)").evaluateAll((els) => els.map((e) => e.id));
  expect(ids).toEqual(SECTIONS);
});

test("body does not scroll horizontally, at desktop or phone width", async ({ page }) => {
  await page.goto("/");
  for (const size of [{ width: 1440, height: 900 }, { width: 360, height: 780 }]) {
    await page.setViewportSize(size);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${size.width}px`).toBeLessThanOrEqual(0);
  }
});

test("keyboard users can skip to the introduction, then reach the work", async ({ page, browserName }) => {
  // Safari only tabs to links when macOS full keyboard access is on, which is
  // a system setting rather than anything the page controls.
  test.skip(browserName === "webkit", "Tab does not reach links in WebKit by default");
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to introduction" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#opening")).toBeVisible();
  await page.getByRole("link", { name: "Work", exact: true }).click();
  await expect(page.locator("#work")).toBeInViewport();
});

test("shows both products with their screenshots and store links", async ({ page }) => {
  await page.goto("/");
  for (const [chapter, id, accent, name] of [
    [2, "xbill", "xbill", "xBill on the App Store"],
    [5, "spade", "spade", "The Shady Spade on the App Store"],
  ] as const) {
    await scrubTo(page, chapter);
    await expect(page.locator(`#${id}`).getByRole("link", { name })).toBeVisible();
    const shot = page.locator(`[data-device="${accent}"] img`);
    // Loaded, not merely present: a broken path would decode to nothing. The
    // captures are lazy, so reach them the way a visitor does.
    await expect(shot).toBeInViewport();
    await expect
      .poll(async () => shot.evaluate((img: HTMLImageElement) => img.naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(100);
  }
});

test("the typeface is self-hosted and actually applied", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const font = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(font).toContain("Inter");
  const loaded = await page.evaluate(() => [...document.fonts].map((f) => f.family));
  expect(loaded).toContain("Inter");
});

test("the phone stage uses CSS, without a canvas or a WebGL runtime", async ({page}) => {
  const requests:string[]=[];
  page.on("request",r=>requests.push(r.url()));
  await openShowcase(page);
  await scrubTo(page,4);
  expect(requests.filter(u=>/three|Stage-/.test(u))).toEqual([]);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator(".phone:visible")).toHaveCount(2);
});

test("footer and contact links point at the sourced destinations", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "imvijaygoyal@gmail.com" })).toHaveAttribute(
    "href",
    "mailto:imvijaygoyal@gmail.com",
  );
  await expect(page.getByRole("link", { name: "The Shady Spade privacy policy" })).toHaveAttribute(
    "href",
    "https://shadyspade.vijaygoyal.org/privacy",
  );
});

test("type, section rules and both demo shortcuts remain visible at rest", async ({page})=>{
  await openShowcase(page);
  await expect(page.locator(".first")).toHaveCSS("opacity","1");
  await expect(page.locator(".shortcuts a:visible")).toHaveCount(2);
  await expect(page.locator(".word span")).toHaveCount(2);
  for(const sel of ["#process","#toolkit","#about","#contact"])
    expect(await page.locator(sel).evaluate(el=>parseFloat(getComputedStyle(el).borderTopWidth))).toBeGreaterThan(0);
  const emphasis = await page.locator("h1").evaluate(el=>{
    const s=getComputedStyle(el);
    return {style:s.fontStyle,weight:Number(s.fontWeight)};
  });
  expect(emphasis.style).toBe("normal");
  expect(emphasis.weight).toBeGreaterThanOrEqual(600);
});

test("both closeups have a plainly marked, reachable store link",async ({page})=>{
  await openShowcase(page);
  for(const n of [3,6]){
    await scrubTo(page,n);
    const link=page.locator(".cut:visible .after-demo");
    await unoccluded(link);
    await expect(link).toHaveCSS("text-decoration-line","underline");
    await expect(link).toHaveCSS("color","rgb(255, 255, 255)");
    await expect(link).toHaveAttribute("href",/^https:\/\/apps\.apple\.com\//);
  }
});

test("all product decisions and the toolkit follow the scroll sequence",async ({page})=>{
  await openShowcase(page);
  await page.getByRole("link",{name:"About",exact:true}).click();
  await expect(page.locator("#about")).toBeInViewport();
  await expect(page.locator(".decisions h3:visible")).toHaveCount(2);
  await expect(page.locator(".toolkit dt:visible")).toHaveCount(4);
  await expect(page.locator('footer a[href="#home"]')).toBeVisible();
});
