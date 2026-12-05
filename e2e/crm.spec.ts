import { expect, test } from "@playwright/test";
import { reseed, watchConsole } from "./helpers";

test.beforeEach(() => reseed());

test("every page loads without console errors", async ({ page }) => {
  const noErrors = watchConsole(page);
  for (const [path, heading] of [
    ["/", "Dashboard"],
    ["/pipeline", "Pipeline"],
    ["/deals", "Deals"],
    ["/contacts", "Contacts"],
    ["/organizations", "Organizations"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  await page.getByRole("link", { name: "Atlas Logistics" }).click();
  await expect(page.getByRole("heading", { name: "Atlas Logistics" })).toBeVisible();
  noErrors();
});

test("dashboard shows the numbers a salesperson needs", async ({ page }) => {
  await page.goto("/");
  for (const label of [
    "Open pipeline",
    "Weighted forecast",
    "Won this month",
    "Open deals",
    "Sales funnel",
    "Next follow-ups",
    "Recent activity",
  ]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByLabel("Sales funnel").getByText("Negotiation")).toBeVisible();
  // The revenue chart must actually draw its bars (a bug the Test stage caught).
  await expect(page.locator(".recharts-bar-rectangle path").first()).toBeVisible();
});

test("search contacts and open a contact with a timeline", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByLabel("Search contacts").fill("Ortiz");
  await expect(page.getByText(/total · page/)).toContainText("2 total");
  await page.getByRole("link", { name: "Dana Ortiz" }).click();
  await expect(page.getByLabel("Timeline").locator("li").first()).toBeVisible();
});

test("organization: required field error, add, edit and delete keeps contacts", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/organizations");
  await page.getByRole("button", { name: "New organization" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".field.invalid")).toContainText("Name");

  await page.getByLabel("Name").fill("Zenith Labs");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Search organizations").fill("Zenith");
  await page.getByRole("button", { name: "Edit Zenith Labs" }).click();
  await page.getByLabel("Industry").fill("Research");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("cell", { name: "Research" })).toBeVisible();

  await page.getByLabel("Search organizations").fill("Atlas");
  await page.getByRole("button", { name: "Delete Atlas Logistics" }).click();
  await expect(page.getByText("No organizations found.")).toBeVisible();
  await page.goto("/contacts");
  await page.getByLabel("Search contacts").fill("Dana");
  await expect(page.getByRole("row").filter({ hasText: "Dana Ortiz" })).toContainText("No organization");
});

test("contact must have an organization", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  await page.getByLabel("First name").fill("Nia");
  await page.getByLabel("Last name").fill("Park");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".field.invalid")).toContainText("Organization");
  await page.getByLabel("Organization").selectOption({ label: "Cedar Bank" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("log an activity on an organization and see it on its combined timeline", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Juniper Health" }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await page.getByRole("dialog").getByLabel("Contact").selectOption({ index: 1 });
  await page.getByLabel("Summary").fill("Quarterly check-in call");
  await page.getByRole("button", { name: "Log", exact: true }).click();
  await expect(page.getByLabel("Timeline")).toContainText("Quarterly check-in call");
});
