// Thành viên B: Trần Minh Chiến (24810106)
// TC-LG-03, REQ-01, REQ-02. Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");

test("TC-LG-03: locked account C05 -> E002", async ({ page }) => {
  await page.goto("#/login");
  await page.getByLabel("Username").fill("customer05");
  await page.getByLabel("Password").fill("MiniBank05");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("#err-login")).toHaveText(
    "E002: Your account is locked. Please contact MiniBank to unlock it."
  );
});
