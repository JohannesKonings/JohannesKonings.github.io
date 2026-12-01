export type Theme = "light" | "dark";

export const themeStorageKey = "theme";

/**
 * Runs before first paint. Must stay in sync with `readTheme`:
 * a stored "light" or "dark" wins, otherwise the system preference is used.
 */
export const themeInitScript = `(function(){try{var stored=localStorage.getItem(${JSON.stringify(themeStorageKey)});var prefersDark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var dark=stored==="dark"||(!stored&&prefersDark);document.documentElement.classList.toggle("dark",dark);}catch(e){}})();`;

export function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === "dark" || stored === "light") return stored;
  } catch {
    // Storage can throw in private mode; fall through to the system preference.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

const themeListeners = new Set<() => void>();

export function subscribeToTheme(callback: () => void): () => void {
  themeListeners.add(callback);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => {
    themeListeners.delete(callback);
    observer.disconnect();
  };
}

export function notifyThemeListeners() {
  for (const listener of themeListeners) listener();
}

/** Apply a theme to the document and notify subscribers even when the class is unchanged. */
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  notifyThemeListeners();
}
