"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ListChecks,
  Plus,
  Trash2,
} from "lucide-react";
import { useLifeOs } from "@/context/LifeOsContext";
import {
  DREAM_META,
  type DreamTag,
  type GoalScope,
} from "@/types/lifeos";

const DREAM_TAGS: DreamTag[] = ["D", "R", "E", "A", "M"];

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function DailyTasklistCard() {
  const {
    dailyTasks,
    scopeFilter,
    addDailyTask,
    toggleDailyTask,
    deleteDailyTask,
  } = useLifeOs();

  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [title, setTitle] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [scope, setScope] = useState<GoalScope>("me");
  const [dreamTag, setDreamTag] = useState<DreamTag>("D");

  const dateKey = formatDateKey(selectedDate);
  const todayKey = formatDateKey(new Date());
  const isToday = dateKey === todayKey;

  const tasksForDay = useMemo(() => {
    return dailyTasks
      .filter((t) => {
        if (t.task_date !== dateKey) return false;
        if (scopeFilter !== "all" && t.scope !== scopeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.is_completed !== b.is_completed) {
          return Number(a.is_completed) - Number(b.is_completed);
        }
        if (a.time_slot && b.time_slot) {
          return a.time_slot.localeCompare(b.time_slot);
        }
        if (a.time_slot) return -1;
        if (b.time_slot) return 1;
        return a.created_at.localeCompare(b.created_at);
      });
  }, [dailyTasks, dateKey, scopeFilter]);

  const completedCount = tasksForDay.filter((t) => t.is_completed).length;
  const totalCount = tasksForDay.length;
  const percent =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const stepDay = (delta: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + delta);
    setSelectedDate(next);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addDailyTask({
      title: title.trim(),
      task_date: dateKey,
      scope: scopeFilter === "all" ? scope : scopeFilter,
      dream_tag: dreamTag,
      time_slot: timeSlot || null,
    });
    setTitle("");
    setTimeSlot("");
  };

  return (
    <section className="surface-card rounded-3xl p-5 sm:p-6">
      {/* Header & Date Navigator */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent-color)",
            }}
          >
            <ListChecks className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2
                className="text-base font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Tasklist &amp; Checkbox Harian
              </h2>
              <span className="accent-soft-badge rounded-full px-2 py-0.5 text-[10.5px] font-bold">
                {completedCount}/{totalCount} ({percent}%)
              </span>
            </div>
            <p
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Catat dan centang tugas harianmu langsung di sini
            </p>
          </div>
        </div>

        {/* Date Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => stepDay(-1)}
            className="cursor-pointer rounded-xl p-1.5 transition hover:opacity-80"
            style={{
              backgroundColor: "var(--bg-elevated)",
              color: "var(--text-secondary)",
            }}
            title="Hari sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(new Date())}
            className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition"
            style={{
              backgroundColor: isToday
                ? "var(--accent-soft)"
                : "var(--bg-primary)",
              color: isToday ? "var(--accent-color)" : "var(--text-primary)",
              border: `1px solid ${isToday ? "var(--accent-border)" : "var(--border-subtle)"}`,
            }}
          >
            {isToday
              ? `Hari Ini · ${selectedDate.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}`
              : selectedDate.toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
          </button>
          <button
            type="button"
            onClick={() => stepDay(1)}
            className="cursor-pointer rounded-xl p-1.5 transition hover:opacity-80"
            style={{
              backgroundColor: "var(--bg-elevated)",
              color: "var(--text-secondary)",
            }}
            title="Hari berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Daily Progress Bar */}
      <div
        className="mt-4 h-2 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: "var(--bg-elevated)" }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${percent}%`,
            backgroundColor:
              percent === 100 && totalCount > 0
                ? "#16a34a"
                : "var(--accent-color)",
          }}
        />
      </div>

      {/* Quick Inline Add Task Form */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="mt-4 space-y-2.5 rounded-2xl p-3"
        style={{
          backgroundColor: "var(--bg-primary)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tulis tugas hari ini lalu tekan Enter..."
            className="input-field flex-1 px-3.5 py-2 text-xs sm:text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              title="Jam (opsional)"
              className="input-field w-28 px-2.5 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={!title.trim()}
              className="accent-btn inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Quick Scope Selector */}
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
                  className="cursor-pointer rounded-lg px-2 py-1 text-[10.5px] font-bold transition"
                  style={{
                    backgroundColor: active
                      ? "var(--accent-soft)"
                      : "var(--bg-surface)",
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

          {/* Quick DREAM Tag Selector */}
          <div className="flex items-center gap-1">
            {DREAM_TAGS.map((tag) => {
              const meta = DREAM_META[tag];
              const active = dreamTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDreamTag(tag)}
                  title={`${meta.tag} — ${meta.label}`}
                  className="h-6 w-6 cursor-pointer rounded-lg text-[10.5px] font-bold transition"
                  style={{
                    backgroundColor: active
                      ? `${meta.badgeColor}24`
                      : "var(--bg-surface)",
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

      {/* Checkbox Task List */}
      <div className="mt-4 space-y-2">
        {tasksForDay.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed px-4 py-6 text-center"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <p
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Belum ada tasklist untuk tanggal ini. Tambahkan 1–3 tugas utama di
              atas!
            </p>
          </div>
        ) : (
          tasksForDay.map((task) => {
            const dream = DREAM_META[task.dream_tag];
            return (
              <div
                key={task.id}
                className="group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition"
                style={{
                  backgroundColor: "var(--bg-primary)",
                  border: `1px solid ${
                    task.is_completed
                      ? "var(--accent-border)"
                      : "var(--border-subtle)"
                  }`,
                  opacity: task.is_completed ? 0.72 : 1,
                }}
              >
                {/* Custom Checkbox */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.is_completed}
                  onClick={() => void toggleDailyTask(task)}
                  className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition active:scale-90"
                  style={{
                    backgroundColor: task.is_completed
                      ? "var(--accent-color)"
                      : "transparent",
                    borderColor: task.is_completed
                      ? "var(--accent-color)"
                      : "var(--border-strong)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  {task.is_completed && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </button>

                {/* Task Content */}
                <div
                  onClick={() => void toggleDailyTask(task)}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <p
                    className={`text-xs font-semibold sm:text-sm ${
                      task.is_completed ? "line-through" : ""
                    }`}
                    style={{
                      color: task.is_completed
                        ? "var(--text-muted)"
                        : "var(--text-primary)",
                    }}
                  >
                    {task.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {task.time_slot && (
                      <span
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {task.time_slot}
                      </span>
                    )}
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
                        color: "var(--text-muted)",
                      }}
                    >
                      {task.scope === "couple"
                        ? "Kita"
                        : task.scope === "me"
                          ? "Aslam"
                          : "Bela"}
                    </span>
                  </div>
                </div>

                {/* Delete */}
                <button
                  type="button"
                  onClick={() => void deleteDailyTask(task.id)}
                  className="cursor-pointer rounded-lg p-1.5 text-rose-500 opacity-70 transition hover:bg-rose-500/10 hover:opacity-100"
                  title="Hapus tugas"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
