// Thành viên A: Huỳnh Thanh Tân (24810127)
// Data-driven test for Amount field (REQ-07, REQ-05). Data: SRS Appendix A, B.
const { test, expect } = require("@playwright/test");
const { LoginPage } = require("../pages/LoginPage");
const { TransferPage } = require("../pages/TransferPage");

const cases = [
  { amount: "", expected: "E101: Please enter a valid amount.", label: "Rỗng (EP)" },
  { amount: "abc", expected: "E101: Please enter a valid amount.", label: "Ký tự chữ (EP)" },
  { amount: "0", expected: "E101: Please enter a valid amount.", label: "Biên dưới 0 (BVA)" },
  { amount: "10000001", expected: "E103: Insufficient balance.", label: "Biên trên số dư 10,000,001 (BVA)" },
  { amount: "50000001", expected: "E102: Amount exceeds the daily limit.", label: "Biên trên hạn mức 50,000,001 (BVA)" },
];

for (const c of cases) {
  test(`Amount "${c.amount}" (${c.label}) -> ${c.expected}`, async ({ page }) => {
    const loginPage = new LoginPage(page);
    const transferPage = new TransferPage(page);

    await loginPage.open();
    await loginPage.login("customer01", "MiniBank01");
    await transferPage.open();
    await transferPage.fill("0123456789", c.amount, "MiniBank");
    await transferPage.continue();

    await expect(transferPage.amountError).toHaveText(c.expected);
  });
}
