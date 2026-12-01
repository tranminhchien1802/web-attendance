// Thành viên C: Hồ Phan Quốc Vinh (24810135)
// TC-TR-03 with Page Objects: wrong OTP 000000 -> E107 (REQ-10, Appendix A).
const { test, expect } = require("@playwright/test");
const { LoginPage } = require("../pages/LoginPage");
const { TransferPage } = require("../pages/TransferPage");
const { ReviewPage } = require("../pages/ReviewPage");
const { OtpPage } = require("../pages/OtpPage");

test.beforeEach(async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login("customer01", "MiniBank01");
});

test("TC-TR-03: C01 enters wrong OTP 000000 -> E107 (2 attempts left)", async ({ page }) => {
  const transferPage = new TransferPage(page);
  const reviewPage = new ReviewPage(page);
  const otpPage = new OtpPage(page);

  await transferPage.open();
  await transferPage.fill("0123456789", "2000000", "MiniBank");
  await transferPage.continue();
  await reviewPage.submit();
  await otpPage.confirm("000000");

  await expect(otpPage.error).toHaveText(
    "E107: Incorrect OTP. You have 2 attempt(s) left."
  );
});
