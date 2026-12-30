"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Database,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  Sparkles,
  Sun,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { THEME_PRESETS, type ThemeMode } from "@/types/lifeos";
import { normalizeHex } from "@/lib/themeUtils";

function SettingsContent() {
  const {
    currentUser,
    isSupabaseReady,
    themeSaveStatus,
    themeSaveError,
    updateThemePreferences,
    signOut,
  } = useLifeOs();

  const [displayName, setDisplayName] = useState(
    currentUser?.display_name || ""
  );
  const [hexInput, setHexInput] = useState(
    currentUser?.accent_color || "#6366f1"
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (currentUser?.display_name) {
      setDisplayName(currentUser.display_name);
    }
  }, [currentUser?.id, currentUser?.display_name]);

  useEffect(() => {
    if (currentUser?.accent_color) {
      setHexInput(currentUser.accent_color);
    }
  }, [currentUser?.id, currentUser?.accent_color]);

  if (!currentUser) return null;

  const handleModeChange = (mode: ThemeMode) => {
    void updateThemePreferences({ theme_mode: mode }, { immediate: true });
  };

  const handlePresetClick = (hex: string) => {
    const normalized = normalizeHex(hex);
    setHexInput(normalized);
    void updateThemePreferences(
      { accent_color: normalized },
      { immediate: true }
    );
  };

  const handleCustomColorChange = (hex: string) => {
    setHexInput(hex);
    if (/^#?[0-9a-fA-F]{6}$/.test(hex.trim())) {
      void updateThemePreferences(
        { accent_color: normalizeHex(hex) },
        { immediate: false }
      );
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await updateThemePreferences(
      {
        display_name: displayName,
        accent_color: normalizeHex(hexInput),
      },
      { immediate: true }
    );
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Personalisasi &amp; Pengaturan
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Setiap akun pasangan memiliki tema &amp; warna aksen independen yang
            langsung tersimpan otomatis.
          </p>
        </div>

        {themeSaveStatus !== "idle" && (
          <div
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold"
            style={{
              backgroundColor:
                themeSaveStatus === "error"
                  ? "rgba(225, 29, 72, 0.14)"
                  : themeSaveStatus === "saved"
                    ? "rgba(22, 163, 74, 0.14)"
                    : "var(--accent-soft)",
              color:
                themeSaveStatus === "error"
                  ? "#e11d48"
                  : themeSaveStatus === "saved"
                    ? "#16a34a"
                    : "var(--accent-color)",
            }}
          >
            {themeSaveStatus === "saving" && (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Menyimpan tema...</span>
              </>
            )}
            {themeSaveStatus === "saved" && (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Tema tersimpan</span>
              </>
            )}
            {themeSaveStatus === "error" && (
              <>
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Gagal sync DB</span>
              </>
            )}
          </div>
        )}
      </div>

      {themeSaveError && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-500">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{themeSaveError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Theme Mode Selector */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <h2
              className="text-sm font-extrabold"
              style={{ color: "var(--text-primary)" }}
            >
              Mode Tema
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              Pilih tampilan Light Mode, Dark Mode, atau mengikuti pengaturan
              perangkat.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: "light", label: "Light Mode", icon: Sun },
                  { id: "dark", label: "Dark Mode", icon: Moon },
                  { id: "system", label: "System", icon: Monitor },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = currentUser.theme_mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleModeChange(item.id)}
                    className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl px-3 py-4 text-xs font-bold transition"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-soft)"
                        : "var(--bg-primary)",
                      color: active
                        ? "var(--accent-color)"
                        : "var(--text-secondary)",
                      border: `1.5px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
                    }}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Preset Color Palette + Custom Color Picker */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Palette
                className="h-4.5 w-4.5"
                style={{ color: "var(--accent-color)" }}
              />
              <h2
                className="text-sm font-extrabold"
                style={{ color: "var(--text-primary)" }}
              >
                Palet Warna &amp; Custom Color Picker
              </h2>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              Ubah warna tombol, highlight, dan progress bar sesuai seleramu.
            </p>

            {/* 6 Preset Palettes */}
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const active =
                  currentUser.accent_color.toLowerCase() ===
                  preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.hex)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-2xl p-3 text-left transition"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: `1.5px solid ${active ? preset.hex : "var(--border-subtle)"}`,
                    }}
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: preset.hex }}
                    >
                      {active && <Check className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className="truncate text-xs font-extrabold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {preset.name}
                      </p>
                      <p
                        className="truncate text-[10px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Hex Color Picker */}
            <div
              className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl p-3.5"
              style={{
                backgroundColor: "var(--bg-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <label
                htmlFor="custom-accent-picker"
                className="text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Warna Kustom (Hex):
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="custom-accent-picker"
                  type="color"
                  value={normalizeHex(hexInput)}
                  onChange={(e) => handleCustomColorChange(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-xl border-0 bg-transparent p-0"
                />
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleCustomColorChange(e.target.value)}
                  placeholder="#6366f1"
                  maxLength={7}
                  className="input-field w-28 px-3 py-1.5 font-mono text-xs font-bold uppercase"
                />
              </div>
            </div>
          </section>

          {/* 3. Profile & Partner Switcher */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <h2
              className="text-sm font-extrabold"
              style={{ color: "var(--text-primary)" }}
            >
              Profil Pengguna
            </h2>
            <form
              onSubmit={(e) => void handleProfileSave(e)}
              className="mt-3 space-y-3"
            >
              <div>
                <label
                  className="mb-1 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Nama Tampilan
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="input-field w-full px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Email: {currentUser.email}
                </span>
                <button
                  type="submit"
                  className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{savedNotice ? "Tersimpan!" : "Simpan Profil"}</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Right: Live Preview Card & System Status */}
        <div className="space-y-5 lg:col-span-5">
          {/* Live Preview Card */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between">
              <span
                className="text-xs font-extrabold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Live Preview Card
              </span>
              <span className="accent-soft-badge rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                Real-Time CSS Vars
              </span>
            </div>

            <div
              className="rounded-2xl p-4"
              style={{
                backgroundColor: "var(--bg-primary)",
                border: "1px solid var(--accent-border)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src="/icon.png"
                    alt="LifeOS"
                    className="h-7 w-7 rounded-lg"
                  />
                  <div>
                    <p
                      className="text-xs font-extrabold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      Target Primer 2027
                    </p>
                    <p
                      className="text-[10px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {currentUser.display_name}
                    </p>
                  </div>
                </div>
                <span className="accent-soft-badge rounded-lg px-2 py-0.5 text-[10px] font-extrabold">
                  <Sparkles className="mr-1 inline h-3 w-3" />
                  DREAM
                </span>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[11px] font-bold">
                  <span style={{ color: "var(--text-secondary)" }}>
                    Progres Tahunan
                  </span>
                  <span style={{ color: "var(--accent-color)" }}>75%</span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--bg-elevated)" }}
                >
                  <div
                    className="h-full w-3/4 rounded-full transition-all"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  />
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className="accent-btn flex-1 rounded-xl py-2 text-xs font-bold"
                >
                  Tombol Aksi Utama
                </button>
                <button
                  type="button"
                  className="accent-soft-badge rounded-xl px-3 py-2 text-xs font-bold"
                >
                  Aksen Lembut
                </button>
              </div>
            </div>
          </section>

          {/* Supabase Connection Status */}
          <section className="surface-card rounded-3xl p-5">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: isSupabaseReady
                    ? "rgba(22, 163, 74, 0.14)"
                    : "rgba(217, 119, 6, 0.14)",
                  color: isSupabaseReady ? "#16a34a" : "#d97706",
                }}
              >
                <Database className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3
                  className="text-xs font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {isSupabaseReady
                    ? "Terhubung ke Supabase Cloud"
                    : "Supabase Belum Terhubung"}
                </h3>
                <p
                  className="text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {isSupabaseReady
                    ? "PostgreSQL, Google OAuth & Storage WebP aktif."
                    : "Isi Environment Variables & jalankan supabase/schema.sql."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void signOut()}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose-500/12 py-2.5 text-xs font-bold text-rose-500 transition hover:bg-rose-500/18"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar ke Halaman Login</span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsContent />
    </AppShell>
  );
}
