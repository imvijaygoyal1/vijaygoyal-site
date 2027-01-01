import { expect, test } from "@playwright/test";
import { activate, openShowcase, scrubTo } from "./showcase";

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("every chapter is reachable without interpolating the phone movement", async ({ page }) => {
    await openShowcase(page);
    await expect(page.getByRole("heading", {level:1})).toHaveText("I turn ideas into products.");
    for (const id of ["opening","work","process","toolkit","about","contact"])
      await expect(page.locator("#"+id)).toHaveCount(1);
    for (const [n, target] of [[1,".icons a"],[2,"#xbill"],[3,".receipt"],[4,".phone"],[5,"#spade"],[6,".cards"],[7,".captions a"]] as const) {
      await scrubTo(page,n);
      await expect(page.locator(target).first()).toHaveCSS("opacity","1");
      expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0);
    }
    await expect(page.locator(".cursor-tag")).toBeHidden();
  });

  test("reduced motion keeps the demo usable with no animated transitions", async ({page})=>{
    await openShowcase(page);
    await activate(page.getByRole("link",{ name:"Split a bill" }));
    await activate(page.locator(".people button").last());
    await expect(page.locator("#receipt-status")).toContainText("3 people");
    expect(await page.evaluate(()=>document.getAnimations().length)).toBe(0);
    const pose = () => page.locator(".phone").first().evaluate(el=>getComputedStyle(el).transform);
    const start=await pose();
    await page.evaluate(()=>window.scrollBy(0,window.innerHeight*0.1));
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    expect(await pose()).toBe(start);
  });
});

test("without JavaScript both App Store links and the release ledger remain readable", async ({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false});
  const page=await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toHaveText("I turn ideas into products.");
  for (const app of ["xBill","The Shady Spade"])
    await expect(page.getByRole("link",{name:app+" on the App Store",exact:true})).toBeVisible();
  await expect(page.locator(".releases summary:visible")).toHaveCount(2);
  await expect(page.locator(".shortcuts")).toBeHidden();
  await context.close();
});
