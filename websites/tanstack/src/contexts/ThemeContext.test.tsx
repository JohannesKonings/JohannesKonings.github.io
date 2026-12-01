import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vite-plus/test";
import { ThemeProvider, useTheme } from "./ThemeContext";

function ThemeProbe() {
  const { theme, setTheme } = useTheme();
  return (
    <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      {theme}
    </button>
  );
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
});

describe("ThemeProvider", () => {
  it("restores a stored dark theme when hydration cleared the document class", async () => {
    mockMatchMedia(false);
    localStorage.setItem("theme", "dark");
    document.documentElement.classList.remove("dark");

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("dark"));
  });

  it("restores a stored light theme over a dark system preference", async () => {
    mockMatchMedia(true);
    localStorage.setItem("theme", "light");
    document.documentElement.classList.add("dark");

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("light"));
  });

  it("follows the system preference on a first visit", async () => {
    localStorage.clear();
    mockMatchMedia(true);
    document.documentElement.className = "";

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("dark"));
  });

  it("keeps the chosen theme after toggling", async () => {
    mockMatchMedia(false);
    localStorage.clear();
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );

    await user.click(screen.getByRole("button"));
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await waitFor(() => expect(screen.getByRole("button")).toHaveTextContent("dark"));

    await user.click(screen.getByRole("button"));
    expect(localStorage.getItem("theme")).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
