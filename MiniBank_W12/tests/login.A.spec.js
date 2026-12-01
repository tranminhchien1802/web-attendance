// Thành viên A: Huỳnh Thanh Tân (24810127)
// TC-LG-02, REQ-01. Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");

test("TC-LG-02: wrong password case -> E001", async ({ page }) => {
  await page.goto("#/login");
  await page.getByLabel("Username").fill("customer01");
  await page.getByLabel("Password").fill("minibank01");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.locator("#err-login")).toHaveText(
    "E001: Incorrect username or password."
  );
});
