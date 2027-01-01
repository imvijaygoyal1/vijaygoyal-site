import { expect, test } from "@playwright/test";

test("each product's release history opens, reads, and never widens the page", async ({ page }) => {
  await page.goto("/");
  for (const [id, name] of [["xbill", "xBill"], ["shady-spade", "The Shady Spade"]] as const) {
    const details = page.locator(".decisions article").filter({has:page.getByText(name, {exact:true})}).locator(".releases");
    await details.scrollIntoViewIfNeeded();
    await details.locator("summary").click();
    const rows = details.locator("li");
    expect(await rows.count()).toBeGreaterThan(3);
    await expect(rows.first()).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, id).toBeLessThanOrEqual(0);
  }
  await expect(page.locator(".decisions article").filter({has:page.getByText("The Shady Spade",{exact:true})}).locator(".releases")).toContainText("rejected (guideline 5.1.2)");
});
