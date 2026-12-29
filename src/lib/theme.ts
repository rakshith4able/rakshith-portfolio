"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type Theme = "dark" | "light";

const EVENT = "themechange";
const current = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useTheme() {
  return useSyncExternalStore(subscribe, current, (): Theme => "dark");
}

export function setTheme(theme: Theme) {
  const apply = () =>
    flushSync(() => {
      document.documentElement.dataset.theme = theme;
      window.dispatchEvent(new Event(EVENT));
    });
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Storage can be blocked. The choice then lasts for this visit only.
  }
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !calm) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}
