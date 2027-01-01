import { expect, test } from "@playwright/test";
import { activate, openShowcase, scrubTo, unoccluded } from "./showcase";

for (const [width, height] of [[1440, 900], [1920, 1080], [820, 1180]] as const) {
  test(`the opening shows the headline before the devices, ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({width, height});
    await openShowcase(page);
    await expect(page.locator("#opening h1")).toBeInViewport({ratio: 0.99});
    await expect(page.locator(".phone:visible, .icons a:visible")).toHaveCount(0);
    await unoccluded(page.getByRole("link", { name: "Split a bill" }));
    await unoccluded(page.getByRole("link", { name: "Compare cards" }));
  });
}

test("native scroll reveals the icons, phones, demos and final pair in both directions", async ({ page }) => {
  await openShowcase(page);
  const beats = [".intro h1", ".overview", "#xbill", ".receipt", ".phone", "#spade", ".cards", ".closing"];
  for (const n of [1,2,3,4,5,6,7,6,5,4,3,2,1,0]) {
    await scrubTo(page,n);
    await expect(page.locator(beats[n]!).first()).toBeInViewport();
    await expect(page.locator(n === 0 ? ".first" : beats[n]!).first()).toHaveCSS("opacity","1");
    if (n === 1) await expect(page.locator(".icons a:visible")).toHaveCount(2);
    if (n === 4 || n === 7) await expect(page.locator(".phone:visible")).toHaveCount(2);
  }
});

test("jumps into the handover, refits on resize and keeps the phone aspect ratios", async ({ page }) => {
  await openShowcase(page, "#handover");
  for (const size of [{width: 402,height:681}, {width:1440,height:900}]) {
    await page.setViewportSize(size);
    await scrubTo(page, 4);
    for (const screen of await page.locator(".phone .screen img").all()) {
      await expect(screen).toBeInViewport();
      await expect.poll(() => screen.evaluate((img: HTMLImageElement) =>
        Math.abs(img.clientHeight - img.clientWidth * img.naturalHeight / img.naturalWidth)
      )).toBeLessThan(2);
    }
  }
});

test("split a bill, include all three, clear, and reset without losing a cent", async ({ page }) => {
  await openShowcase(page);
  await activate(page.getByRole("link", {name:"Split a bill"}));
  await expect(page).toHaveURL(/#split$/);
  const people = page.locator(".people button");
  const amounts = page.locator(".people b");
  await expect(amounts).toHaveText(["$1.15","$1.14","$0.00"]);
  await activate(people.nth(2));
  await expect(amounts).toHaveText(["$0.77","$0.76","$0.76"]);
  await activate(people.nth(1));
  await expect(amounts).toHaveText(["$1.15","$0.00","$1.14"]);
  await activate(people.first());
  await expect(amounts).toHaveText(["$0.00","$0.00","$2.29"]);
  await activate(people.last());
  await expect(page.locator("#receipt-status")).toHaveText("$2.29 unassigned");
  await activate(page.getByRole("button", { name: "Reset", exact:true }));
  await expect(amounts).toHaveText(["$1.15","$1.14","$0.00"]);
  await expect(page.locator(".receipt .after-demo")).toHaveAttribute("href",/apps\.apple\.com\/.*id6780284715$/);
});

test("compare the ace, king and three and verify the selected card and App Store link", async ({ page }) => {
  await openShowcase(page);
  await activate(page.getByRole("link", {name:"Compare cards",exact:true}));
  await expect(page).toHaveURL(/#hand$/);
  for (const rank of ["Ace", "King", "Three"]) {
    const card = page.getByRole("button", {name:rank + " of spades",exact:true});
    await activate(card);
    await expect(card).toHaveAttribute("aria-pressed","true");
    await expect(page.locator(".deck [aria-pressed=true]")).toHaveCount(1);
    await expect(page.locator(".hand-result b")).toHaveText(rank === "Three" ? "30 points" : "10 points");
    await expect(page.locator(".hand-result span")).toHaveText(rank + " of spades");
  }
  await expect(page.locator(".cards .after-demo")).toHaveAttribute("href",/apps\.apple\.com\/.*id6760261655$/);
});

for (const [index, id] of [[0,"split"],[1,"hand"]] as const) {
  test(`final phone and caption both open #${id}`, async ({page}) => {
    await openShowcase(page,"#selected");
    for (const selector of [".devices .phone",".captions a"]) {
      await scrubTo(page,7);
      const target = page.locator(selector).nth(index);
      await expect(target).toHaveAttribute("href","#"+id);
      if (selector.includes("phone") && await page.evaluate(()=>matchMedia("(hover:hover) and (pointer:fine)").matches)) {
        const box = (await target.boundingBox())!;
        await page.mouse.move(box.x + box.width/2,box.y+box.height/2);
        await expect(page.locator(".cursor-tag")).toHaveClass(/show/);
      }
      await activate(target);
      await expect(page.locator("#"+id)).toHaveCSS("opacity","1");
      await expect(page.locator(".cut:not([inert])")).toHaveCount(1);
    }
  });
}

for (const [width,height] of [[320,568],[402,681],[390,844]] as const) {
  test(`controls stay visible and separate at ${width}x${height}`, async ({page})=>{
    await page.setViewportSize({width,height});
    await openShowcase(page);
    for (const beat of [2,3,5,6,7]) {
      await scrubTo(page,beat);
      const selectors = beat===7 ? ".captions a" : beat===2 || beat===5 ? ".product:visible a" : ".cut:visible button, .cut:visible .after-demo";
      const controls=page.locator(selectors);
      expect(await controls.count()).toBeGreaterThanOrEqual(2);
      for(const control of await controls.all()) await unoccluded(control);
      if (beat===2 || beat===5) {
        const link = (await controls.first().boundingBox())!;
        const phone = (await page.locator(".phone:visible").boundingBox())!;
        expect(link.y+link.height).toBeLessThan(phone.y);
      }
    }
  });
}
