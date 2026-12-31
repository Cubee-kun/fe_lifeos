"use client";

import React, { useMemo } from "react";
import { CheckCircle2, Circle, ListTodo, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DailyTasklistCard } from "@/components/DailyTasklistCard";
import { useLifeOs } from "@/context/LifeOsContext";
import { DREAM_META } from "@/types/lifeos";

function TodoPageContent() {
  const { dailyTasks, scopeFilter, toggleDailyTask, deleteDailyTask } =
    useLifeOs();

  const scopedTasks = useMemo(() => {
    if (scopeFilter === "all") return dailyTasks;
    return dailyTasks.filter((t) => t.scope === scopeFilter);
  }, [dailyTasks, scopeFilter]);

  const total = scopedTasks.length;
  const completed = scopedTasks.filter((t) => t.is_completed).length;
  const pendingBacklog = useMemo(() => {
    return scopedTasks
      .filter((t) => !t.is_completed)
      .sort((a, b) => a.task_date.localeCompare(b.task_date));
  }, [scopedTasks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            To-do &amp; Checklist Harian
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Kelola seluruh daftar tugas harian dan pantau tugas yang belum
            selesai.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="accent-soft-badge rounded-full px-3 py-1 text-xs font-bold">
            {completed}/{total} Selesai
          </span>
          <span
            className="rounded-full px-3 py-1 text-xs font-bold"
            style={{
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            {pendingBacklog.length} Pending
          </span>
        </div>
      </div>

      {/* Main Interactive Daily Tasklist */}
      <DailyTasklistCard />

      {/* Pending Across All Dates */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <ListTodo
            className="h-4.5 w-4.5"
            style={{ color: "var(--accent-color)" }}
          />
          <div>
            <h2
              className="text-sm font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Semua Tugas Belum Selesai ({pendingBacklog.length})
            </h2>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Ringkasan seluruh tugas lintas tanggal yang masih menunggu
              dikerjakan
            </p>
          </div>
        </div>

        {pendingBacklog.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-6 text-center"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <p
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Keren! Tidak ada tugas yang tertunda 🎉
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {pendingBacklog.map((task) => {
              const dream = DREAM_META[task.dream_tag];
              return (
                <div
                  key={task.id}
                  className="flex items-center gap-3 rounded-2xl p-3"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void toggleDailyTask(task)}
                    className="shrink-0 cursor-pointer"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {task.is_completed ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Circle className="h-5 w-5" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {task.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[10px]">
                      <span style={{ color: "var(--text-muted)" }}>
                        {new Date(`${task.task_date}T00:00:00`).toLocaleDateString(
                          "id-ID",
                          { day: "numeric", month: "short" }
                        )}
                        {task.time_slot ? ` · ${task.time_slot}` : ""}
                      </span>
                      <span
                        className="font-bold"
                        style={{ color: dream.badgeColor }}
                      >
                        {dream.tag} · {dream.label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteDailyTask(task.id)}
                    className="cursor-pointer rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default function TodoPage() {
  return (
    <AppShell>
      <TodoPageContent />
    </AppShell>
  );
}
