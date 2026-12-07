const { test, expect } = require("@playwright/test");
const { LoginPage } = require("./pages/LoginPage");

test.describe("Authentication", () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.status === "passed") {
      await page.screenshot({
        path: testInfo.outputPath("passed.png"),
        fullPage: true,
      });
    }
  });

  test("TC-AUTH-001 student can sign in", async ({ page }) => {
    await loginPage.login("student@hcmute.edu.vn", "123456");

    await expect(page).toHaveURL(/\/student\/Index$/, { timeout: 15000 });
  });

  test("TC-AUTH-002 lecturer can sign in", async ({ page }) => {
    await loginPage.login("teacher@hcmute.edu.vn", "123456");

    await expect(page).toHaveURL(/\/teacher\/Index$/, { timeout: 15000 });
  });

  test("TC-AUTH-003 admin can sign in", async ({ page }) => {
    await loginPage.login("admin@hcmute.edu.vn", "123456");

    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15000 });
  });

  test("TC-AUTH-004 invalid account shows an error", async ({ page }) => {
    const loginUrl = page.url();

    await loginPage.login("notexist@hcmute.edu.vn", "123456");

    await expect(page).toHaveURL(loginUrl);
    await expect(page.getByText("Email/Mã số hoặc mật khẩu không chính xác.")).toBeVisible();
    await expect(page.getByLabel("Tên đăng nhập")).toHaveValue("notexist@hcmute.edu.vn");
  });

  test("TC-AUTH-005 invalid password shows an error", async ({ page }) => {
    const loginUrl = page.url();

    await loginPage.login("student@hcmute.edu.vn", "wrongpassword123");

    await expect(page).toHaveURL(loginUrl);
    await expect(page.getByText("Email/Mã số hoặc mật khẩu không chính xác.")).toBeVisible();
    await expect(page.getByLabel("Tên đăng nhập")).toHaveValue("student@hcmute.edu.vn");
  });
});
