// Thành viên A: Huỳnh Thanh Tân (24810127)
// TC-TR-01 with Page Objects (REQ-10, REQ-04). Data: SRS Appendix B.
const { test, expect } = require("@playwright/test");
const { LoginPage } = require("../pages/LoginPage");
const { TransferPage } = require("../pages/TransferPage");
const { ReviewPage } = require("../pages/ReviewPage");
const { OtpPage } = require("../pages/OtpPage");
const { ReceiptPage } = require("../pages/ReceiptPage");

test.beforeEach(async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login("customer01", "MiniBank01");
});

test("TC-TR-01: C01 transfers 2,000,000 VND to 0123456789 -> Receipt", async ({ page }) => {
  const transferPage = new TransferPage(page);
  const reviewPage = new ReviewPage(page);
  const otpPage = new OtpPage(page);
  const receiptPage = new ReceiptPage(page);

  await transferPage.open();
  await transferPage.fill("0123456789", "2000000", "MiniBank");
  await transferPage.continue();
  await reviewPage.submit();
  await otpPage.confirm("123456");

  await expect(receiptPage.heading).toBeVisible();
  await expect(receiptPage.newBalance).toHaveText("8,000,000 VND");
});
