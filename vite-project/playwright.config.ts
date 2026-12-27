import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:5173",
    // The default pace unit depends on locale and timezone: same on every machine.
    locale: "en-US",
    timezoneId: "UTC",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // External hosts fail instantly. The Google Fonts stylesheet blocks the
    // `load` event, so one hung third party can time out every page.goto().
    // A test that needs an external response stubs it with page.route().
    launchOptions: {
      args: ["--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost"],
    },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    env: {
      VITE_FIREBASE_API_KEY: process.env.VITE_FIREBASE_API_KEY ?? "test-placeholder-key",
      VITE_FIREBASE_AUTH_DOMAIN: process.env.VITE_FIREBASE_AUTH_DOMAIN ?? "test.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: process.env.VITE_FIREBASE_PROJECT_ID ?? "test-project",
      VITE_FIREBASE_STORAGE_BUCKET: process.env.VITE_FIREBASE_STORAGE_BUCKET ?? "test.appspot.com",
      VITE_FIREBASE_MESSAGING_SENDER_ID: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "000000000000",
      VITE_FIREBASE_APP_ID: process.env.VITE_FIREBASE_APP_ID ?? "1:000000000000:web:0000000000000000",
    },
  },
});
