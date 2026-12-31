"use client";

import React, { useMemo, useState } from "react";
import { Activity, Clock, Dumbbell, Flame, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import type { FitnessLog, GoalScope } from "@/types/lifeos";

const WORKOUT_TYPES = [
  "Lari",
  "Gym / Angkat Beban",
  "Yoga",
  "Pilates",
  "Jalan Kaki",
  "Bersepeda",
  "HIIT / Cardio",
  "Renang",
  "Badminton",
];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function FitnessContent() {
  const { currentUser, scopeFilter } = useLifeOs();
  const { items: logs, addItem, deleteItem } = useModuleCollection<FitnessLog>({
    table: "fitness_logs",
    cacheKey: "lifeos_fitness_logs_v1",
    orderBy: "activity_date",
    ascending: false,
  });

  const [activityDate, setActivityDate] = useState(todayKey);
  const [workoutType, setWorkoutType] = useState("Lari");
  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [calories, setCalories] = useState(200);
  const [intensity, setIntensity] = useState<"ringan" | "sedang" | "tinggi">(
    "sedang"
  );
  const [scope, setScope] = useState<GoalScope>("me");
  const [notes, setNotes] = useState("");

  const visibleLogs = useMemo(() => {
    if (scopeFilter === "all") return logs;
    return logs.filter((l) => l.scope === scopeFilter);
  }, [logs, scopeFilter]);

  // Statistik 7 hari terakhir
  const weeklyStats = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    cutoff.setHours(0, 0, 0, 0);
    const recent = visibleLogs.filter(
      (l) => new Date(`${l.activity_date}T00:00:00`).getTime() >= cutoff.getTime()
    );
    const totalMinutes = recent.reduce((acc, l) => acc + l.duration_minutes, 0);
    const totalCalories = recent.reduce((acc, l) => acc + l.calories, 0);
    return {
      sessions: recent.length,
      totalMinutes,
      totalCalories,
      weeklyGoalPct: Math.min(100, Math.round((totalMinutes / 150) * 100)),
    };
  }, [visibleLogs]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = title.trim() || `${workoutType} ${durationMinutes} menit`;
    const record: FitnessLog = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `fit-${Date.now()}`,
      user_id: currentUser?.id ?? null,
      scope: scopeFilter === "all" ? scope : scopeFilter,
      activity_date: activityDate,
      workout_type: workoutType,
      title: finalTitle,
      duration_minutes: durationMinutes,
      calories,
      intensity,
      notes: notes.trim(),
      created_at: new Date().toISOString(),
    };
    await addItem(record);
    setTitle("");
    setNotes("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1
          className="text-2xl font-bold tracking-tight"
          style={{ color: "var(--text-primary)" }}
        >
          Fitness &amp; Workout Tracker
        </h1>
        <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
          Catat aktivitas olahraga, durasi aktif, dan kalori terbakar untuk
          tubuh yang bugar di 2027.
        </p>
      </div>

      {/* Weekly KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-500">
            <Activity className="h-4 w-4" />
            <span>Sesi 7 Hari Terakhir</span>
          </div>
          <p
            className="mt-2 text-2xl font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            {weeklyStats.sessions}{" "}
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-muted)" }}
            >
              sesi
            </span>
          </p>
        </div>

        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-500">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span>Menit Aktif (Target 150m)</span>
            </span>
            <span>{weeklyStats.weeklyGoalPct}%</span>
          </div>
          <p
            className="mt-2 text-2xl font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            {weeklyStats.totalMinutes}{" "}
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-muted)" }}
            >
              menit
            </span>
          </p>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--bg-elevated)" }}
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${weeklyStats.weeklyGoalPct}%` }}
            />
          </div>
        </div>

        <div className="surface-card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
            <Flame className="h-4 w-4" />
            <span>Estimasi Kalori (7 Hari)</span>
          </div>
          <p
            className="mt-2 text-2xl font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            {weeklyStats.totalCalories.toLocaleString("id-ID")}{" "}
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-muted)" }}
            >
              kkal
            </span>
          </p>
        </div>
      </div>

      {/* Form + History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => void handleAdd(e)}
          className="surface-card space-y-4 rounded-3xl p-5 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2">
            <Dumbbell
              className="h-4.5 w-4.5"
              style={{ color: "var(--accent-color)" }}
            />
            <h2
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Catat Olahraga Baru
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Jenis Olahraga
              </label>
              <select
                value={workoutType}
                onChange={(e) => setWorkoutType(e.target.value)}
                className="input-field w-full px-3 py-2 text-xs font-semibold"
              >
                {WORKOUT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Tanggal
              </label>
              <input
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className="input-field w-full px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Judul Sesi (Opsional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Morning Run 5K bareng"
              className="input-field w-full px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Durasi (menit)
              </label>
              <input
                type="number"
                min={5}
                max={600}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="input-field w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Kalori (kkal)
              </label>
              <input
                type="number"
                min={0}
                max={5000}
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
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
                Intensitas
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(["ringan", "sedang", "tinggi"] as const).map((lvl) => {
                  const active = intensity === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setIntensity(lvl)}
                      className="cursor-pointer rounded-xl py-1.5 text-[11px] font-bold capitalize"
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
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: "var(--text-secondary)" }}
              >
                Peserta
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: "me", label: "Aslam" },
                    { id: "partner", label: "Bela" },
                    { id: "couple", label: "Kita" },
                  ] as const
                ).map((s) => {
                  const active =
                    (scopeFilter === "all" ? scope : scopeFilter) === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScope(s.id)}
                      className="cursor-pointer rounded-xl py-1.5 text-[11px] font-bold"
                      style={{
                        backgroundColor: active
                          ? "var(--accent-soft)"
                          : "var(--bg-primary)",
                        color: active
                          ? "var(--accent-color)"
                          : "var(--text-secondary)",
                        border: `1px solid ${active ? "var(--accent-border)" : "var(--border-subtle)"}`,
                      }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label
              className="mb-1 block text-xs font-bold"
              style={{ color: "var(--text-secondary)" }}
            >
              Catatan
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Pace 6:30, badan terasa segar!"
              className="input-field w-full px-3.5 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="accent-btn inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs font-bold"
          >
            <Plus className="h-4 w-4" />
            <span>Simpan Sesi Olahraga</span>
          </button>
        </form>

        {/* History */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <h2
            className="mb-4 text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Riwayat Aktivitas ({visibleLogs.length})
          </h2>

          {visibleLogs.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-8 text-center"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                Belum ada sesi olahraga tercatat. Yuk mulai sesi pertamamu!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {visibleLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="accent-soft-badge rounded-md px-2 py-0.5 text-[10px] font-bold">
                        {log.workout_type}
                      </span>
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold capitalize"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {log.intensity}
                      </span>
                      <span
                        className="text-[10.5px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {new Date(
                          `${log.activity_date}T00:00:00`
                        ).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p
                      className="mt-1.5 text-sm font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {log.title}
                    </p>
                    <p
                      className="mt-0.5 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {log.duration_minutes} menit · {log.calories} kkal
                      {log.notes ? ` · ${log.notes}` : ""}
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
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function FitnessPage() {
  return (
    <AppShell>
      <FitnessContent />
    </AppShell>
  );
}
