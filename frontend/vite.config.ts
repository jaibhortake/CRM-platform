/// <reference types="vitest" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const backend = process.env.ACCOUNTABLE_API ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: { port: Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173), proxy: { "/api": backend } },
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: { include: ["src/core/format.ts", "src/core/api.ts"], thresholds: { lines: 90, branches: 85 } },
  },
});
