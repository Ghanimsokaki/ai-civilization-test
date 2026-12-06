import { test, expect } from "@playwright/test";
test("world overview and demo council work", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A new world. A shared future." }),
  ).toBeVisible();
  const composer = page.getByRole("textbox", { name: "Message the council" });
  await composer.pressSequentially("Let us build a garden.", { delay: 25 });
  await expect(composer).toHaveValue("Let us build a garden.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(
    page.getByText("Let us build a garden.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Offline demo · scripted response", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Let us build a garden.", { exact: true }),
  ).toBeVisible();
});
test("citizens, simulation and settings", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add citizen", exact: true }).click();
  await page.getByLabel("Citizen’s name").fill("Orion");
  await page.getByRole("button", { name: "Welcome to New Eden" }).click();
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "Citizens", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Orion", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByRole("button", { name: "Start simulation" }).click();
  await expect(
    page.locator(".sandbox-day").filter({ hasText: "Day 2" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause world" }).click();
  await page.getByRole("button", { name: "World settings" }).click();
  await page.getByLabel("World name", { exact: true }).fill("Green Haven");
  await page.reload();
  await expect(page.locator(".breadcrumb")).toContainText("Green Haven");
});
test("mobile layout fits viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page
    .getByRole("button", { name: "The council", exact: false })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Every voice shapes the world." }),
  ).toBeVisible();
});
test("API validates missing key and malformed JSON", async ({ request }) => {
  const state = await request.get("/api/chat");
  expect(await state.json()).toHaveProperty("configured");
  const missing = await request.post("/api/chat", { data: {} });
  expect(missing.status()).toBe(401);
  const bad = await request.post("/api/chat", {
    data: Buffer.from("{"),
    headers: { "content-type": "application/json" },
  });
  expect(bad.status()).toBe(400);
});
