import { expect, test } from "@playwright/test";
import { reseed } from "./helpers";

test.beforeEach(() => reseed());

test("health page answers both questions within one click of the dashboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Health", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pipeline health" })).toBeVisible();
  await expect(page.getByTestId("verdict")).toHaveText(/Too pessimistic|Too optimistic|About right|Not enough data/);
  for (const stage of ["Lead", "Qualified", "Proposal", "Negotiation"]) {
    await expect(page.getByLabel(`${stage} calibration`)).toBeVisible();
  }
  const firstRow = page.getByRole("row").nth(1);
  await expect(firstRow.getByLabel("Health flags")).toContainText(/(Overdue|Quiet|Stuck) \d+ days/);
});

test("risky deals carry the same flags on the pipeline board", async ({ page }) => {
  await page.goto("/health");
  const title = (await page.getByRole("row").nth(1).getByRole("link").textContent())!;
  await page.goto("/pipeline");
  const card = page.locator(".deal-card", { hasText: title }).first();
  await expect(card.getByLabel("Health flags")).toBeVisible();
});
