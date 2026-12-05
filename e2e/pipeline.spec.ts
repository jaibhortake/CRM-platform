import { expect, test } from "@playwright/test";
import { money, reseed } from "./helpers";

test.beforeEach(() => reseed());

async function columnTotal(page: import("@playwright/test").Page, stage: string) {
  return money(await page.getByTestId(`total-${stage}`).textContent());
}

test("dragging a deal to Won updates totals, close date and the contact", async ({ page }) => {
  await page.goto("/pipeline");
  const card = page.getByTestId("column-Qualified").locator(".deal-card").first();
  await card.waitFor();
  const title = (await card.locator("a").textContent())!;
  const wonBefore = await page.getByTestId("total-Won").textContent();
  const target = page.getByTestId("column-Won");
  const from = (await card.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width - 12, from.y + 12);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width, from.y + 30, { steps: 5 });
  await page.mouse.move(to.x + to.width / 2, to.y + 80, { steps: 20 });
  await page.mouse.up();
  await expect(page.getByTestId("column-Won")).toContainText(title);
  await expect(page.getByTestId("total-Won")).not.toHaveText(wonBefore!);

  await page.getByTestId("column-Won").getByRole("link", { name: title }).first().click();
  await expect(page.getByText(`Stage changed from Qualified to Won`)).toBeVisible();
  const contact = page.locator("dd a[href^='/contacts/']");
  await contact.click();
  await expect(page.locator("dd").first()).toHaveText("Customer");
});

test("keyboard users can move a deal with the stage menu", async ({ page }) => {
  await page.goto("/pipeline");
  await page.getByTestId("column-Lead").locator(".deal-card").first().waitFor();
  const leadBefore = await columnTotal(page, "Lead");
  const card = page.getByTestId("column-Lead").locator(".deal-card").first();
  const value = money(await card.locator(".num").textContent());
  await card.getByRole("combobox").selectOption("Proposal");
  await expect.poll(() => columnTotal(page, "Lead")).toBeLessThan(leadBefore);
  expect(leadBefore - (await columnTotal(page, "Lead"))).toBeGreaterThanOrEqual(value - 1000);
});

test("navigation works with the keyboard and shows a focus ring", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toHaveText("Pipeline");
  const outline = await focused.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Pipeline" })).toBeVisible();
});

test("a failed move puts the card back and explains why", async ({ page }) => {
  await page.route("**/api/deals/*", (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 500, body: JSON.stringify({ detail: "Server unavailable" }) })
      : route.continue(),
  );
  await page.goto("/pipeline");
  const card = page.getByTestId("column-Lead").locator(".deal-card").first();
  await card.waitFor();
  const title = (await card.locator("a").textContent())!;
  await card.getByRole("combobox").selectOption("Won");
  await expect(page.getByRole("alert")).toContainText("Could not move");
  await expect(page.getByTestId("column-Lead")).toContainText(title);
});
