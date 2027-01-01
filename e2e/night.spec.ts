import { expect, test, type Page } from "@playwright/test";
import { activate, openShowcase, scrubTo, unoccluded } from "./showcase";

// A visible dialog may still be showing the opening snapshot. Wait for the
// shared element to settle before tapping coordinates on the real controls.
async function settled(page: Page) {
  await expect(page.locator('[style*="view-transition-name: demo-object"]')).toHaveCount(0);
}
async function expanded(page: Page, demo: string) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(demo)).toBeVisible();
  await settled(page);
  await unoccluded(dialog.getByRole("button", { name: "Done" }));
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
}
async function dismiss(page: Page) {
  await activate(page.getByRole("button",{name:"Done"}));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await settled(page);
}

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
  await expanded(page, ".receipt");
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
  await dismiss(page);
  await expect(page.locator(".receipt .after-demo")).toHaveAttribute("href",/apps\.apple\.com\/.*id6780284715$/);
});

test("compare the ace, king and three and verify the selected card and App Store link", async ({ page }) => {
  await openShowcase(page);
  await activate(page.getByRole("link", {name:"Compare cards",exact:true}));
  await expanded(page, ".cards");
  for (const rank of ["Ace", "King", "Three"]) {
    const card = page.getByRole("button", {name:rank + " of spades",exact:true});
    await activate(card);
    await expect(card).toHaveAttribute("aria-pressed","true");
    await expect(page.locator(".deck [aria-pressed=true]")).toHaveCount(1);
    await expect(page.locator(".hand-result b")).toHaveText(rank === "Three" ? "30 points" : "10 points");
    await expect(page.locator(".hand-result span")).toHaveText(rank + " of spades");
  }
  await dismiss(page);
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
      await expanded(page, index===0?".receipt":".cards");
      await expect(page.locator(".cut:not([inert])")).toHaveCount(1);
      await dismiss(page);
      await expect(page.locator(".closing")).toHaveCSS("opacity","1");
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

for(const [hash, selector, beat] of [["#split",".receipt",3],["#hand",".cards",6]] as const){
  test("direct link, full-screen interaction and return to "+hash, async ({page})=>{
    await openShowcase(page,hash);
    const inline=page.locator(".focus "+selector);
    await expect(page).toHaveURL(new RegExp(hash+"$"));
    await expect(inline).toHaveCSS("opacity","1");
    await expect(page.locator(".meter button[aria-current=step]")).toHaveAttribute("data-scene",String(beat));
    const start=await page.evaluate(()=>scrollY);
    const expand=inline.locator(".expand");
    await activate(expand);
    await expanded(page,selector);
    const choice=page.locator(beat===3?".people button:last-child":".deck button:first-child");
    await activate(choice);
    await expect(choice).toHaveAttribute("aria-pressed","true");
    await dismiss(page);
    await expect(expand).toBeFocused();
    await expect(inline).toHaveCSS("opacity","1");
    await expect(choice).toHaveAttribute("aria-pressed","true");
    expect(Math.abs(await page.evaluate(()=>scrollY)-start)).toBeLessThan(2);
  });
}

test("progress follows the scroll position in both directions",async ({page})=>{
  await openShowcase(page);
  const fill=(i:number)=>page.locator(".meter button").nth(i).evaluate(el=>
    new DOMMatrixReadOnly(getComputedStyle(el,"::after").transform).a
  );
  for(const beat of [3,6,2]){
    await scrubTo(page,beat);
    await expect.poll(()=>fill(beat)).toBeGreaterThan(.98);
    await expect.poll(()=>fill(beat+1)).toBeLessThan(.02);
  }
});
