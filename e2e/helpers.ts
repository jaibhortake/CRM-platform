import { execSync } from "node:child_process";
import { expect, type Page } from "@playwright/test";

/** Reset the E2E database to the standard sample data. */
export function reseed() {
  execSync("uv run python -m accountable.cli seed", {
    cwd: "backend",
    env: { ...process.env, ACCOUNTABLE_DB: "../e2e-test.db" },
    stdio: "ignore",
  });
}

/** Fail the test if the browser logs any console error (spec Q1). */
export function watchConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
  page.on("pageerror", (err) => errors.push(err.message));
  return () => expect(errors, errors.join("\n")).toEqual([]);
}

export function money(text: string | null): number {
  const match = (text ?? "").match(/\$([\d.]+)(k|M)?/);
  if (!match) return 0;
  const scale = match[2] === "M" ? 1_000_000 : match[2] === "k" ? 1_000 : 1;
  return Math.round(Number(match[1]) * scale);
}
