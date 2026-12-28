import { defineConfig, devices } from "@playwright/test";

const port = 33602;

// The tests run against the dev server, because one of them imports the source modules in the page.
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: {
    command: `pnpm exec vite --port ${port} --strictPort`,
    port,
    reuseExistingServer: true,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
    { name: "ipad", use: { ...devices["iPad Pro 11"] } },
  ],
});
