"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookHeart,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  LogOut,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  User,
  Users,
} from "lucide-react";
import { useLifeOs, type QuickScopeFilter } from "@/context/LifeOsContext";
import { LoginScreen } from "./LoginScreen";
import { GoalFormModal } from "./GoalFormModal";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/reflect", label: "Reflect", icon: BookHeart },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    isLoading,
    isAuthenticated,
    isSupabaseReady,
    currentUser,
    resolvedTheme,
    updateThemePreferences,
    switchDemoPartner,
    signOut,
    scopeFilter,
    setScopeFilter,
    isQuickGoalOpen,
    openQuickGoalModal,
    closeQuickGoalModal,
  } = useLifeOs();

  const [isCollapsed, setIsCollapsed] = useState(false);

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4"
        style={{ backgroundColor: "var(--bg-primary)" }}
      >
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
    void updateThemePreferences({ theme_mode: next });
  };

  return (
    <div
      className="flex min-h-screen flex-col md:flex-row"
      style={{ backgroundColor: "var(--bg-primary)" }}
    >
      {/* ================= DESKTOP SIDEBAR (>= 768px) ================= */}
      <aside
        className={`hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col md:justify-between md:border-r md:transition-all md:duration-200 ${
          isCollapsed ? "md:w-[82px]" : "md:w-[264px]"
        }`}
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="flex flex-col gap-5 overflow-y-auto p-4">
          {/* Logo & Collapse Toggle */}
          <div className="flex items-center justify-between gap-2">
            <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
              {isCollapsed ? (
                <img
                  src="/icon.png"
                  alt="LifeOS Icon"
                  className="h-10 w-10 shrink-0 rounded-xl object-contain"
                />
              ) : (
                <img
                  src="/logo.png"
                  alt="LifeOS Logo"
                  className="h-11 w-auto max-w-[165px] object-contain"
                />
              )}
            </Link>
            <button
              type="button"
              onClick={() => setIsCollapsed((c) => !c)}
              className="cursor-pointer rounded-xl p-1.5 transition hover:opacity-80"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
              title={isCollapsed ? "Perluas Sidebar" : "Ciutkan Sidebar"}
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Active Profile Card */}
          <div
            className="rounded-2xl p-3"
            style={{
              backgroundColor: "var(--bg-primary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent-color)",
                }}
              >
                {currentUser.display_name.slice(0, 2).toUpperCase()}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-xs font-extrabold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {currentUser.display_name}
                  </p>
                  <p
                    className="truncate text-[10.5px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {currentUser.role === "partner_a"
                      ? "Partner A · DREAM 2027"
                      : "Partner B · DREAM 2027"}
                  </p>
                </div>
              )}
            </div>

            {!isCollapsed && !isSupabaseReady && (
              <div className="mt-2.5 grid grid-cols-2 gap-1">
                {(["partner_a", "partner_b"] as const).map((r) => {
                  const active = currentUser.role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => switchDemoPartner(r)}
                      className="cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-color)"
                          : "var(--bg-elevated)",
                        color: active
                          ? "var(--accent-contrast)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {r === "partner_a" ? "Partner A" : "Partner B"}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Scope Filter (Aku / Kamu / Kita) */}
          {!isCollapsed && (
            <div>
              <p
                className="mb-2 px-1 text-[10px] font-extrabold tracking-wider uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Filter Cepat Ruang Lingkup
              </p>
              <div className="grid grid-cols-4 gap-1">
                {SCOPE_OPTIONS.map((opt) => {
                  const active = scopeFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScopeFilter(opt.id)}
                      className="cursor-pointer rounded-xl px-1.5 py-1.5 text-[11px] font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-soft)"
                          : "transparent",
                        color: active
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                        border: `1px solid ${active ? "var(--accent-border)" : "var(--border-subtle)"}`,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Primary Navigation */}
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition ${
                    isCollapsed ? "justify-center" : ""
                  }`}
                  style={{
                    backgroundColor: active
                      ? "var(--accent-soft)"
                      : "transparent",
                    color: active
                      ? "var(--accent-color)"
                      : "var(--text-secondary)",
                    border: active
                      ? "1px solid var(--accent-border)"
                      : "1px solid transparent",
                  }}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!isCollapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom CTA & Controls */}
        <div
          className="space-y-2 border-t p-4"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <button
            type="button"
            onClick={openQuickGoalModal}
            className={`accent-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-extrabold shadow-sm transition active:scale-[0.99] ${
              isCollapsed ? "px-2" : "px-4"
            }`}
            title="Tambah Target 2027"
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span>Tambah Target 2027</span>}
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleLightDark}
              className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition hover:opacity-85"
              style={{
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
              title="Ubah Light / Dark Mode"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-indigo-500" />
              )}
              {!isCollapsed && (
                <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="cursor-pointer rounded-xl p-2 transition hover:opacity-85"
              style={{
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-muted)",
                border: "1px solid var(--border-subtle)",
              }}
              title="Keluar"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MOBILE TOP HEADER (< 768px) ================= */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 backdrop-blur-md md:hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <Link href="/" className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="LifeOS Logo"
            className="h-9 w-auto object-contain"
          />
        </Link>

        <div className="flex items-center gap-1.5">
          {!isSupabaseReady && (
            <button
              type="button"
              onClick={() =>
                switchDemoPartner(
                  currentUser.role === "partner_a" ? "partner_b" : "partner_a"
                )
              }
              className="accent-soft-badge cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold"
              title="Ganti akun pasangan (Demo)"
            >
              {currentUser.role === "partner_a" ? "Partner A" : "Partner B"}
            </button>
          )}
          <button
            type="button"
            onClick={toggleLightDark}
            className="cursor-pointer rounded-xl p-2"
            style={{
              backgroundColor: "var(--bg-elevated)",
              color: "var(--text-secondary)",
            }}
            aria-label="Toggle theme"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-500" />
            )}
          </button>
        </div>
      </header>

      {/* ================= MAIN CONTENT AREA ================= */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-28 sm:px-6 md:px-8 md:pt-8 md:pb-10">
        {children}
      </main>

      {/* ================= MOBILE FLOATING ACTION BUTTON ================= */}
      <button
        type="button"
        onClick={openQuickGoalModal}
        aria-label="Tambah target cepat"
        className="accent-btn fixed right-4 bottom-20 z-30 flex h-13 w-13 cursor-pointer items-center justify-center rounded-full shadow-lg transition active:scale-95 md:hidden"
        style={{
          boxShadow: "0 8px 24px rgba(var(--accent-rgb), 0.42)",
        }}
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* ================= MOBILE BOTTOM NAVIGATION (< 768px) ================= */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-30 border-t px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10.5px] font-bold transition"
                style={{
                  backgroundColor: active
                    ? "var(--accent-soft)"
                    : "transparent",
                  color: active
                    ? "var(--accent-color)"
                    : "var(--text-secondary)",
                }}
              >
                <Icon className="h-4.5 w-4.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Global Quick Goal Create Modal */}
      <GoalFormModal open={isQuickGoalOpen} onClose={closeQuickGoalModal} />
    </div>
  );
}
