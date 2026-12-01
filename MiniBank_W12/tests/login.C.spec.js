// Thành viên C: Hồ Phan Quốc Vinh (24810135)
// TC-LG-04, REQ-01. Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");

test("TC-LG-04: uppercase username CUSTOMER01 -> Accounts", async ({ page }) => {
  await page.goto("#/login");
  await page.getByLabel("Username").fill("CUSTOMER01");
  await page.getByLabel("Password").fill("MiniBank01");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();
});
