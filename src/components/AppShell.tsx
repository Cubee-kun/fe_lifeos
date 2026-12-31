"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  LogOut,
  Moon,
  Plus,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { useLifeOs, type QuickScopeFilter } from "@/context/LifeOsContext";
import { NavIconView } from "./NavIconView";
import { THEME_PRESETS, type NavKey } from "@/types/lifeos";
import { LoginScreen } from "./LoginScreen";
import { GoalFormModal } from "./GoalFormModal";

const ALL_SIDEBAR_ITEMS: {
  key: NavKey;
  href: string;
  label: string;
  subtitle?: string;
}[] = [
  { key: "home", href: "/", label: "Home" },
  { key: "calendar", href: "/calendar", label: "Calendar" },
  { key: "todo", href: "/todo", label: "To-do" },
  { key: "goals", href: "/goals", label: "Goals" },
  { key: "habits", href: "/habits", label: "Habits" },
  {
    key: "health",
    href: "/health",
    label: "Health",
    subtitle: "Siklus & Kesehatan",
  },
  { key: "fitness", href: "/fitness", label: "Fitness" },
  { key: "finance", href: "/finance", label: "Finance" },
  { key: "notes", href: "/notes", label: "Notes" },
  { key: "settings", href: "/settings", label: "Settings" },
];

const MOBILE_PRIMARY_KEYS: NavKey[] = ["home", "calendar", "todo", "goals"];
const MOBILE_DRAWER_KEYS: NavKey[] = [
  "habits",
  "health",
  "fitness",
  "finance",
  "notes",
  "settings",
];

const SCOPE_OPTIONS: {
  id: QuickScopeFilter;
  label: string;
  icon: typeof Users;
}[] = [
  { id: "all", label: "Semua", icon: Users },
  { id: "me", label: "Aku", icon: User },
  { id: "partner", label: "Kamu", icon: Heart },
  { id: "couple", label: "Kita", icon: Users },
];

const QUICK_THEME_TILES = THEME_PRESETS.slice(0, 6);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    isLoading,
    isAuthenticated,
    currentUser,
    resolvedTheme,
    updateThemePreferences,
    signOut,
    scopeFilter,
    setScopeFilter,
    isQuickGoalOpen,
    openQuickGoalModal,
    closeQuickGoalModal,
  } = useLifeOs();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <img
          src="/icon.png"
          alt="LifeOS"
          className="h-14 w-14 animate-pulse rounded-2xl shadow-md"
        />
        <p
          className="text-xs font-semibold"
          style={{ color: "var(--text-muted)" }}
        >
          Memuat LifeOS DREAM 2027...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !currentUser) {
    return <LoginScreen />;
  }

  const toggleLightDark = () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    void updateThemePreferences({ theme_mode: next }, { immediate: true });
  };

  const handleQuickThemeSelect = (hex: string) => {
    void updateThemePreferences({ accent_color: hex }, { immediate: true });
  };

  const isRouteActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const mobilePrimaryItems = ALL_SIDEBAR_ITEMS.filter((item) =>
    MOBILE_PRIMARY_KEYS.includes(item.key)
  );
  const mobileDrawerItems = ALL_SIDEBAR_ITEMS.filter((item) =>
    MOBILE_DRAWER_KEYS.includes(item.key)
  );

  const isDrawerRouteActive =
    mobileDrawerItems.some((item) => isRouteActive(item.href)) ||
    pathname.startsWith("/reflect");

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip md:flex-row">
      {/* Subtle Ambient Botanical/Organic Decorative Accents (Adapts to Active Theme) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 320"
        className="pointer-events-none fixed top-0 right-0 z-0 h-64 w-64 opacity-[0.13] transition-colors duration-500 sm:h-80 sm:w-80"
        style={{ color: "var(--accent-color)" }}
      >
        <path
          fill="currentColor"
          d="M320 0v145c-44-10-86-38-115-78-22-30-35-48-68-67H320z"
        />
        <path
          fill="currentColor"
          opacity="0.55"
          d="M320 38c-52 8-95 45-120 96 42-12 86-6 120 18V38z"
        />
        <circle cx="255" cy="185" r="24" fill="currentColor" opacity="0.28" />
        <circle cx="288" cy="222" r="12" fill="currentColor" opacity="0.35" />
      </svg>

      {/* ================= DESKTOP FLOATING THEME SIDEBAR (>= 768px) ================= */}
      <div
        className={`hidden md:sticky md:top-0 md:z-20 md:flex md:h-screen md:shrink-0 md:p-3.5 md:transition-all md:duration-200 ${
          isCollapsed ? "md:w-[104px]" : "md:w-[276px]"
        }`}
      >
        <aside className="theme-sidebar flex h-full w-full flex-col justify-between overflow-hidden rounded-3xl text-white">
          <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
            {/* Brand Header: LifeOS + 2027 Gold Accent + Collapse */}
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
              <Link
                href="/"
                className="flex items-center gap-2 overflow-hidden"
              >
                {isCollapsed ? (
                  <img
                    src="/icon.png"
                    alt="LifeOS Icon"
                    className="h-9 w-9 shrink-0 rounded-xl bg-white/95 p-0.5 object-contain shadow-sm"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="rounded-xl bg-white/95 px-2 py-1 shadow-xs">
                      <img
                        src="/logo.png"
                        alt="LifeOS Logo"
                        className="h-7 w-auto object-contain"
                      />
                    </div>
                    <span
                      className="text-base font-bold tracking-wide"
                      style={{ color: "var(--sidebar-highlight)" }}
                    >
                      2027
                    </span>
                  </div>
                )}
              </Link>

              <button
                type="button"
                onClick={() => setIsCollapsed((c) => !c)}
                className="cursor-pointer rounded-xl bg-white/10 p-1.5 text-white/85 transition hover:bg-white/20"
                title={isCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
              >
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Active Profile Pill */}
            <div className="rounded-2xl bg-white/10 p-2.5 backdrop-blur-xs">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold shadow-xs"
                  style={{
                    backgroundColor: "var(--sidebar-highlight)",
                    color: "var(--sidebar-end)",
                  }}
                >
                  {currentUser.display_name.slice(0, 2).toUpperCase()}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">
                      {currentUser.display_name}
                    </p>
                    <p className="truncate text-[10px] text-white/65">
                      {currentUser.role === "partner_a"
                        ? "Partner A · DREAM"
                        : "Partner B · DREAM"}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Scope Filter (Semua / Aku / Kamu / Kita) */}
            {!isCollapsed && (
              <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/15 p-1">
                {SCOPE_OPTIONS.map((opt) => {
                  const active = scopeFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScopeFilter(opt.id)}
                      className="cursor-pointer rounded-xl py-1 text-[10.5px] font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "rgba(255, 255, 255, 0.94)"
                          : "transparent",
                        color: active
                          ? "var(--sidebar-end)"
                          : "rgba(255, 255, 255, 0.78)",
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Primary Navigation (10 Menu Items — Crisp White Active Pill!) */}
            <nav className="flex flex-col gap-1">
              {ALL_SIDEBAR_ITEMS.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    title={
                      isCollapsed
                        ? item.subtitle
                          ? `${item.label} (${item.subtitle})`
                          : item.label
                        : undefined
                    }
                    className={`flex items-center gap-3 rounded-2xl px-3 py-2 text-[13px] font-semibold transition-all duration-200 ${
                      isCollapsed ? "justify-center" : ""
                    } ${
                      active
                        ? "bg-white shadow-md"
                        : "text-white/82 hover:bg-white/12 hover:text-white"
                    }`}
                    style={
                      active
                        ? { color: "var(--sidebar-end)" }
                        : undefined
                    }
                  >
                    <NavIconView
                      menuKey={item.key}
                      navIcons={currentUser.nav_icons}
                      className="h-[18px] w-[18px] shrink-0"
                      emojiClassName="text-[17px] leading-none shrink-0"
                    />
                    {!isCollapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Bottom: Interactive Quick Theme Tiles + CTA + Controls */}
          <div className="space-y-2.5 border-t border-white/15 bg-black/10 p-3.5">
            {/* Quick Interactive Theme Switcher Tiles (Persis gaya referensi!) */}
            {!isCollapsed && (
              <div>
                <p className="mb-1.5 px-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white/60">
                  Tema Cepat
                </p>
                <div className="grid grid-cols-6 gap-1.5">
                  {QUICK_THEME_TILES.map((preset) => {
                    const active =
                      currentUser.accent_color.toLowerCase() ===
                      preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleQuickThemeSelect(preset.hex)}
                        title={preset.name}
                        className={`flex h-8 w-full cursor-pointer items-center justify-center rounded-xl text-sm shadow-xs transition hover:scale-105 active:scale-95 ${
                          active
                            ? "ring-2 ring-white ring-offset-1 ring-offset-transparent"
                            : "opacity-85 hover:opacity-100"
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${preset.lightCanvasB} 0%, ${preset.hex} 100%)`,
                        }}
                      >
                        <span>{preset.emoji}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={openQuickGoalModal}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white py-2 text-xs font-bold shadow-sm transition hover:bg-white/95 active:scale-[0.99] ${
                isCollapsed ? "px-2" : "px-3.5"
              }`}
              style={{ color: "var(--sidebar-end)" }}
              title="Tambah Target 2027"
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>Tambah Target 2027</span>}
            </button>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleLightDark}
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/12 px-2.5 py-1.5 text-xs font-semibold text-white/90 transition hover:bg-white/20"
                title="Ubah Light / Dark Mode"
              >
                {resolvedTheme === "dark" ? (
                  <Sun className="h-3.5 w-3.5 text-amber-300" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-white" />
                )}
                {!isCollapsed && (
                  <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="cursor-pointer rounded-xl bg-white/12 p-1.5 text-white/80 transition hover:bg-rose-500/70 hover:text-white"
                title="Keluar"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* ================= MOBILE TOP HEADER (< 768px) ================= */}
      <header className="theme-sidebar sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 text-white md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="rounded-xl bg-white/95 px-2 py-1 shadow-xs">
            <img
              src="/logo.png"
              alt="LifeOS Logo"
              className="h-7 w-auto object-contain"
            />
          </div>
          <span
            className="text-sm font-bold"
            style={{ color: "var(--sidebar-highlight)" }}
          >
            2027
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          {/* Quick 4 Theme Swatches on Mobile Header */}
          {QUICK_THEME_TILES.slice(0, 3).map((preset) => {
            const active =
              currentUser.accent_color.toLowerCase() ===
              preset.hex.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleQuickThemeSelect(preset.hex)}
                title={preset.name}
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-xs transition ${
                  active ? "ring-2 ring-white" : "opacity-80"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${preset.lightCanvasB} 0%, ${preset.hex} 100%)`,
                }}
              >
                {preset.emoji}
              </button>
            );
          })}
          <button
            type="button"
            onClick={toggleLightDark}
            className="cursor-pointer rounded-xl bg-white/15 p-2 text-white"
            aria-label="Toggle theme"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-300" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 md:px-7 md:pt-7 md:pb-10">
        {children}
      </main>

      {/* ================= MOBILE FLOATING ACTION BUTTON ================= */}
      <button
        type="button"
        onClick={openQuickGoalModal}
        aria-label="Tambah target cepat"
        className="accent-btn fixed right-4 bottom-24 z-30 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-lg transition active:scale-95 md:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* ================= MOBILE FLOATING THEME BOTTOM BAR (< 768px) ================= */}
      <div className="fixed right-3 bottom-3 left-3 z-30 pb-[env(safe-area-inset-bottom)] md:hidden">
        <nav className="theme-sidebar mx-auto grid max-w-md grid-cols-5 gap-1 rounded-3xl p-1.5 text-white">
          {mobilePrimaryItems.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition ${
                  active ? "bg-white shadow-sm" : "text-white/80"
                }`}
                style={active ? { color: "var(--sidebar-end)" } : undefined}
              >
                <NavIconView
                  menuKey={item.key}
                  navIcons={currentUser.nav_icons}
                  className="h-4.5 w-4.5"
                  emojiClassName="text-[16px] leading-none"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition ${
              mobileMenuOpen || isDrawerRouteActive
                ? "bg-white shadow-sm"
                : "text-white/80"
            }`}
            style={
              mobileMenuOpen || isDrawerRouteActive
                ? { color: "var(--sidebar-end)" }
                : undefined
            }
          >
            <LayoutGrid className="h-4.5 w-4.5" />
            <span>Menu</span>
          </button>
        </nav>
      </div>

      {/* ================= MOBILE MENU DRAWER (ALL OTHER MODULES + THEME PICKER) ================= */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/50 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="surface-card w-full max-w-md rounded-t-3xl p-5 pb-24"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Semua Menu LifeOS
                </p>
                <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                  Pilih modul &amp; suasana tema warna favoritmu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="cursor-pointer rounded-xl p-2"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {mobileDrawerItems.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3.5 text-center transition"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-soft)"
                        : "var(--bg-primary)",
                      color: active
                        ? "var(--accent-color)"
                        : "var(--text-primary)",
                      border: `1.5px solid ${
                        active ? "var(--accent-color)" : "var(--border-subtle)"
                      }`,
                    }}
                  >
                    <NavIconView
                      menuKey={item.key}
                      navIcons={currentUser.nav_icons}
                      className="h-5 w-5"
                      emojiClassName="text-[20px] leading-none"
                    />
                    <span className="text-xs font-bold">{item.label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Quick Theme Switcher Row inside Mobile Drawer */}
            <div className="mt-4">
              <p
                className="mb-2 text-[10.5px] font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Ganti Suasana Tema Cepat
              </p>
              <div className="grid grid-cols-7 gap-1.5">
                {THEME_PRESETS.map((preset) => {
                  const active =
                    currentUser.accent_color.toLowerCase() ===
                    preset.hex.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleQuickThemeSelect(preset.hex)}
                      title={preset.name}
                      className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-xl text-sm transition ${
                        active ? "scale-105 ring-2 ring-[var(--accent-color)]" : ""
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${preset.lightCanvasB} 0%, ${preset.hex} 100%)`,
                      }}
                    >
                      {preset.emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Shortcut to Evaluasi 2026 */}
            <Link
              href="/reflect"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-3.5 flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent-color)",
                border: "1px solid var(--accent-border)",
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <span>Evaluasi Tahun 2026</span>
              </span>
              <span>→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Global Quick Goal Create Modal */}
      <GoalFormModal open={isQuickGoalOpen} onClose={closeQuickGoalModal} />
    </div>
  );
}
