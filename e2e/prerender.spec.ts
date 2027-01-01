import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { factLine, parseRecord } from "../src/lib/releases.ts";

// Derived from the same record the page renders, so a release never leaves this check behind.
const RECORD = parseRecord(JSON.parse(readFileSync(new URL("../data/releases.json", import.meta.url), "utf8")));

test("an unknown address returns a real 404 with a way home", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page doesn't exist.");
  await page.getByRole("link", { name: "Go to the home page" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("I turn ideas into products.");
});

test("robots.txt and the sitemap are real files, not the home page", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap: https://vijaygoyal.org/sitemap.xml");
  const map = await request.get("/sitemap.xml");
  expect(map.status()).toBe(200);
  expect(await map.text()).toContain("<loc>https://vijaygoyal.org/</loc>");
});

test("the page arrives as HTML: every section and fact is there with JavaScript off", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  for (const id of ["opening", "work", "process", "toolkit", "about", "contact"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.getByText(factLine(RECORD, "xbill"))).toBeVisible();
  await expect(page.getByRole("link", { name: "xBill on the App Store" })).toBeVisible();
  await expect(page.locator("#opening h1 .word").first()).toBeVisible();
  await context.close();
});

for (const path of ["/", "/index.html", "/no-such-page"]) {
  test(`hydrates with no React errors at ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await page.waitForTimeout(1500);
    expect(errors.filter((e) => /hydrat|did not match|Minified React error/i.test(e))).toEqual([]);
  });
}

test("with the app script blocked, the safety net still shows the headline and the products", async ({ page }) => {
  await page.route(/\/assets\/index-[^/]+\.js$/, (r) => r.abort());
  await page.goto("/");
  await expect(page.locator("html")).not.toHaveClass(/motion-ready/);
  await expect(page.locator("#opening h1")).toBeVisible();
  await expect(page.locator(".product .store:visible")).toHaveCount(2);
  await expect(page.locator(".demo-link:visible")).toHaveCount(0);
});

test("the headline and body copy are readable immediately, before motion starts", async ({ page }) => {
  await page.addInitScript(() => {
    const check = () => {
      const line = document.querySelector("#opening h1 .first");
      const body = document.querySelector(".details");
      if (!line || !body) return requestAnimationFrame(check);
      (window as unknown as {firstFrame:string[]}).firstFrame = [line,body].map(el=>getComputedStyle(el).opacity);
    };
    requestAnimationFrame(check);
  });
  await page.goto("/");
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {firstFrame?:string[]}).firstFrame)).toEqual(["1","1"]);
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
});

test("hydrates the page it was sent, whatever the address says", async ({ page }) => {
  // Review I1: Cloudflare can serve index.html under spellings normalizePath
  // never anticipated. The page must trust its stamped route, not the address.
  const home = await (await page.request.get("/")).text();
  await page.route("**/some-alias-for-home", (r) => r.fulfill({ status: 200, contentType: "text/html", body: home }));
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/some-alias-for-home");
  await page.waitForTimeout(1500);
  expect(errors.filter((e) => /hydrat|did not match|Minified React error/i.test(e))).toEqual([]);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("I turn ideas into products.");
});

test("a malformed address is answered, not fatal to the server", async ({ request }) => {
  const bad = await request.get("/%E0");
  expect(bad.status()).toBe(400);
  expect((await request.get("/")).status()).toBe(200);
});
