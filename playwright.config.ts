import { defineConfig } from "@playwright/test";
const port = Number(process.env.PW_PORT || 3000);
const baseURL = "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 80000,
  expect: { timeout: 18000 },
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    channel:
      process.env.PW_CHANNEL ||
      (process.platform === "win32" ? "chrome" : "chromium"),
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "corepack pnpm demo --port " + port,
    url: baseURL + "/gallery",
    reuseExistingServer: true,
    timeout: 100000,
  },
  reporter: "list",
});
