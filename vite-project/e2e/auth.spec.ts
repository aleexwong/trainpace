import { test, expect } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

test.describe("Sign Up", () => {
  test("should display the registration form", async ({ page }) => {
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    await expect(registerPage.heading).toBeVisible();
    await expect(registerPage.nameInput).toBeVisible();
    await expect(registerPage.emailInput).toBeVisible();
    await expect(registerPage.passwordInput).toBeVisible();
    await expect(registerPage.submitButton).toBeVisible();
    await expect(registerPage.submitButton).toBeEnabled();
  });

  test("should show the Google sign-up option", async ({ page }) => {
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    await expect(registerPage.googleButton).toBeVisible();
    await expect(registerPage.googleButton).toBeEnabled();
  });

  test("should validate required fields on submit", async ({ page }) => {
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    await registerPage.submitButton.click();

    // Zod validation should show error messages for empty fields
    await expect(page.getByText("Name is required")).toBeVisible();
  });

  test("should validate email format", async ({ page }) => {
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    // Use a value the browser type="email" might accept but Zod rejects
    await registerPage.nameInput.fill("Test User");
    await registerPage.emailInput.fill("not-an-email");
    await registerPage.passwordInput.fill("password123");
    await registerPage.submitButton.click();

    // The form should not navigate away - either shows error or stays on page
    await expect(registerPage.submitButton).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test("should validate password minimum length", async ({ page }) => {
    const registerPage = new RegisterPage(page);
    await registerPage.goto();

    await registerPage.register("Test User", "test@example.com", "short");

    await expect(
      page.getByText("Password must be at least 12 characters")
    ).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test("should navigate to login page from register link", async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.registerLink).toBeVisible();
    await loginPage.registerLink.click();

    await expect(page).toHaveURL(/\/register/);
    await expect(
      page.getByRole("heading", { name: "Create an Account" })
    ).toBeVisible();
  });
});

test.describe("Log In", () => {
  test("should display the login form", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.heading).toBeVisible();
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.submitButton).toBeEnabled();
    await expect(loginPage.submitButton).toHaveText("Sign in with Email");
  });

  test("should show Google login option", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.googleButton).toBeVisible();
    await expect(loginPage.googleButton).toBeEnabled();
  });

  test("should show error on invalid credentials", async ({ page }) => {
    await page.route(/^https:\/\/identitytoolkit\.googleapis\.com\//, (route) =>
      route.fulfill({
        status: 400,
        json: { error: { code: 400, message: "INVALID_LOGIN_CREDENTIALS" } },
      })
    );
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login("wrong@example.com", "wrongpassword");

    await expect(loginPage.errorMessage).toHaveText(/Invalid email or password/);
    await expect(page).toHaveURL(/\/login/);
  });

  test("should have a forgot password link", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.forgotPasswordLink).toBeVisible();
    await loginPage.forgotPasswordLink.click();

    await expect(page).toHaveURL(/\/reset-password/);
  });

  test("should have a register link", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.registerLink).toBeVisible();
    await expect(loginPage.registerLink).toHaveAttribute("href", "/register");
  });
});

test.describe("Log Out", () => {
  test("should redirect to login after visiting logout page", async ({
    page,
  }) => {
    await page.goto("/logout");

    // The logout page calls signOut and navigates to /login
    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
  });

  test("should show login form after logout redirect", async ({ page }) => {
    await page.goto("/logout");

    await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    await expect(
      page.getByRole("heading", { name: "Welcome back" })
    ).toBeVisible();
    await expect(page.getByTestId("login-submit")).toBeVisible();
  });
});

test.describe("Reset Password", () => {
  const NEUTRAL = "If an account uses this email, we sent a reset link.";

  for (const [account, response] of [
    ["an existing account", { status: 200, json: { email: "runner@example.test" } }],
    ["an unknown email", { status: 400, json: { error: { code: 400, message: "EMAIL_NOT_FOUND" } } }],
  ] as const) {
    test(`should show the same confirmation for ${account}`, async ({ page }) => {
      await page.route(/^https:\/\/identitytoolkit\.googleapis\.com\//, (route) =>
        route.fulfill(response)
      );
      await page.goto("/reset-password");

      await page.getByLabel("Email").fill("runner@example.test");
      await page.getByRole("button", { name: "Send reset link" }).click();

      await expect(page.getByRole("status").filter({ hasText: NEUTRAL })).toBeVisible();
    });
  }

  test("should keep the return path on the way back to sign in", async ({ page }) => {
    await page.goto("/reset-password?returnTo=%2Fcalculator");

    await expect(page.getByRole("link", { name: "Back to sign in" })).toHaveAttribute(
      "href",
      "/login?returnTo=%2Fcalculator"
    );
  });
});
