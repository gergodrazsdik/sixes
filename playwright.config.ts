// SPDX-License-Identifier: GPL-3.0-or-later
import { defineConfig, devices } from "@playwright/test";

const port = 4173;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    // The browser smoke tests (`just e2e`, and the app workflow), at the phone layout the design
    // starts from; tests that need another layout set their own viewport.
    {
      name: "chromium",
      testIgnore: /screens\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
    },
    // Screenshots at the mockups' viewports into artifacts/screens/ (`just screens`); not a test.
    { name: "screens", testMatch: /screens\.spec\.ts/ },
  ],
  // The production build, served by `vite preview` with the Static Web App's headers (vite.config.ts).
  webServer: {
    command: `pnpm run build && pnpm run preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
