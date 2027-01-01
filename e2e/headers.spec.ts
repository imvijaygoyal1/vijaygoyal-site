import { scrubTo } from "./showcase";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";

/*
 * `vite preview` does not apply public/_headers; Cloudflare does. So the
 * policy is read from the file and attached to every response here, and the
 * page is driven through the product chapters while the browser reports anything
 * the policy blocks. A policy that is too strict fails here, not in production.
 */
const text = readFileSync(resolve(process.cwd(), "public/_headers"), "utf8");
const csp = text.match(/^\s+Content-Security-Policy:\s*(.+)$/m)?.[1] ?? "";

test("the whole page runs under its own Content-Security-Policy, with nothing blocked", async ({ page }) => {
  expect(csp, "a policy to test").not.toBe("");
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), "content-security-policy": csp } });
  });
  await page.addInitScript(() => {
    const w = window as unknown as { violations: string[] };
    w.violations = [];
    document.addEventListener("securitypolicyviolation", (e) =>
      w.violations.push(`${e.violatedDirective} ${e.blockedURI}`),
    );
  });

  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/motion-ready/);
  for (const n of [1,2,3,4,5,6,7]) await scrubTo(page,n);
  await expect.poll(()=>page.locator(".phone img, .icons img").evaluateAll(imgs=>
    imgs.filter(el=>(el as HTMLImageElement).naturalWidth>0).length
  )).toBe(4);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);

  const violations = await page.evaluate(() => (window as unknown as { violations: string[] }).violations);
  expect(violations).toEqual([]);
});
