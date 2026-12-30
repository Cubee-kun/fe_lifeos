import type { NavIconPrefs, ThemeMode } from "@/types/lifeos";

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      "#" +
      cleaned
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  return "#6366f1";
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const valid = normalizeHex(hex).slice(1);
  return {
    r: parseInt(valid.slice(0, 2), 16),
    g: parseInt(valid.slice(2, 4), 16),
    b: parseInt(valid.slice(4, 6), 16),
  };
}

export function getAccentContrastColor(hex: string): "#ffffff" | "#0f172a" {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#0f172a" : "#ffffff";
}

export interface LocalThemePrefs {
  theme_mode: ThemeMode;
  accent_color: string;
  nav_icons?: NavIconPrefs;
  updatedAt: number;
}

const LOCAL_THEME_PREFIX = "lifeos_theme_prefs_v1_";
const LAST_THEME_KEY = "lifeos_last_theme_prefs_v1";

export function saveLocalThemePrefs(
  userId: string,
  prefs: {
    theme_mode: ThemeMode;
    accent_color: string;
    nav_icons?: NavIconPrefs | null;
  }
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LocalThemePrefs = {
      theme_mode: prefs.theme_mode,
      accent_color: normalizeHex(prefs.accent_color),
      ...(prefs.nav_icons ? { nav_icons: prefs.nav_icons } : {}),
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(
      `${LOCAL_THEME_PREFIX}${userId}`,
      JSON.stringify(payload)
    );
    window.localStorage.setItem(LAST_THEME_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function readLocalThemePrefs(userId?: string): LocalThemePrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = userId
      ? window.localStorage.getItem(`${LOCAL_THEME_PREFIX}${userId}`)
      : window.localStorage.getItem(LAST_THEME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalThemePrefs;
    if (!parsed?.theme_mode || !parsed?.accent_color) return null;
    return {
      theme_mode: parsed.theme_mode,
      accent_color: normalizeHex(parsed.accent_color),
      ...(parsed.nav_icons ? { nav_icons: parsed.nav_icons } : {}),
      updatedAt: parsed.updatedAt ?? 0,
    };
  } catch {
    return null;
  }
}

export function applyThemeToDocument(
  themeMode: ThemeMode,
  accentColor: string
): "light" | "dark" {
  const validAccent = normalizeHex(accentColor);
  const { r, g, b } = hexToRgb(validAccent);
  const contrast = getAccentContrastColor(validAccent);

  const prefersDark =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const resolved: "light" | "dark" =
    themeMode === "system" ? (prefersDark ? "dark" : "light") : themeMode;

  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolved);
    root.style.setProperty("--accent-color", validAccent);
    root.style.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
    root.style.setProperty("--accent-contrast", contrast);
    root.style.setProperty(
      "--accent-soft",
      resolved === "dark"
        ? `rgba(${r}, ${g}, ${b}, 0.18)`
        : `rgba(${r}, ${g}, ${b}, 0.11)`
    );
    root.style.setProperty(
      "--accent-border",
      resolved === "dark"
        ? `rgba(${r}, ${g}, ${b}, 0.42)`
        : `rgba(${r}, ${g}, ${b}, 0.28)`
    );

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", validAccent);
    }
  }

  return resolved;
}
