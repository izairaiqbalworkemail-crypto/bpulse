import { defineConfig } from "@playwright/test";

// Evidence only: these tests screenshot the running applications. They are
// not a functional suite and do not assert behaviour beyond "this heading
// rendered", which is what a screenshot needs to be meaningful.
export default defineConfig({
  testDir: ".",
  testMatch: /browser-evidence\.spec\.ts/,
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:5173",
    trace: "off",
    screenshot: "off",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
