// Thành viên C: Hồ Phan Quốc Vinh (24810135)
// Page Object for the OTP screen (SRS 2.5, REQ-10).
class OtpPage {
  constructor(page) {
    this.page = page;
    this.otp = page.getByLabel("OTP");
    this.confirmButton = page.getByRole("button", { name: "Confirm" });
    this.error = page.locator("#err-otp");
  }

  async confirm(code) {
    await this.otp.fill(code);
    await this.confirmButton.click();
  }
}

module.exports = { OtpPage };
