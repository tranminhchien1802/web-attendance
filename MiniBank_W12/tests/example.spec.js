// Model test (slide "Anatomy of a Playwright test"): TC-LG-01, REQ-01. Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");

test("TC-LG-01: C01 logs in -> Accounts", async ({ page }) => {
  await page.goto("#/login");
  await page.getByLabel("Username").fill("customer01");
  await page.getByLabel("Password").fill("MiniBank01");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();
});
