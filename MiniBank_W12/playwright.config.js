// Playwright settings for MiniBank (Week 12).
const { defineConfig } = require("@playwright/test");
const path = require("path");
const { pathToFileURL } = require("url");

module.exports = defineConfig({
  testDir: "./tests",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: pathToFileURL(path.join(__dirname, "MiniBank.html")).href,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
});
