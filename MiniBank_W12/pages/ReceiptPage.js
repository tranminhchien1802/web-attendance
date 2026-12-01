// Thành viên C: Hồ Phan Quốc Vinh (24810135)
// Page Object for the Receipt screen (SRS 2.5, REQ-10, REQ-04).
class ReceiptPage {
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole("heading", { name: "Transfer successful" });
    this.newBalance = page.locator("#newbal");
  }
}

module.exports = { ReceiptPage };
