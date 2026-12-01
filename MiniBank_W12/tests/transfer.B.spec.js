// Thành viên B: Trần Minh Chiến (24810106)
// TC-TR-02 with Page Objects: cancel on Review -> Accounts (REQ-11). Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");
const { LoginPage } = require("../pages/LoginPage");
const { TransferPage } = require("../pages/TransferPage");
const { ReviewPage } = require("../pages/ReviewPage");

test.beforeEach(async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login("customer01", "MiniBank01");
});

test("TC-TR-02: C01 cancels transfer on Review -> Accounts", async ({ page }) => {
  const transferPage = new TransferPage(page);
  const reviewPage = new ReviewPage(page);

  await transferPage.open();
  await transferPage.fill("0123456789", "2000000", "MiniBank");
  await transferPage.continue();
  await reviewPage.cancel();

  await expect(page.getByText("The transfer has been cancelled.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();
});
