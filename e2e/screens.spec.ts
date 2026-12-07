import { test } from "@playwright/test";
import { reseed } from "./helpers";

// Evidence for the Test stage: the app next to mockup B. Run with SCREENS=1.
test.skip(!process.env.SCREENS, "screenshots only on demand");
test.beforeEach(() => reseed());

for (const [name, path, ready] of [
  ["dashboard", "/", "Sales funnel"],
  ["pipeline", "/pipeline", "Lead"],
  ["health", "/health", "Needs attention, worst first"],
  ["organization", "/organizations", "Atlas Logistics"],
] as const) {
  test(`screenshot ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: 1300, height: 820 });
    await page.goto(path);
    await page.getByText(ready, { exact: true }).first().waitFor();
    if (name === "organization") {
      await page.getByRole("link", { name: "Atlas Logistics" }).click();
      await page.getByLabel("Timeline").waitFor();
    }
    await page.waitForTimeout(2500);
    await page.screenshot({
      path: `${process.env.SCREENS_DIR ?? "docs/changes/mvp/screens"}/app-${name}.png`,
      fullPage: name !== "pipeline",
    });
  });
}
