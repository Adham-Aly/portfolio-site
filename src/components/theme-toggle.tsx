"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/icons";

type Theme = "light" | "dark";

const query = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

// The effective theme: an explicit choice on <html>, else the system's.
function getTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia(query).matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onChange);
  };
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts the visit.
  }
  listeners.forEach((listener) => listener());
}

export function ThemeToggle() {
  // null on the server and during hydration, so the markup always matches.
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, () => null);

  return (
    <button
      type="button"
      onClick={() => setTheme(getTheme() === "dark" ? "light" : "dark")}
      aria-label="Dark theme"
      aria-pressed={theme === null ? undefined : theme === "dark"}
      title="Toggle dark theme"
      className="grid size-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground"
    >
      {/* Both icons render; CSS picks one, so the right icon shows before
          hydration too. */}
      <SunIcon size={17} className="theme-icon-dark" />
      <MoonIcon size={17} className="theme-icon-light" />
    </button>
  );
}
