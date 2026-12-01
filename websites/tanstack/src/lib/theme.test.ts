import { afterEach, describe, expect, it } from "vite-plus/test";
import { applyTheme, readTheme, themeInitScript } from "./theme";

function runThemeInitScript() {
  const script = document.createElement("script");
  script.textContent = themeInitScript;
  document.head.appendChild(script);
  script.remove();
}

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onchange: null,
    }),
  });
}

afterEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
});

describe("readTheme", () => {
  it("uses a stored choice over the system preference", () => {
    mockMatchMedia(true);
    localStorage.setItem("theme", "light");
    expect(readTheme()).toBe("light");

    mockMatchMedia(false);
    localStorage.setItem("theme", "dark");
    expect(readTheme()).toBe("dark");
  });

  it("follows the system preference on a first visit", () => {
    localStorage.clear();
    mockMatchMedia(true);
    expect(readTheme()).toBe("dark");
    mockMatchMedia(false);
    expect(readTheme()).toBe("light");
  });
});

describe("themeInitScript", () => {
  it("applies a stored dark theme before React hydrates", () => {
    mockMatchMedia(false);
    localStorage.setItem("theme", "dark");
    document.documentElement.classList.remove("dark");
    runThemeInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("applies a stored light theme over a dark system preference", () => {
    mockMatchMedia(true);
    localStorage.setItem("theme", "light");
    document.documentElement.classList.add("dark");
    runThemeInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("follows the system preference when nothing is stored", () => {
    localStorage.clear();
    mockMatchMedia(true);
    document.documentElement.classList.remove("dark");
    runThemeInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    mockMatchMedia(false);
    runThemeInitScript();
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});

describe("applyTheme", () => {
  it("toggles the document class", () => {
    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    applyTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
