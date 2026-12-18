import { expect, test } from "@playwright/test";

test.describe("security boundaries", () => {
  test("unauthenticated account export and deletion requests are rejected", async ({ request }) => {
    const exportResponse = await request.get("/api/account/export");
    expect(exportResponse.status()).toBe(401);

    const deleteResponse = await request.post("/api/account/delete-request", {
      data: { note: "should be rejected" },
    });
    expect(deleteResponse.status()).toBe(401);
  });

  test("cross-site state changes are rejected", async ({ request }) => {
    const response = await request.post("/api/account/delete-request", {
      headers: { Origin: "https://evil.example" },
      data: { note: "cross-site request" },
    });
    expect(response.status()).toBe(403);
    expect(await response.text()).toContain("Forbidden");
  });

  test("signup requires explicit privacy consent", async ({ request }) => {
    const response = await request.post("/api/auth/signup", {
      data: {
        name: "Consent Test",
        email: `no-consent-${Date.now()}@example.com`,
        password: "testpass1",
        confirmPassword: "testpass1",
      },
    });
    expect(response.status()).toBe(422);
    const body = await response.json();
    expect(body.ok).toBe(false);
    expect(body.errors.consent).toMatch(/privacy policy/i);
  });

  test("admin-only pages redirect unauthenticated visitors", async ({ page }) => {
    for (const path of ["/admin/dashboard", "/admin/privacy", "/admin/audit"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login\/?$/);
    }
  });
});
