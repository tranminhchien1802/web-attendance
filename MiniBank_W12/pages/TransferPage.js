// Thành viên A: Huỳnh Thanh Tân (24810127)
// Page Object for the Transfer screen (SRS 2.5, REQ-07).
class TransferPage {
  constructor(page) {
    this.page = page;
    this.receiverBank = page.getByLabel("Receiver bank");
    this.receiverAccount = page.getByLabel("Receiver account");
    this.amount = page.getByLabel("Amount (VND)");
    this.continueButton = page.getByRole("button", { name: "Continue" });
    this.amountError = page.locator("#err-amt");
  }

  async open() {
    await this.page.getByRole("link", { name: "Transfer" }).click();
  }

  async fill(account, amount, bank = "MiniBank") {
    await this.receiverBank.selectOption(bank);
    await this.receiverAccount.fill(account);
    await this.amount.fill(String(amount));
  }

  async continue() {
    await this.continueButton.click();
  }
}

module.exports = { TransferPage };
