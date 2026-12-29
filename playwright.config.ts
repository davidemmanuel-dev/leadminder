import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "off",
    screenshot: "only-on-failure",
    // The first-time tour would cover every new account's Today. tour.spec.ts turns it back on.
    storageState: { cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: "lm-tour-off", value: "1" }, { name: "lm-cookie-notice", value: "seen" }] }] },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /guards\.spec\.ts/ },
    // Firefox and Safari's engine: set ALL_BROWSERS=1 after `npx playwright install firefox webkit`.
    ...(process.env.ALL_BROWSERS
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "safari", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
  webServer: {
    // Tests run against a production build: run `npm run build` first.
    command: `npx next start --port ${PORT}`,
    url: baseURL,
    // Switches the sign-in lockout on (lib/auth/lockout.ts); not a real secret.
    env: { LOGIN_GUARD_SECRET: "browser-tests-only" },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
