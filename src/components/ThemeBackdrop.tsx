"use client";

import React, { useEffect, useMemo, useState } from "react";
import { THEME_PRESETS, type ThemePreset } from "@/types/lifeos";
import { hexToRgb } from "@/lib/themeUtils";
import {
  getImageObjectPosition,
  stripImagePositionFragment,
} from "@/lib/convertToWebp";

const BG_3D_PREF_KEY = "lifeos_3d_bg_enabled_v1";
const BG_3D_EVENT = "lifeos-3d-bg-toggle";

const BG_CLARITY_PREF_KEY = "lifeos_bg_clarity_v1";
const BG_CLARITY_EVENT = "lifeos-bg-clarity-change";

export function is3dBackdropEnabled(): boolean {
  if (typeof window === "undefined") return true;
  const val = window.localStorage.getItem(BG_3D_PREF_KEY);
  return val === null ? true : val === "true";
}

export function set3dBackdropEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BG_3D_PREF_KEY, String(enabled));
  window.dispatchEvent(new CustomEvent(BG_3D_EVENT, { detail: enabled }));
}

export function getBackdropClarity(): number {
  if (typeof window === "undefined") return 80;
  const raw = window.localStorage.getItem(BG_CLARITY_PREF_KEY);
  const parsed = raw ? Number(raw) : 80;
  if (Number.isNaN(parsed)) return 80;
  return Math.max(30, Math.min(100, parsed));
}

export function setBackdropClarity(clarity: number): void {
  if (typeof window === "undefined") return;
  const clamped = Math.max(30, Math.min(100, Math.round(clarity)));
  window.localStorage.setItem(BG_CLARITY_PREF_KEY, String(clamped));
  window.dispatchEvent(new CustomEvent(BG_CLARITY_EVENT, { detail: clamped }));
}

export function matchClosestThemePreset(accentHex: string): ThemePreset {
  const exact = THEME_PRESETS.find(
    (p) => p.hex.toLowerCase() === accentHex.toLowerCase()
  );
  if (exact) return exact;

  const target = hexToRgb(accentHex);
  let best = THEME_PRESETS[0];
  let bestDist = Infinity;

  for (const preset of THEME_PRESETS) {
    const rgb = hexToRgb(preset.hex);
    const dist =
      (target.r - rgb.r) ** 2 +
      (target.g - rgb.g) ** 2 +
      (target.b - rgb.b) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = preset;
    }
  }
  return best;
}

const FALLING_PARTICLES = [
  { left: "62%", delay: "0s", duration: "13s", size: 13 },
  { left: "71%", delay: "2.4s", duration: "15s", size: 11 },
  { left: "79%", delay: "4.8s", duration: "12.5s", size: 14 },
  { left: "86%", delay: "1.2s", duration: "16s", size: 10 },
  { left: "92%", delay: "6.5s", duration: "14s", size: 12 },
  { left: "54%", delay: "8.2s", duration: "17s", size: 10 },
  { left: "96%", delay: "3.7s", duration: "13.5s", size: 13 },
  { left: "67%", delay: "9.8s", duration: "15.5s", size: 11 },
];

const FLOATING_ORBS = [
  { left: "58%", top: "20%", delay: "0s", duration: "6s", size: 7 },
  { left: "74%", top: "36%", delay: "1.6s", duration: "7.5s", size: 9 },
  { left: "88%", top: "26%", delay: "0.8s", duration: "6.5s", size: 6 },
  { left: "64%", top: "68%", delay: "2.2s", duration: "8s", size: 8 },
  { left: "82%", top: "76%", delay: "3.1s", duration: "7s", size: 10 },
  { left: "93%", top: "58%", delay: "1.1s", duration: "6.2s", size: 6 },
];

interface ThemeBackdropProps {
  accentColor: string;
  resolvedTheme: "light" | "dark";
  customBgUrl?: string | null;
}

export function ThemeBackdrop({
  accentColor,
  resolvedTheme,
  customBgUrl,
}: ThemeBackdropProps) {
  const [enabled, setEnabled] = useState(true);
  const [clarity, setClarity] = useState(80);

  useEffect(() => {
    setEnabled(is3dBackdropEnabled());
    setClarity(getBackdropClarity());

    const handleToggle = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      setEnabled(Boolean(custom.detail));
    };
    const handleClarity = (e: Event) => {
      const custom = e as CustomEvent<number>;
      setClarity(Number(custom.detail) || 80);
    };

    window.addEventListener(BG_3D_EVENT, handleToggle);
    window.addEventListener(BG_CLARITY_EVENT, handleClarity);
    return () => {
      window.removeEventListener(BG_3D_EVENT, handleToggle);
      window.removeEventListener(BG_CLARITY_EVENT, handleClarity);
    };
  }, []);

  const preset = useMemo(
    () => matchClosestThemePreset(accentColor),
    [accentColor]
  );

  if (!enabled) return null;

  const isDark = resolvedTheme === "dark";
  const hasCustomBg = Boolean(customBgUrl && customBgUrl.trim());
  const clarityFactor = clarity / 100; // 0.3..1.0

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Custom User Uploaded Background OR 3D Scenic Theme Wallpaper */}
      {hasCustomBg && customBgUrl ? (
        <div
          key={`custom-${customBgUrl}`}
          className="absolute inset-0 bg-cover bg-no-repeat transition-all duration-700"
          style={{
            backgroundImage: `url("${stripImagePositionFragment(customBgUrl)}")`,
            backgroundPosition: getImageObjectPosition(customBgUrl),
            opacity: isDark
              ? Number((0.25 + clarityFactor * 0.45).toFixed(2))
              : Number((0.35 + clarityFactor * 0.6).toFixed(2)),
            filter: isDark ? "brightness(0.72) saturate(1.06)" : "saturate(1.03)",
          }}
        />
      ) : (
        <div
          key={preset.id}
          className="absolute inset-0 bg-cover bg-right bg-no-repeat transition-all duration-700"
          style={{
            backgroundImage: `url(${preset.wallpaper})`,
            opacity: isDark ? 0.36 : 0.88,
            filter: isDark ? "brightness(0.65) saturate(1.1)" : "saturate(1.04)",
          }}
        />
      )}

      {/* Soft Readability Veil */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: hasCustomBg
            ? isDark
              ? "linear-gradient(125deg, rgba(8,14,18,0.74) 0%, rgba(8,14,18,0.52) 55%, rgba(8,14,18,0.36) 100%)"
              : "linear-gradient(125deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.20) 55%, rgba(255,255,255,0.12) 100%)"
            : isDark
              ? "linear-gradient(105deg, rgba(8,14,18,0.82) 0%, rgba(8,14,18,0.62) 55%, rgba(8,14,18,0.38) 100%)"
              : "linear-gradient(105deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.22) 55%, rgba(255,255,255,0.06) 100%)",
        }}
      />

      {/* Theme-Specific Gentle Animated Particles (Only on Built-in 3D Scenic Themes) */}
      {!hasCustomBg && preset.id === "sakura" && (
        <div className="absolute inset-0 overflow-hidden">
          {FALLING_PARTICLES.map((p, idx) => (
            <span
              key={`sakura-${idx}`}
              className="animate-petal-fall absolute -top-6 rounded-tl-full rounded-br-full"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${Math.round(p.size * 0.72)}px`,
                background:
                  "linear-gradient(135deg, #ffd6e8 0%, #f48fb1 100%)",
                boxShadow: "0 2px 6px rgba(214, 77, 125, 0.25)",
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      )}

      {!hasCustomBg && preset.id === "autumn" && (
        <div className="absolute inset-0 overflow-hidden">
          {FALLING_PARTICLES.map((p, idx) => (
            <span
              key={`maple-${idx}`}
              className="animate-petal-fall absolute -top-6 text-sm select-none"
              style={{
                left: p.left,
                fontSize: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            >
              🍁
            </span>
          ))}
        </div>
      )}

      {!hasCustomBg &&
        (preset.id === "emerald" ||
          preset.id === "maroon" ||
          preset.id === "lavender" ||
          preset.id === "ocean") && (
          <div className="absolute inset-0 overflow-hidden">
            {FLOATING_ORBS.map((orb, idx) => (
              <span
                key={`orb-${idx}`}
                className="animate-float-glow absolute rounded-full blur-[1px]"
                style={{
                  left: orb.left,
                  top: orb.top,
                  width: `${orb.size}px`,
                  height: `${orb.size}px`,
                  backgroundColor:
                    preset.id === "emerald"
                      ? "#fef08a"
                      : preset.id === "maroon"
                        ? "#fde68a"
                        : preset.id === "ocean"
                          ? "#e0f2fe"
                          : "#e9d5ff",
                  boxShadow:
                    preset.id === "emerald"
                      ? "0 0 12px rgba(254, 240, 138, 0.85)"
                      : "0 0 12px rgba(255, 255, 255, 0.7)",
                  animationDelay: orb.delay,
                  animationDuration: orb.duration,
                }}
              />
            ))}
          </div>
        )}

      {!hasCustomBg && preset.id === "midnight" && (
        <div className="absolute inset-0 overflow-hidden">
          {FLOATING_ORBS.map((star, idx) => (
            <span
              key={`star-${idx}`}
              className="animate-twinkle absolute rounded-full bg-white"
              style={{
                left: star.left,
                top: star.top,
                width: `${Math.max(3, Math.round(star.size * 0.5))}px`,
                height: `${Math.max(3, Math.round(star.size * 0.5))}px`,
                boxShadow: "0 0 10px rgba(255,255,255,0.9)",
                animationDelay: star.delay,
                animationDuration: star.duration,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
