// Page Object for the Login screen (SRS 2.5).
class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.getByLabel("Username");
    this.password = page.getByLabel("Password");
    this.loginButton = page.getByRole("button", { name: "Log in" });
    this.error = page.locator("#err-login");
  }

  async open() {
    await this.page.goto("#/login");
  }

  async login(user, password) {
    await this.username.fill(user);
    await this.password.fill(password);
    await this.loginButton.click();
  }
}

module.exports = { LoginPage };
