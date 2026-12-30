import type { ThemeMode } from "@/types/lifeos";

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
