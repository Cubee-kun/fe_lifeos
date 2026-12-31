"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarHeart,
  CalendarPlus,
  Download,
  Droplets,
  HeartPulse,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import { buildGoogleCalendarUrl, downloadIcsFile } from "@/lib/calendarExport";
import type { PeriodLog } from "@/types/lifeos";

const SYMPTOM_OPTIONS = [
  "Kram Perut",
  "Mood Swing",
  "Lelah / Ngantuk",
  "Sakit Kepala",
  "Kembung",
  "Nyeri Punggung",
  "Craving Manis",
  "Jerawat",
  "Nyaman / Baik",
];

function addDays(dateStr: string, days: number): Date {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d;
}

function diffDays(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / (1000 * 60 * 60 * 24));
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function HealthMenstruationContent() {
  const { currentUser } = useLifeOs();
  const { items: periodLogs, addItem, deleteItem } =
    useModuleCollection<PeriodLog>({
      table: "period_logs",
      cacheKey: "lifeos_period_logs_v1",
      orderBy: "start_date",
      ascending: false,
    });

  // Form state
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState("");
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [flowLevel, setFlowLevel] = useState<"ringan" | "sedang" | "deras">(
    "sedang"
  );
  const [painLevel, setPainLevel] = useState(1);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  // Daily Water Intake Counter (local per day)
  const [waterGlasses, setWaterGlasses] = useState(0);
  const waterKey = `lifeos_water_${todayKey()}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(waterKey);
    if (saved) setWaterGlasses(Number(saved) || 0);
  }, [waterKey]);

  const updateWater = (next: number) => {
    const clamped = Math.max(0, Math.min(16, next));
    setWaterGlasses(clamped);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(waterKey, String(clamped));
    }
  };

  // Hitung rata-rata panjang siklus otomatis dari riwayat
  const cycleStats = useMemo(() => {
    if (periodLogs.length === 0) return null;

    const sorted = [...periodLogs].sort((a, b) =>
      b.start_date.localeCompare(a.start_date)
    );
    const latest = sorted[0];

    let avgCycle = latest.cycle_length || 28;
    if (sorted.length >= 2) {
      const diffs: number[] = [];
      for (let i = 0; i < sorted.length - 1; i++) {
        const d = diffDays(
          new Date(`${sorted[i].start_date}T00:00:00`),
          new Date(`${sorted[i + 1].start_date}T00:00:00`)
        );
        if (d >= 18 && d <= 45) diffs.push(d);
      }
      if (diffs.length > 0) {
        avgCycle = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
      }
    }

    const avgPeriod = latest.period_length || 5;
    const today = new Date();
    const lastStart = new Date(`${latest.start_date}T00:00:00`);
    const dayInCycle = diffDays(today, lastStart) + 1;

    const nextPeriodDate = addDays(latest.start_date, avgCycle);
    const daysUntilNext = diffDays(nextPeriodDate, today);

    // Estimasi Ovulasi (~14 hari sebelum haid berikutnya)
    const ovulationDate = addDays(latest.start_date, Math.max(10, avgCycle - 14));
    const fertileStart = addDays(latest.start_date, Math.max(6, avgCycle - 19));
    const fertileEnd = addDays(latest.start_date, Math.max(11, avgCycle - 13));

    // Tentukan Fase Siklus Saat Ini
    let phaseName = "Fase Folikuler";
    let phaseTip =
      "Energi mulai meningkat — waktu yang pas untuk fokus belajar, olahraga, dan produktivitas!";
    let phaseColor = "#0ea5e9";

    if (dayInCycle >= 1 && dayInCycle <= avgPeriod) {
      phaseName = "Fase Menstruasi";
      phaseTip =
        "Perbanyak minum air hangat, istirahat cukup, kompres hangat bila kram, dan jangan memaksakan diri 💗";
      phaseColor = "#e11d48";
    } else if (dayInCycle >= avgCycle - 16 && dayInCycle <= avgCycle - 12) {
      phaseName = "Fase Ovulasi (Masa Subur)";
      phaseTip =
        "Stamina dan mood biasanya di titik terbaik. Cocok untuk olahraga atau quality time bersama!";
      phaseColor = "#10b981";
    } else if (dayInCycle > avgCycle - 12) {
      phaseName = "Fase Luteal (Menjelang Haid)";
      phaseTip =
        "Wajar jika terasa lebih sensitif atau cepat lelah (PMS). Kurangi kafein, tidur lebih awal, dan manjakan diri 🌷";
      phaseColor = "#8b5cf6";
    }

    return {
      latest,
      avgCycle,
      avgPeriod,
      dayInCycle,
      nextPeriodDate,
      daysUntilNext,
      ovulationDate,
      fertileStart,
      fertileEnd,
      phaseName,
      phaseTip,
      phaseColor,
    };
  }, [periodLogs]);

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const handleAddPeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate) return;

    const computedPeriodLen =
      endDate && endDate >= startDate
        ? diffDays(
            new Date(`${endDate}T00:00:00`),
            new Date(`${startDate}T00:00:00`)
          ) + 1
        : periodLength;

    const record: PeriodLog = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `period-${Date.now()}`,
      user_id: currentUser?.id ?? null,
      start_date: startDate,
      end_date: endDate || null,
      cycle_length: cycleLength,
      period_length: computedPeriodLen,
      flow_level: flowLevel,
      pain_level: painLevel,
      symptoms,
      notes: notes.trim(),
      created_at: new Date().toISOString(),
    };

    await addItem(record);
    setSymptoms([]);
    setNotes("");
    setEndDate("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="accent-soft-badge mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
          <HeartPulse className="h-3.5 w-3.5" />
          <span>Health · Jadwal Menstruasi &amp; Self-Care</span>
        </div>
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          Tracker Menstruasi &amp; Kesehatan
        </h1>
        <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
          Pantau jadwal haid, prediksi siklus berikutnya, masa subur, gejala
          harian, dan asupan air minum.
        </p>
      </div>

      {/* Top Overview Grid: Cycle Prediction + Water Intake */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cycle Prediction Hero Card */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-8">
          {cycleStats ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                    style={{
                      backgroundColor: `${cycleStats.phaseColor}1f`,
                      color: cycleStats.phaseColor,
                    }}
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>{cycleStats.phaseName}</span>
                  </span>

                  <h2
                    className="mt-2.5 text-xl font-bold sm:text-2xl"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {cycleStats.daysUntilNext > 0
                      ? `${cycleStats.daysUntilNext} hari lagi menuju prediksi haid`
                      : cycleStats.daysUntilNext === 0
                        ? "Prediksi hari pertama haid hari ini 🌷"
                        : `Terlambat ${Math.abs(cycleStats.daysUntilNext)} hari dari prediksi`}
                  </h2>
                  <p
                    className="mt-1 text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Hari siklus ke-<strong>{Math.max(1, cycleStats.dayInCycle)}</strong> ·
                    Rata-rata siklus <strong>{cycleStats.avgCycle} hari</strong> ·
                    Durasi haid <strong>{cycleStats.avgPeriod} hari</strong>
                  </p>
                </div>

                {/* Export Next Period Reminder */}
                <div className="flex items-center gap-1.5">
                  <a
                    href={buildGoogleCalendarUrl({
                      title: "Prediksi Jadwal Menstruasi",
                      description:
                        "Pengingat prediksi hari pertama menstruasi dari LifeOS Health Tracker.",
                      startDate: cycleStats.nextPeriodDate,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="accent-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Google Cal</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadIcsFile({
                        title: "Prediksi Jadwal Menstruasi",
                        description:
                          "Pengingat prediksi hari pertama menstruasi dari LifeOS Health Tracker.",
                        startDate: cycleStats.nextPeriodDate,
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.ics</span>
                  </button>
                </div>
              </div>

              {/* 3 Prediction Stat Boxes */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <p className="text-[10.5px] font-bold uppercase text-rose-500">
                    Prediksi Haid Berikutnya
                  </p>
                  <p
                    className="mt-1 text-sm font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {cycleStats.nextPeriodDate.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <div
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <p className="text-[10.5px] font-bold uppercase text-emerald-500">
                    Estimasi Masa Subur
                  </p>
                  <p
                    className="mt-1 text-sm font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {cycleStats.fertileStart.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    –{" "}
                    {cycleStats.fertileEnd.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                    })}
                  </p>
                </div>

                <div
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <p className="text-[10.5px] font-bold uppercase text-violet-500">
                    Estimasi Ovulasi
                  </p>
                  <p
                    className="mt-1 text-sm font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {cycleStats.ovulationDate.toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                    })}
                  </p>
                </div>
              </div>

              {/* Self-care Tip */}
              <div
                className="rounded-2xl p-3.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: `${cycleStats.phaseColor}14`,
                  color: "var(--text-primary)",
                  border: `1px solid ${cycleStats.phaseColor}33`,
                }}
              >
                <strong>Tips Self-Care:</strong> {cycleStats.phaseTip}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <CalendarHeart
                className="mb-2.5 h-10 w-10"
                style={{ color: "var(--accent-color)" }}
              />
              <h2
                className="text-base font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Catat Siklus Pertama untuk Prediksi Otomatis
              </h2>
              <p
                className="mt-1 max-w-md text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Masukkan tanggal mulai haid terakhirmu pada formulir di bawah,
                dan LifeOS akan otomatis menghitung prediksi haid berikutnya,
                masa subur, dan fase siklusmu.
              </p>
            </div>
          )}
        </section>

        {/* Daily Water Intake Card with Animated Water Glass */}
        <section className="surface-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-sky-500" />
                <h2
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Water
                </h2>
              </div>
              <span className="text-xs font-bold text-sky-500">
                {waterGlasses} of 8 cups
              </span>
            </div>

            {/* Interactive Animated Glass Graphic */}
            <div className="my-4 flex justify-center">
              <div className="relative h-32 w-24">
                <svg viewBox="0 0 100 130" className="h-full w-full drop-shadow-sm">
                  <defs>
                    <clipPath id="lifeos-glass-clip">
                      <path d="M16 14 L84 14 L76 116 Q75 122 68 122 L32 122 Q25 122 24 116 Z" />
                    </clipPath>
                    <linearGradient id="lifeos-water-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.88" />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity="0.95" />
                    </linearGradient>
                  </defs>

                  {/* Glass background */}
                  <path
                    d="M16 14 L84 14 L76 116 Q75 122 68 122 L32 122 Q25 122 24 116 Z"
                    fill="rgba(255,255,255,0.45)"
                    stroke="rgba(148,163,184,0.45)"
                    strokeWidth="2.5"
                  />

                  {/* Dynamic Rising Water Fill */}
                  <g clipPath="url(#lifeos-glass-clip)">
                    <rect
                      x="10"
                      y={122 - Math.min(1, waterGlasses / 8) * 100}
                      width="80"
                      height={Math.min(1, waterGlasses / 8) * 104 + 10}
                      fill="url(#lifeos-water-grad)"
                      style={{ transition: "y 0.4s ease, height 0.4s ease" }}
                    />
                    {waterGlasses > 0 && (
                      <>
                        <circle
                          cx="38"
                          cy={126 - Math.min(1, waterGlasses / 8) * 55}
                          r="2.5"
                          fill="rgba(255,255,255,0.55)"
                        />
                        <circle
                          cx="58"
                          cy={126 - Math.min(1, waterGlasses / 8) * 72}
                          r="3.2"
                          fill="rgba(255,255,255,0.45)"
                        />
                        <circle
                          cx="50"
                          cy={126 - Math.min(1, waterGlasses / 8) * 38}
                          r="2"
                          fill="rgba(255,255,255,0.5)"
                        />
                      </>
                    )}
                  </g>

                  {/* Measurement Ticks */}
                  <line x1="68" y1="42" x2="77" y2="42" stroke="rgba(100,116,139,0.45)" strokeWidth="1.5" />
                  <line x1="67" y1="68" x2="76" y2="68" stroke="rgba(100,116,139,0.45)" strokeWidth="1.5" />
                  <line x1="66" y1="94" x2="75" y2="94" stroke="rgba(100,116,139,0.45)" strokeWidth="1.5" />
                </svg>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl p-2" style={{ backgroundColor: "var(--bg-primary)", border: "1px solid var(--border-subtle)" }}>
              <button
                type="button"
                onClick={() => updateWater(waterGlasses - 1)}
                className="cursor-pointer rounded-xl p-2 transition hover:opacity-80"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-primary)",
                }}
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="text-center">
                <span
                  className="text-sm font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {waterGlasses} gelas
                </span>
                <p className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  Target 8 gelas / hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateWater(waterGlasses + 1)}
                className="accent-btn cursor-pointer rounded-xl p-2"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p
            className="mt-3 text-center text-[11px] font-semibold"
            style={{ color: "var(--text-secondary)" }}
          >
            {waterGlasses >= 8
              ? "Target minum hari ini tercapai! 💧✨"
              : `Kurang ${8 - waterGlasses} gelas lagi hari ini`}
          </p>
        </section>
      </div>

      {/* Form Catat Siklus + Riwayat */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <form
          onSubmit={(e) => void handleAddPeriod(e)}
          className="surface-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-6"
        >
          <h2
            className="text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Catat Jadwal Menstruasi Baru
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Tanggal Mulai *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Tanggal Selesai (Opsional)
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Panjang Siklus (hari)
              </label>
              <input
                type="number"
                min={20}
                max={45}
                value={cycleLength}
                onChange={(e) => setCycleLength(Number(e.target.value))}
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Durasi Haid (hari)
              </label>
              <input
                type="number"
                min={2}
                max={12}
                value={periodLength}
                onChange={(e) => setPeriodLength(Number(e.target.value))}
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Aliran & Tingkat Nyeri */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Aliran
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["ringan", "sedang", "deras"] as const).map((lvl) => {
                  const active = flowLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFlowLevel(lvl)}
                      className="cursor-pointer rounded-xl py-2 text-xs font-bold capitalize"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-color)"
                          : "var(--bg-primary)",
                        color: active
                          ? "var(--accent-contrast)"
                          : "var(--text-secondary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span style={{ color: "var(--text-secondary)" }}>
                  Tingkat Nyeri
                </span>
                <span style={{ color: "var(--accent-color)" }}>
                  {painLevel}/5
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                value={painLevel}
                onChange={(e) => setPainLevel(Number(e.target.value))}
                className="w-full cursor-pointer accent-[var(--accent-color)]"
              />
            </div>
          </div>

          {/* Gejala */}
          <div>
            <label
              className="mb-1.5 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Gejala &amp; Mood
            </label>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOM_OPTIONS.map((sym) => {
                const active = symptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
                    style={{
                      backgroundColor: active
                        ? "var(--accent-soft)"
                        : "var(--bg-primary)",
                      color: active
                        ? "var(--accent-color)"
                        : "var(--text-secondary)",
                      border: `1px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
                    }}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              className="mb-1 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Catatan Tambahan
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Minum jamu kunyit asam, butuh istirahat lebih..."
              className="input-field w-full resize-none px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="accent-btn w-full cursor-pointer rounded-2xl py-2.5 text-xs font-bold shadow-sm"
          >
            Simpan Catatan Siklus
          </button>
        </form>

        {/* Riwayat Siklus */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-6">
          <h2
            className="mb-4 text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Riwayat Siklus Menstruasi ({periodLogs.length})
          </h2>

          {periodLogs.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-8 text-center"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                Belum ada riwayat siklus tersimpan.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {periodLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    borderLeft: "4px solid #e11d48",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className="text-sm font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {new Date(`${log.start_date}T00:00:00`).toLocaleDateString(
                          "id-ID",
                          { day: "numeric", month: "long", year: "numeric" }
                        )}
                        {log.end_date
                          ? ` – ${new Date(`${log.end_date}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`
                          : ""}
                      </p>
                      <p
                        className="mt-0.5 text-[11px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Aliran: <strong className="capitalize">{log.flow_level}</strong>{" "}
                        · Nyeri: <strong>{log.pain_level}/5</strong> · Durasi{" "}
                        <strong>{log.period_length} hr</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteItem(log.id)}
                      className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {log.symptoms && log.symptoms.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {log.symptoms.map((sym) => (
                        <span
                          key={sym}
                          className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {sym}
                        </span>
                      ))}
                    </div>
                  )}

                  {log.notes && (
                    <p
                      className="mt-2 text-xs italic"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      &ldquo;{log.notes}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function HealthPage() {
  return (
    <AppShell>
      <HealthMenstruationContent />
    </AppShell>
  );
}
