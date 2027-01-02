"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  THEME_STORAGE_KEY,
  isThemePreference,
  resolveTheme,
  type ThemePreference,
} from "@/lib/theme";

const listeners = new Set<() => void>();

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch (error) {
    // Storage blocked: the inline theme script already follows the system setting.
    console.warn("Pilihan tema tidak bisa dibaca dari penyimpanan browser.", error);
    return "system";
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * The device's theme choice and a setter. Setting it stores the choice and repaints at once; the
 * inline script in <head> picks it up on the next load. Returns false when it could not be saved.
 */
export function useThemePreference(): [ThemePreference, (next: ThemePreference) => boolean] {
  const preference = useSyncExternalStore(subscribe, readPreference, () => "system" as const);

  const setPreference = useCallback((next: ThemePreference) => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = resolveTheme(next, systemDark);
    let saved = true;
    try {
      if (next === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
      else window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (error) {
      console.warn("Pilihan tema tidak bisa disimpan di browser ini.", error);
      saved = false;
    }
    listeners.forEach((listener) => listener());
    return saved;
  }, []);

  return [preference, setPreference];
}
