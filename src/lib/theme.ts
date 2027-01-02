/**
 * Light or dark theme. "system" follows the phone's setting. The choice is per device: it lives in
 * localStorage, because friends opening a bill link have no account to store it on.
 */
export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const THEME_STORAGE_KEY = "bagistruk-theme";

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): "light" | "dark" {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

/**
 * Inlined into <head> so data-theme is set before the first paint (no white flash in dark mode).
 * It also follows the system setting live and syncs other tabs. Storage can throw (blocked
 * cookies, some private modes); then the page follows the system setting, which is the default.
 */
export const THEME_SCRIPT = `(function(){var k=${JSON.stringify(THEME_STORAGE_KEY)},m=window.matchMedia("(prefers-color-scheme: dark)");function read(){try{return localStorage.getItem(k)}catch(e){return null}}function apply(){var t=read();document.documentElement.dataset.theme=t==="dark"||(t!=="light"&&m.matches)?"dark":"light"}apply();m.addEventListener("change",apply);window.addEventListener("storage",function(e){if(e.key===k)apply()})})();`;
