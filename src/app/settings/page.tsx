"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Database,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  UserCheck,
  Wand2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NavIconView } from "@/components/NavIconView";
import {
  getBackdropClarity,
  is3dBackdropEnabled,
  set3dBackdropEnabled,
  setBackdropClarity,
} from "@/components/ThemeBackdrop";
import { WebpImageUploader } from "@/components/WebpImageUploader";
import { useLifeOs } from "@/context/LifeOsContext";
import {
  THEME_PRESETS,
  type NavKey,
  type ThemeMode,
} from "@/types/lifeos";
import { normalizeHex } from "@/lib/themeUtils";
import {
  ALL_NAV_KEYS,
  DEFAULT_NAV_ICONS,
  NAV_ICON_PACKS,
  NAV_MENU_OPTIONS,
  resolveNavIcons,
} from "@/lib/navIcons";

const NAV_KEYS: NavKey[] = ALL_NAV_KEYS;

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
  const [activeIconTab, setActiveIconTab] = useState<NavKey>("home");
  const [customEmojiInput, setCustomEmojiInput] = useState("");
  const [enable3dBg, setEnable3dBg] = useState(true);
  const [bgClarity, setBgClarity] = useState(80);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setEnable3dBg(is3dBackdropEnabled());
    setBgClarity(getBackdropClarity());
  }, []);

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

  const currentNavIcons = resolveNavIcons(currentUser.nav_icons);

  const handleSelectNavIcon = (menuKey: NavKey, iconId: string) => {
    const next = {
      ...currentNavIcons,
      [menuKey]: iconId,
    };
    void updateThemePreferences({ nav_icons: next }, { immediate: true });
  };

  const handleSelectIconPack = (icons: typeof DEFAULT_NAV_ICONS) => {
    void updateThemePreferences({ nav_icons: icons }, { immediate: true });
  };

  const handleCustomBgChange = (url: string | null) => {
    if (url && !enable3dBg) {
      setEnable3dBg(true);
      set3dBackdropEnabled(true);
    }
    void updateThemePreferences({ custom_bg_url: url }, { immediate: true });
  };

  const handleBgClarityChange = (next: number) => {
    setBgClarity(next);
    setBackdropClarity(next);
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Controls */}
        <div className="space-y-5 lg:col-span-7">
          {/* 1. Profile (Paling Atas) */}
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

          {/* 2. Theme Mode Selector */}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette
                  className="h-4.5 w-4.5"
                  style={{ color: "var(--accent-color)" }}
                />
                <h2
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Tema 3D Interaktif &amp; Warna Aksen
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !enable3dBg;
                  setEnable3dBg(next);
                  set3dBackdropEnabled(next);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition"
                style={{
                  backgroundColor: enable3dBg
                    ? "var(--accent-soft)"
                    : "var(--bg-elevated)",
                  color: enable3dBg
                    ? "var(--accent-color)"
                    : "var(--text-muted)",
                  border: `1px solid ${enable3dBg ? "var(--accent-border)" : "var(--border-subtle)"}`,
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>Background 3D: {enable3dBg ? "Aktif" : "Mati"}</span>
              </button>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              Tiap tema menghadirkan ilustrasi latar 3D tematik (danau teratai &amp;
              kodok, pohon sakura berguguran, dll.) + animasi halus.
            </p>

            {/* 7 Interactive Atmospheric 3D Theme Presets */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {THEME_PRESETS.map((preset) => {
                const active =
                  currentUser.accent_color.toLowerCase() ===
                  preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.hex)}
                    className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl text-left transition hover:-translate-y-0.5"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: `2px solid ${active ? preset.hex : "var(--border-subtle)"}`,
                    }}
                  >
                    {/* Mini 3D Wallpaper + Sidebar Preview */}
                    <div
                      className="relative flex h-20 w-full items-center gap-1.5 bg-cover bg-right p-2"
                      style={{
                        backgroundImage: `url(${preset.wallpaper})`,
                        backgroundColor: preset.lightCanvasB,
                      }}
                    >
                      <div
                        className="flex h-full w-10 flex-col justify-between rounded-lg p-1.5 shadow-sm"
                        style={{
                          background: `linear-gradient(168deg, ${preset.sidebarStart} 0%, ${preset.sidebarEnd} 100%)`,
                        }}
                      >
                        <div className="h-1 w-4 rounded-full bg-white/60" />
                        <div className="h-1.5 w-full rounded-sm bg-white" />
                        <div className="h-1 w-5 rounded-full bg-white/40" />
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="h-3 w-12 rounded-md bg-white/85 backdrop-blur-xs" />
                        <div className="flex gap-1">
                          <div className="h-5 flex-1 rounded-md bg-white/80 backdrop-blur-xs" />
                          <div
                            className="h-5 w-6 rounded-md shadow-xs"
                            style={{ backgroundColor: preset.hex }}
                          />
                        </div>
                      </div>
                      <span className="absolute top-1.5 right-2 text-sm drop-shadow-xs">
                        {preset.emoji}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="min-w-0">
                        <p
                          className="truncate text-xs font-bold"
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
                      {active && (
                        <span
                          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: preset.hex }}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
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

          {/* 2b. Custom Background Image Uploader (Foto Sendiri + Frame Positioning) */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon
                  className="h-4.5 w-4.5"
                  style={{ color: "var(--accent-color)" }}
                />
                <h2
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Background Kustom (Gambar Sendiri)
                </h2>
              </div>

              {currentUser.custom_bg_url && (
                <button
                  type="button"
                  onClick={() => handleCustomBgChange(null)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Pakai Tema 3D Bawaan</span>
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              Unggah foto pasangan, pemandangan, atau wallpaper favoritmu sebagai
              latar belakang aplikasi. Bisa langsung geser &amp; zoom posisi
              fotonya di dalam frame.
            </p>

            <div className="mt-4">
              <WebpImageUploader
                value={currentUser.custom_bg_url ?? null}
                onChange={handleCustomBgChange}
                label="Foto Latar Belakang Pribadi (Auto WebP HD)"
                maxWidth={1600}
                emptyTitle="Unggah Gambar Background Sendiri"
                emptySubtitle="JPG, PNG, HEIC — bisa atur posisi & zoom frame, otomatis kompres ke .webp"
              />
            </div>

            {currentUser.custom_bg_url && (
              <div
                className="mt-3.5 space-y-2 rounded-2xl p-3.5"
                style={{
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span style={{ color: "var(--text-secondary)" }}>
                    Kejelasan Gambar Background
                  </span>
                  <span
                    className="tabular-nums"
                    style={{ color: "var(--accent-color)" }}
                  >
                    {bgClarity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={100}
                  step={5}
                  value={bgClarity}
                  onChange={(e) =>
                    handleBgClarityChange(Number(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer accent-[var(--accent-color)]"
                />
                <div
                  className="flex justify-between text-[10px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  <span>Lembut (Fokus Teks)</span>
                  <span>Seimbang</span>
                  <span>Jelas Penuh</span>
                </div>
              </div>
            )}
          </section>

          {/* 3. Custom Sidebar / Bottom Nav Icons */}
          <section className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wand2
                  className="h-4.5 w-4.5"
                  style={{ color: "var(--accent-color)" }}
                />
                <h2
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Kustomisasi Ikon Sidebar &amp; Navigasi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleSelectIconPack(DEFAULT_NAV_ICONS)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: "var(--text-muted)" }}>
              Pilih paket ikon / emoticon instan atau ubah ikon tiap menu satu
              per satu (10 menu × 20 pilihan + emoji bebas).
            </p>

            {/* Quick Icon & Emoticon Packs */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {NAV_ICON_PACKS.map((pack) => {
                const isPackActive = NAV_KEYS.every(
                  (k) => currentNavIcons[k] === pack.icons[k]
                );
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectIconPack(pack.icons)}
                    className="flex cursor-pointer flex-col items-start gap-2 rounded-2xl p-3 text-left transition"
                    style={{
                      backgroundColor: isPackActive
                        ? "var(--accent-soft)"
                        : "var(--bg-primary)",
                      border: `1.5px solid ${
                        isPackActive
                          ? "var(--accent-color)"
                          : "var(--border-subtle)"
                      }`,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      {NAV_KEYS.slice(0, 5).map((k) => (
                        <NavIconView
                          key={k}
                          menuKey={k}
                          navIcons={pack.icons}
                          className="h-3.5 w-3.5"
                          emojiClassName="text-[13px] leading-none"
                          style={{
                            color: isPackActive
                              ? "var(--accent-color)"
                              : "var(--text-secondary)",
                          }}
                        />
                      ))}
                    </div>
                    <div>
                      <p
                        className="text-[11px] font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {pack.name}
                      </p>
                      <p
                        className="text-[10px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {pack.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Per-Menu Custom Picker */}
            <div
              className="mt-4 rounded-2xl p-3.5"
              style={{
                backgroundColor: "var(--bg-primary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {/* Menu selector tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {NAV_KEYS.map((key) => {
                  const active = activeIconTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveIconTab(key);
                        setCustomEmojiInput("");
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-color)"
                          : "var(--bg-surface)",
                        color: active
                          ? "var(--accent-contrast)"
                          : "var(--text-secondary)",
                        border: `1px solid ${
                          active
                            ? "var(--accent-color)"
                            : "var(--border-subtle)"
                        }`,
                      }}
                    >
                      <NavIconView
                        menuKey={key}
                        navIcons={currentNavIcons}
                        className="h-3.5 w-3.5"
                        emojiClassName="text-[13px] leading-none"
                      />
                      <span>{NAV_MENU_OPTIONS[key].label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Emoticon Choices */}
              <p
                className="mt-3 mb-2 text-[10.5px] font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Emoticon ({NAV_MENU_OPTIONS[activeIconTab].label})
              </p>
              <div className="grid grid-cols-5 gap-2">
                {NAV_MENU_OPTIONS[activeIconTab].emojis.map((opt) => {
                  const selected = currentNavIcons[activeIconTab] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectNavIcon(activeIconTab, opt.id)}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center transition"
                      style={{
                        backgroundColor: selected
                          ? "var(--accent-soft)"
                          : "var(--bg-surface)",
                        color: selected
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                        border: `1.5px solid ${
                          selected
                            ? "var(--accent-color)"
                            : "var(--border-subtle)"
                        }`,
                      }}
                    >
                      <span className="text-lg leading-none">{opt.emoji}</span>
                      <span className="truncate text-[10px] font-semibold">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Any-Emoji Input */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={customEmojiInput}
                  onChange={(e) => setCustomEmojiInput(e.target.value)}
                  placeholder="Atau ketik emoticon bebas (misal 🐰)..."
                  maxLength={8}
                  className="input-field flex-1 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={!customEmojiInput.trim()}
                  onClick={() => {
                    const emoji = customEmojiInput.trim();
                    if (!emoji) return;
                    handleSelectNavIcon(activeIconTab, `emoji:${emoji}`);
                    setCustomEmojiInput("");
                  }}
                  className="accent-btn cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-45"
                >
                  Pakai Emoticon
                </button>
              </div>

              {/* Minimalist Vector Icon Choices */}
              <p
                className="mt-4 mb-2 text-[10.5px] font-bold uppercase tracking-wider"
                style={{ color: "var(--text-muted)" }}
              >
                Ikon Minimalis ({NAV_MENU_OPTIONS[activeIconTab].label})
              </p>
              <div className="grid grid-cols-5 gap-2">
                {NAV_MENU_OPTIONS[activeIconTab].options.map((opt) => {
                  const IconComp = opt.icon;
                  if (!IconComp) return null;
                  const selected = currentNavIcons[activeIconTab] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectNavIcon(activeIconTab, opt.id)}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2.5 text-center transition"
                      style={{
                        backgroundColor: selected
                          ? "var(--accent-soft)"
                          : "var(--bg-surface)",
                        color: selected
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                        border: `1.5px solid ${
                          selected
                            ? "var(--accent-color)"
                            : "var(--border-subtle)"
                        }`,
                      }}
                    >
                      <IconComp className="h-4.5 w-4.5" />
                      <span className="truncate text-[10px] font-semibold">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right: Frozen / Sticky Live Preview Card & System Status */}
        <div className="space-y-5 lg:sticky lg:top-6 lg:col-span-5 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto lg:pr-0.5">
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

              {/* Mini Navigation Bar Preview (All 10 Menus) */}
              <div
                className="mt-4 grid grid-cols-5 gap-1 rounded-2xl p-1.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                {NAV_KEYS.map((key, idx) => {
                  const isActive = idx === 0;
                  return (
                    <div
                      key={key}
                      className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[9px] font-bold"
                      style={{
                        backgroundColor: isActive
                          ? "var(--accent-soft)"
                          : "transparent",
                        color: isActive
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                      }}
                    >
                      <NavIconView
                        menuKey={key}
                        navIcons={currentNavIcons}
                        className="h-3.5 w-3.5"
                        emojiClassName="text-[13px] leading-none"
                      />
                      <span className="truncate">
                        {NAV_MENU_OPTIONS[key].label}
                      </span>
                    </div>
                  );
                })}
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
