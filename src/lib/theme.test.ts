import { describe, expect, it } from "vitest";
import { THEME_SCRIPT, THEME_STORAGE_KEY, isThemePreference, resolveTheme } from "./theme";

describe("resolveTheme", () => {
  it("follows the system setting only for 'system'", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("isThemePreference", () => {
  it("accepts only the three stored values", () => {
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });
});

describe("THEME_SCRIPT", () => {
  function run(stored: string | null, systemDark: boolean, storageThrows = false) {
    const root = { dataset: {} as Record<string, string> };
    const window = {
      matchMedia: () => ({ matches: systemDark, addEventListener: () => {} }),
      addEventListener: () => {},
    };
    const localStorage = {
      getItem: (key: string) => {
        if (storageThrows) throw new Error("blocked");
        return key === THEME_STORAGE_KEY ? stored : null;
      },
    };
    new Function("window", "document", "localStorage", THEME_SCRIPT)(window, { documentElement: root }, localStorage);
    return root.dataset.theme;
  }

  it("applies the stored choice, else the system setting", () => {
    expect(run("dark", false)).toBe("dark");
    expect(run("light", true)).toBe("light");
    expect(run("system", true)).toBe("dark");
    expect(run(null, false)).toBe("light");
  });

  it("falls back to the system setting when storage is blocked", () => {
    expect(run(null, true, true)).toBe("dark");
  });
});
