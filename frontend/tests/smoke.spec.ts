import { expect, test, type Page } from "@playwright/test";
import { collectConsoleErrors, formatConsoleErrors, getAdminCredentials } from "./helpers";

test.describe("public smoke", () => {
  test("home loads with main landmark and navigation", async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto("/");

    await expect(page.locator("main#main")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Properties", exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });

  test("properties list loads and shows at least one property link when data exists", async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto("/properties");

    await expect(page.locator("main#main")).toBeVisible();
    await expect(page.getByRole("heading", { name: /find the right property|properties/i, level: 1 })).toBeVisible();

    const propertyLinks = page.locator('a[href^="/properties/"]');
    const count = await propertyLinks.count();
    test.skip(count === 0, "No property listings are available in this environment.");

    await expect(propertyLinks.first()).toBeVisible();
    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });

  test("admin dashboard redirects unauthenticated users to admin login", async ({ page }) => {
    await page.goto("/admin/dashboard");

    await expect(page).toHaveURL(/\/admin\/login\/?$/);
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await expect(page.locator('form input[name="email"]')).toBeVisible();
    await expect(page.locator('form input[name="password"]')).toBeVisible();
  });

  test("account page redirects unauthenticated users to sign in", async ({ page }) => {
    await page.goto("/account");

    await expect(page).toHaveURL(/\/signin\?next=%2Faccount$/);
    await expect(page.getByRole("heading", { name: /sign in to your account/i })).toBeVisible();
  });

  test("account id route redirects unauthenticated users to sign in (owner-only guard)", async ({ page }) => {
    await page.goto("/account/some-other-id");

    await expect(page).toHaveURL(/\/signin\?next=%2Faccount%2Fsome-other-id$/);
    await expect(page.getByRole("heading", { name: /sign in to your account/i })).toBeVisible();
  });

  test("about page loads without placeholder copy", async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto("/about");

    await expect(page.locator("main#main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("body")).not.toContainText("Replace this text");

    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });

  test("legal pages load with policy content", async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: /privacy policy/i })).toBeVisible();
    await expect(page.locator("main#main")).toContainText(/Information we collect/i);

    await page.goto("/terms");
    await expect(page.getByRole("heading", { level: 1, name: /terms of use/i })).toBeVisible();
    await expect(page.locator("main#main")).toContainText(/Using the website/i);

    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });

  test("sign-in page loads and exposes email/password fields", async ({ page }) => {
    const consoleErrors = collectConsoleErrors(page);

    await page.goto("/signin");

    await expect(page.getByRole("heading", { name: /sign in to your account/i })).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /^sign in$/i })).toBeVisible();

    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });

  test("mobile nav drawer opens and page does not overflow horizontally", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const toggle = page.getByRole("button", { name: "Open menu" });
    await expect(toggle).toBeVisible();
    await toggle.click();

    const drawer = page.getByRole("dialog", { name: "Site menu" });
    await expect(drawer).toBeVisible();
    await expect(page.getByRole("button", { name: "Close menu" }).first()).toBeVisible();
    await expect(drawer.getByRole("link", { name: "Properties", exact: true })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(() => {
      const el = document.documentElement;
      return el.scrollWidth > el.clientWidth + 1;
    });
    expect(hasHorizontalOverflow).toBe(false);

    await drawer.getByRole("button", { name: "Close menu" }).first().click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("admin authenticated smoke", () => {
  test("admin can sign in, visit key pages, and sign out", async ({ page }) => {
    const creds = getAdminCredentials();
    test.skip(!creds, "Admin credentials unavailable (set ADMIN_EMAIL and ADMIN_PASSWORD in env or frontend/.env).");

    const consoleErrors = collectConsoleErrors(page);
    await adminLogin(page, creds!.email, creds!.password);

    await expect(page).toHaveURL(/\/admin\/dashboard\/?$/);
    await expect(page.locator("main").first()).toContainText(/dashboard|welcome back|total listings/i);

    await page.goto("/admin/deployment");
    await expect(page).toHaveURL(/\/admin\/deployment\/?$/);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/admin\/users\/?$/);
    await expect(page.locator("main").first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const signOutButton = page.getByRole("button", { name: /sign out/i });
    await expect(signOutButton).toBeVisible();
    await signOutButton.click();

    await expect(page).toHaveURL(/\/admin\/login\/?$/);
    await expect(page.locator('form input[name="email"]')).toBeVisible();

    // Confirm the session is actually gone.
    await page.goto("/admin/dashboard");
    await expect(page).toHaveURL(/\/admin\/login\/?$/);

    expect(formatConsoleErrors(consoleErrors)).toBe("");
  });
});

async function adminLogin(page: Page, email: string, password: string) {
  await page.goto("/admin/login");
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("button", { name: /sign in to console/i }).click();
  await page.waitForURL(/\/admin\/dashboard\/?$/, { timeout: 15_000 });
}
