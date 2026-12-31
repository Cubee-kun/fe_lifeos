import {
  THEME_PRESETS,
  type NavIconPrefs,
  type ThemeMode,
} from "@/types/lifeos";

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
  return "#1f6a56";
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const valid = normalizeHex(hex).slice(1);
  return {
    r: parseInt(valid.slice(0, 2), 16),
    g: parseInt(valid.slice(2, 4), 16),
    b: parseInt(valid.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mixHex(hexA: string, hexB: string, weightB: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w
  );
}

export function getAccentContrastColor(hex: string): "#ffffff" | "#0f172a" {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64 ? "#0f172a" : "#ffffff";
}

export interface LocalThemePrefs {
  theme_mode: ThemeMode;
  accent_color: string;
  nav_icons?: NavIconPrefs;
  custom_bg_url?: string | null;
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
    custom_bg_url?: string | null;
  }
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: LocalThemePrefs = {
      theme_mode: prefs.theme_mode,
      accent_color: normalizeHex(prefs.accent_color),
      ...(prefs.nav_icons ? { nav_icons: prefs.nav_icons } : {}),
      custom_bg_url: prefs.custom_bg_url ?? null,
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
      custom_bg_url: parsed.custom_bg_url ?? null,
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

  const matchedPreset = THEME_PRESETS.find(
    (p) => p.hex.toLowerCase() === validAccent.toLowerCase()
  );

  // Turunkan warna sidebar, kanvas atmosferik, dan aksen secara harmonis dari preset atau custom hex
  const sidebarStart = matchedPreset
    ? matchedPreset.sidebarStart
    : mixHex(validAccent, "#0f172a", 0.25);
  const sidebarEnd = matchedPreset
    ? matchedPreset.sidebarEnd
    : mixHex(validAccent, "#070b12", 0.56);

  const lightCanvasA = matchedPreset
    ? matchedPreset.lightCanvasA
    : mixHex("#ffffff", validAccent, 0.05);
  const lightCanvasB = matchedPreset
    ? matchedPreset.lightCanvasB
    : mixHex("#f8fafc", validAccent, 0.14);

  const darkCanvasA = matchedPreset
    ? matchedPreset.darkCanvasA
    : mixHex("#090d14", validAccent, 0.12);
  const darkCanvasB = matchedPreset
    ? matchedPreset.darkCanvasB
    : mixHex("#0f172a", validAccent, 0.22);

  const sidebarHighlight = matchedPreset
    ? matchedPreset.highlight
    : mixHex(validAccent, "#ffffff", 0.72);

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
    root.style.setProperty("--sidebar-start", sidebarStart);
    root.style.setProperty("--sidebar-end", sidebarEnd);
    root.style.setProperty("--sidebar-highlight", sidebarHighlight);

    if (resolved === "dark") {
      root.style.setProperty("--bg-canvas-a", darkCanvasA);
      root.style.setProperty("--bg-canvas-b", darkCanvasB);
      root.style.setProperty("--bg-primary", mixHex(darkCanvasB, "#1e293b", 0.45));
      root.style.setProperty(
        "--bg-surface",
        `rgba(${hexToRgb(mixHex(darkCanvasB, "#1e293b", 0.55)).r}, ${hexToRgb(mixHex(darkCanvasB, "#1e293b", 0.55)).g}, ${hexToRgb(mixHex(darkCanvasB, "#1e293b", 0.55)).b}, 0.84)`
      );
      root.style.setProperty("--bg-elevated", mixHex(darkCanvasB, "#334155", 0.55));
      root.style.setProperty("--border-subtle", `rgba(${r}, ${g}, ${b}, 0.26)`);
      root.style.setProperty("--border-strong", `rgba(${r}, ${g}, ${b}, 0.44)`);
      root.style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, 0.22)`);
      root.style.setProperty("--accent-border", `rgba(${r}, ${g}, ${b}, 0.48)`);
    } else {
      root.style.setProperty("--bg-canvas-a", lightCanvasA);
      root.style.setProperty("--bg-canvas-b", lightCanvasB);
      root.style.setProperty("--bg-primary", "rgba(255, 255, 255, 0.72)");
      root.style.setProperty("--bg-surface", "rgba(255, 255, 255, 0.84)");
      root.style.setProperty("--bg-elevated", `rgba(${r}, ${g}, ${b}, 0.08)`);
      root.style.setProperty("--border-subtle", `rgba(${r}, ${g}, ${b}, 0.16)`);
      root.style.setProperty("--border-strong", `rgba(${r}, ${g}, ${b}, 0.30)`);
      root.style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, 0.13)`);
      root.style.setProperty("--accent-border", `rgba(${r}, ${g}, ${b}, 0.32)`);
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute("content", sidebarStart);
    }
  }

  return resolved;
}
