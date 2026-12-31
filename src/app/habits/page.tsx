"use client";

import React, { useMemo, useState } from "react";
import { Check, Flame, Plus, Repeat, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useLifeOs } from "@/context/LifeOsContext";
import { useModuleCollection } from "@/hooks/useModuleCollection";
import {
  DREAM_META,
  type DreamTag,
  type GoalScope,
  type HabitItem,
} from "@/types/lifeos";

const DREAM_TAGS: DreamTag[] = ["D", "R", "E", "A", "M"];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getLast7Days(): { key: string; label: string; dayNum: number; isToday: boolean }[] {
  const today = new Date();
  const todayKey = toDateKey(today);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    const key = toDateKey(d);
    return {
      key,
      label: d.toLocaleDateString("id-ID", { weekday: "short" }),
      dayNum: d.getDate(),
      isToday: key === todayKey,
    };
  });
}

function calculateStreak(completedDates: string[]): number {
  const set = new Set(completedDates);
  const cursor = new Date();
  let streak = 0;
  // Jika hari ini belum dicentang, cek mulai dari kemarin agar streak tidak langsung 0 di pagi hari
  if (!set.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (set.has(toDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function HabitsContent() {
  const { currentUser, scopeFilter } = useLifeOs();
  const { items: habits, addItem, updateItem, deleteItem } =
    useModuleCollection<HabitItem>({
      table: "habits",
      cacheKey: "lifeos_habits_v1",
      orderBy: "created_at",
      ascending: true,
    });

  const [title, setTitle] = useState("");
  const [scope, setScope] = useState<GoalScope>("me");
  const [dreamTag, setDreamTag] = useState<DreamTag>("R");
  const [targetPerWeek, setTargetPerWeek] = useState(5);

  const last7Days = useMemo(() => getLast7Days(), []);
  const todayKey = toDateKey(new Date());

  const visibleHabits = useMemo(() => {
    if (scopeFilter === "all") return habits;
    return habits.filter((h) => h.scope === scopeFilter);
  }, [habits, scopeFilter]);

  const doneTodayCount = visibleHabits.filter((h) =>
    (h.completed_dates ?? []).includes(todayKey)
  ).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const record: HabitItem = {
      id:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `habit-${Date.now()}`,
      user_id: currentUser?.id ?? null,
      scope: scopeFilter === "all" ? scope : scopeFilter,
      title: title.trim(),
      dream_tag: dreamTag,
      target_per_week: targetPerWeek,
      completed_dates: [],
      created_at: new Date().toISOString(),
    };
    await addItem(record);
    setTitle("");
  };

  const toggleDate = async (habit: HabitItem, dateKey: string) => {
    const current = habit.completed_dates ?? [];
    const exists = current.includes(dateKey);
    const next = exists
      ? current.filter((d) => d !== dateKey)
      : [...current, dateKey];
    await updateItem(habit.id, { completed_dates: next });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Habits Tracker
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Bangun kebiasaan baik setiap hari dan jaga streak konsistensi
            bersama.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="accent-soft-badge rounded-full px-3 py-1 text-xs font-bold">
            Hari Ini: {doneTodayCount}/{visibleHabits.length}
          </span>
        </div>
      </div>

      {/* Add Habit Form */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="surface-card space-y-3 rounded-3xl p-4 sm:p-5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tambah habit baru (misal: Minum 2L air, Skincare malam, Baca 10 halaman)..."
            className="input-field flex-1 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="accent-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-bold disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Habit</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Scope */}
            <div className="flex items-center gap-1">
              {(
                [
                  { id: "me", label: "Aslam" },
                  { id: "partner", label: "Bela" },
                  { id: "couple", label: "Kita" },
                ] as const
              ).map((opt) => {
                const active =
                  (scopeFilter === "all" ? scope : scopeFilter) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className="cursor-pointer rounded-xl px-2.5 py-1 text-[11px] font-bold"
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
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Target per week */}
            <select
              value={targetPerWeek}
              onChange={(e) => setTargetPerWeek(Number(e.target.value))}
              className="input-field px-2.5 py-1 text-xs font-semibold"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  Target {n}x / minggu
                </option>
              ))}
            </select>
          </div>

          {/* DREAM tags */}
          <div className="flex items-center gap-1">
            {DREAM_TAGS.map((tag) => {
              const meta = DREAM_META[tag];
              const active = dreamTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDreamTag(tag)}
                  className="h-7 w-7 cursor-pointer rounded-lg text-[11px] font-bold"
                  style={{
                    backgroundColor: active
                      ? `${meta.badgeColor}24`
                      : "var(--bg-primary)",
                    color: active ? meta.badgeColor : "var(--text-muted)",
                    border: `1px solid ${active ? meta.badgeColor : "var(--border-subtle)"}`,
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </form>

      {/* Habits 7-Day Grid */}
      {visibleHabits.length === 0 ? (
        <div
          className="surface-card flex flex-col items-center justify-center rounded-3xl border-dashed p-10 text-center"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <Repeat
            className="mb-2 h-8 w-8"
            style={{ color: "var(--text-muted)" }}
          />
          <p
            className="text-sm font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Belum ada Habit tercatat
          </p>
          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Mulai dari 3 kebiasaan sederhana seperti minum air, baca buku, atau
            olahraga ringan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleHabits.map((habit) => {
            const dates = habit.completed_dates ?? [];
            const streak = calculateStreak(dates);
            const doneThisWeek = last7Days.filter((d) =>
              dates.includes(d.key)
            ).length;
            const pct = Math.min(
              100,
              Math.round((doneThisWeek / habit.target_per_week) * 100)
            );
            const dream = DREAM_META[habit.dream_tag];

            return (
              <div
                key={habit.id}
                className="surface-card rounded-3xl p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: `${dream.badgeColor}1a`,
                          color: dream.badgeColor,
                        }}
                      >
                        {dream.tag} · {dream.label}
                      </span>
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {habit.scope === "couple"
                          ? "Kita"
                          : habit.scope === "me"
                            ? "Aslam"
                            : "Bela"}
                      </span>
                    </div>
                    <h3
                      className="mt-1.5 text-sm font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {habit.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-500">
                      <Flame className="h-3.5 w-3.5" />
                      <span>{streak} hr</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void deleteItem(habit.id)}
                      className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                      title="Hapus habit"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 7-Day Checkboxes */}
                <div className="mt-4 grid grid-cols-7 gap-1.5">
                  {last7Days.map((day) => {
                    const checked = dates.includes(day.key);
                    return (
                      <button
                        key={day.key}
                        type="button"
                        onClick={() => void toggleDate(habit, day.key)}
                        className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-2 transition active:scale-95"
                        style={{
                          backgroundColor: checked
                            ? "var(--accent-color)"
                            : "var(--bg-primary)",
                          color: checked
                            ? "var(--accent-contrast)"
                            : "var(--text-secondary)",
                          border: `1.5px solid ${
                            checked
                              ? "var(--accent-color)"
                              : day.isToday
                                ? "var(--accent-border)"
                                : "var(--border-subtle)"
                          }`,
                        }}
                      >
                        <span className="text-[9.5px] font-bold opacity-80">
                          {day.label}
                        </span>
                        <span className="flex h-5 w-5 items-center justify-center text-[11px] font-bold">
                          {checked ? (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          ) : (
                            day.dayNum
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Weekly Target Progress */}
                <div className="mt-3.5">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span style={{ color: "var(--text-muted)" }}>
                      Progres 7 hari terakhir: {doneThisWeek}/
                      {habit.target_per_week} hari
                    </span>
                    <span
                      className="font-bold"
                      style={{ color: "var(--accent-color)" }}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--bg-elevated)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          pct >= 100 ? "#16a34a" : "var(--accent-color)",
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function HabitsPage() {
  return (
    <AppShell>
      <HabitsContent />
    </AppShell>
  );
}
