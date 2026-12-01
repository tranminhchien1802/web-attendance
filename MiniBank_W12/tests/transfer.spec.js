// Bài 2 (Cả nhóm - Trần Lê Ngọc Thành 24810129)
// TC-TR-01: C01 internal transfer 2,000,000 VND to 0123456789 (REQ-01, REQ-04, REQ-07, REQ-10)
const { test, expect } = require("@playwright/test");

test("TC-TR-01: C01 transfers 2,000,000 VND to 0123456789 -> Receipt", async ({ page }) => {
  // Bước đăng nhập (REQ-01)
  await page.goto("#/login");
  await page.getByLabel("Username").fill("customer01");
  await page.getByLabel("Password").fill("MiniBank01");
  await page.getByRole("button", { name: "Log in" }).click();
  // Expect 1: Đăng nhập thành công vào màn hình Accounts (REQ-01)
  await expect(page.getByRole("heading", { name: "Accounts" })).toBeVisible();

  // Mở màn hình Transfer và nhập thông tin lệnh chuyển (REQ-07)
  await page.getByRole("link", { name: "Transfer" }).click();
  await page.getByLabel("Receiver bank").selectOption("MiniBank");
  await page.getByLabel("Receiver account").fill("0123456789");
  await page.getByLabel("Amount (VND)").fill("2000000");
  await page.getByRole("button", { name: "Continue" }).click();

  // Xác nhận ở màn hình Review và nhập OTP (REQ-10)
  await page.getByRole("button", { name: "Submit" }).click();
  await page.getByLabel("OTP").fill("123456");
  await page.getByRole("button", { name: "Confirm" }).click();

  // Expect 2: Màn hình Receipt hiển thị tiêu đề "Transfer successful" (REQ-10)
  await expect(page.getByRole("heading", { name: "Transfer successful" })).toBeVisible();
  // Expect 3: Số dư mới cập nhật thành 8,000,000 VND (REQ-04)
  await expect(page.locator("#newbal")).toHaveText("8,000,000 VND");
});
