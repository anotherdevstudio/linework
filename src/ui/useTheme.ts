import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

// index.html reads the same key before the first paint.
const KEY = "linework:theme";
const BAR_COLOUR: Record<Theme, string> = { light: "#f7f3ea", dark: "#1d2027" };

const systemIsDark = matchMedia("(prefers-color-scheme: dark)");
const systemTheme = (): Theme => (systemIsDark.matches ? "dark" : "light");
const listeners = new Set<() => void>();

function saved(): Theme | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** The theme picked by hand. Null follows the system. */
let picked = saved();
const theme = (): Theme => picked ?? systemTheme();

function apply() {
  // Every colour in tokens.css follows `color-scheme`.
  document.documentElement.style.colorScheme = picked ?? "";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", BAR_COLOUR[theme()]);
  for (const listener of listeners) listener();
}
systemIsDark.addEventListener("change", apply);
apply();

/** Switches the theme. Picking the system's own theme follows the system again. */
export function toggleTheme() {
  const next = theme() === "dark" ? "light" : "dark";
  picked = next === systemTheme() ? null : next;
  try {
    if (picked) localStorage.setItem(KEY, picked);
    else localStorage.removeItem(KEY);
  } catch {
    // Kept for this visit only.
  }
  apply();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useTheme = () => useSyncExternalStore(subscribe, theme);
