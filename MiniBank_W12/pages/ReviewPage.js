// Thành viên B: Trần Minh Chiến (24810106)
// Page Object for the Review screen (SRS 2.5, REQ-07, REQ-11).
class ReviewPage {
  constructor(page) {
    this.page = page;
    this.submitButton = page.getByRole("button", { name: "Submit" });
    this.cancelButton = page.getByRole("button", { name: "Cancel" });
  }

  async submit() {
    await this.submitButton.click();
  }

  async cancel() {
    await this.cancelButton.click();
  }
}

module.exports = { ReviewPage };
