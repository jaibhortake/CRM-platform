import { defineConfig } from "@playwright/test";

// E2E runs on its own ports and a throwaway database (plan risk 1).
const API_PORT = 8100;
const WEB_PORT = 5180;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: { viewport: { width: 1600, height: 1000 }, baseURL: `http://127.0.0.1:${WEB_PORT}`, trace: "retain-on-failure" },
  webServer: [
    {
      command: `cd backend && uv run python -m accountable.cli empty && uv run uvicorn accountable.main:app --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: "../e2e-test.db" },
      reuseExistingServer: false,
    },
    {
      command: `npm --prefix frontend run dev -- --host 127.0.0.1 --strictPort`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: { ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`, ACCOUNTABLE_WEB_PORT: String(WEB_PORT) },
      reuseExistingServer: false,
    },
  ],
});
