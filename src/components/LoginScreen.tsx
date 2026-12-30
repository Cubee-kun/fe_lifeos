"use client";

import React from "react";
import { AlertCircle, Heart, ShieldCheck, Sparkles, User } from "lucide-react";
import { useLifeOs } from "@/context/LifeOsContext";
import { DREAM_META, type DreamTag } from "@/types/lifeos";

const DREAM_ORDER: DreamTag[] = ["D", "R", "E", "A", "M"];

export function LoginScreen() {
  const { isSupabaseReady, authError, signInWithGoogle, signInDemo } =
    useLifeOs();

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10"
      style={{ backgroundColor: "var(--bg-primary)" }}
    >
      {/* Subtle warm radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: "var(--accent-color)" }}
      />

      <div className="surface-card relative z-10 w-full max-w-md rounded-3xl p-7 sm:p-9">
        {/* LifeOS Logo & Brand */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex items-center justify-center">
            <img
              src="/logo.png"
              alt="LifeOS Logo"
              className="h-16 w-auto object-contain sm:h-20"
            />
          </div>

          <div className="accent-soft-badge mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>DREAM 2027 · Couple Goal &amp; Life Tracker</span>
          </div>

          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: "var(--text-primary)" }}
          >
            Rencanakan 2027 Bersama
          </h1>

          <p
            className="mt-2.5 max-w-sm text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            &ldquo;Mimpi besar menjadi nyata ketika kita menyusunnya dengan
            disiplin, merawatnya dalam rutinitas, dan melangkah bersama setiap
            minggu.&rdquo;
          </p>

          {/* DREAM Motto Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
            {DREAM_ORDER.map((tag) => {
              const meta = DREAM_META[tag];
              return (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <span
                    className="font-extrabold"
                    style={{ color: meta.badgeColor }}
                  >
                    {meta.tag}
                  </span>
                  <span>{meta.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Auth Error Notice */}
        {authError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="leading-relaxed">{authError}</p>
          </div>
        )}

        {/* Primary Google OAuth Button */}
        <div className="mt-7 space-y-3">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="accent-btn flex w-full cursor-pointer items-center justify-center gap-3 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-sm transition active:scale-[0.99]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.76 4.34-5.27 4.34-3.17 0-5.76-2.63-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.45C16.79 4.1 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div
            className="flex flex-col items-center justify-center gap-1 text-center text-[11px]"
            style={{ color: "var(--text-muted)" }}
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Akses privat khusus 2 email pasangan (Whitelist RLS)</span>
            </div>
            <span>Otomatis sinkron dengan Google Calendar saat login</span>
          </div>
        </div>

        {/* Interactive Demo Mode (aktif otomatis bila .env.local Supabase belum diisi) */}
        {!isSupabaseReady && (
          <div
            className="mt-6 rounded-2xl p-4"
            style={{
              backgroundColor: "var(--bg-primary)",
              border: "1px dashed var(--border-strong)",
            }}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span
                className="text-xs font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Mode Pratinjau Pasangan (Lokal)
              </span>
              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                Ready to Try
              </span>
            </div>
            <p
              className="mb-3 text-[11px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Supabase belum terhubung di <code>.env.local</code>. Pilih akun
              pasangan di bawah untuk langsung mencoba seluruh fitur &amp; tema
              unik per pengguna:
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => signInDemo("partner_a")}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <User className="h-3.5 w-3.5 text-indigo-500" />
                <span>Partner A (Aku)</span>
              </button>
              <button
                type="button"
                onClick={() => signInDemo("partner_b")}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <Heart className="h-3.5 w-3.5 text-rose-500" />
                <span>Partner B (Kamu)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <p
        className="mt-6 flex items-center gap-1.5 text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        <img src="/icon.png" alt="LifeOS Icon" className="h-4 w-4 rounded" />
        <span>LifeOS v2.0 · Dibuat dengan ❤️ untuk perjalanan 2027</span>
      </p>
    </div>
  );
}
