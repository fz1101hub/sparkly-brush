import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/a11y",
  outputDir: "artifacts/playwright/test-results",
  globalSetup: "./e2e/warm-up.ts",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 120_000,
  reporter: [
    ["list"],
    ["html", { outputFolder: "artifacts/playwright/report", open: "never" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:8086",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    colorScheme: "light",
    ...devices["Desktop Chrome"],
    locale: "it-IT",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "EXPO_NO_TELEMETRY=1 pnpm exec expo start --web --port 8086",
    url: "http://127.0.0.1:8086",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
