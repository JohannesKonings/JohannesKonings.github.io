import { expect, test, type Page } from "@playwright/test";

function themeToggle(page: Page) {
  return page.getByRole("button", { name: /Switch to (dark|light) mode/ });
}

async function isDark(page: Page) {
  return page.evaluate(() => document.documentElement.classList.contains("dark"));
}

async function recordClassAtDocumentLoad(page: Page) {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as Window & { __themeDarkAtDCL?: boolean }).__themeDarkAtDCL =
        document.documentElement.classList.contains("dark");
    });
  });
}

test.describe("theme persistence", () => {
  test("keeps the chosen theme across navigation and reload", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/", { waitUntil: "networkidle" });

    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to dark mode");
    expect(await isDark(page)).toBe(false);

    await themeToggle(page).click();
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to light mode");
    expect(await isDark(page)).toBe(true);

    await page.getByRole("link", { name: "Blog", exact: true }).click();
    await expect(page).toHaveURL(/\/blog$/);
    expect(await isDark(page)).toBe(true);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to light mode");

    await page.reload();
    expect(await isDark(page)).toBe(true);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to light mode");

    await themeToggle(page).click();
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to dark mode");
    await page.reload();
    expect(await isDark(page)).toBe(false);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to dark mode");
  });

  test("first visit follows a dark system preference with no light flash", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await recordClassAtDocumentLoad(page);
    await page.addInitScript(() => localStorage.removeItem("theme"));
    await page.goto("/", { waitUntil: "networkidle" });

    expect(
      await page.evaluate(
        () => (window as Window & { __themeDarkAtDCL?: boolean }).__themeDarkAtDCL,
      ),
    ).toBe(true);
    expect(await isDark(page)).toBe(true);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to light mode");
  });

  test("first visit follows a light system preference", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await recordClassAtDocumentLoad(page);
    await page.addInitScript(() => localStorage.removeItem("theme"));
    await page.goto("/", { waitUntil: "networkidle" });

    expect(
      await page.evaluate(
        () => (window as Window & { __themeDarkAtDCL?: boolean }).__themeDarkAtDCL,
      ),
    ).toBe(false);
    expect(await isDark(page)).toBe(false);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to dark mode");
  });

  test("stored theme wins over the system preference before hydration", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await recordClassAtDocumentLoad(page);
    await page.addInitScript(() => localStorage.setItem("theme", "dark"));
    await page.goto("/", { waitUntil: "networkidle" });

    expect(
      await page.evaluate(
        () => (window as Window & { __themeDarkAtDCL?: boolean }).__themeDarkAtDCL,
      ),
    ).toBe(true);
    expect(await isDark(page)).toBe(true);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to light mode");
  });

  test("stored light theme wins over a dark system preference", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await recordClassAtDocumentLoad(page);
    await page.addInitScript(() => localStorage.setItem("theme", "light"));
    await page.goto("/", { waitUntil: "networkidle" });

    expect(
      await page.evaluate(
        () => (window as Window & { __themeDarkAtDCL?: boolean }).__themeDarkAtDCL,
      ),
    ).toBe(false);
    expect(await isDark(page)).toBe(false);
    await expect(themeToggle(page)).toHaveAttribute("aria-label", "Switch to dark mode");
  });
});
