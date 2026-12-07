class LoginPage {
  constructor(page) {
    this.page = page;
    this.accountInput = page.getByLabel("Tên đăng nhập");
    this.passwordInput = page.locator('input[name="password"]');
    this.submitButton = page.getByRole("button", { name: "Đăng nhập", exact: true });
  }

  async goto() {
    await this.page.goto("/login");
    await this.accountInput.waitFor({ state: "visible" });
  }

  async login(account, password) {
    await this.accountInput.fill(account);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}

module.exports = { LoginPage };
