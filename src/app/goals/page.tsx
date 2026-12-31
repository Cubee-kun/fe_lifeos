"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarPlus,
  CheckCircle2,
  Circle,
  Download,
  GitBranch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { GoalFormModal } from "@/components/GoalFormModal";
import { useLifeOs, type QuickScopeFilter } from "@/context/LifeOsContext";
import { getImageObjectPosition } from "@/lib/convertToWebp";
import {
  DREAM_META,
  PRIORITY_META,
  STATUS_META,
  TIMEFRAME_META,
  type DreamTag,
  type Goal,
  type GoalPriority,
  type GoalTimeframe,
} from "@/types/lifeos";
import { buildGoogleCalendarUrl, downloadIcsFile } from "@/lib/calendarExport";

const TIMEFRAME_TABS: { id: "all" | GoalTimeframe; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "yearly", label: "Tahunan" },
  { id: "semiannual", label: "6 Bulan" },
  { id: "quarterly", label: "3 Bulan" },
  { id: "monthly", label: "1 Bulan" },
  { id: "weekly", label: "Mingguan" },
];

const DREAM_TAGS: DreamTag[] = ["D", "R", "E", "A", "M"];
const PRIORITIES: GoalPriority[] = ["primer", "sekunder", "tersier"];

function GoalsRoadmapContent() {
  const {
    goals,
    scopeFilter,
    setScopeFilter,
    toggleGoalDone,
    deleteGoal,
  } = useLifeOs();

  const [activeTimeframe, setActiveTimeframe] = useState<
    "all" | GoalTimeframe
  >("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | GoalPriority>(
    "all"
  );
  const [dreamFilter, setDreamFilter] = useState<"all" | DreamTag>("all");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const goalById = useMemo(
    () => new Map(goals.map((g) => [g.id, g])),
    [goals]
  );

  const filteredGoals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return goals.filter((g) => {
      if (scopeFilter !== "all" && g.scope !== scopeFilter) return false;
      if (activeTimeframe !== "all" && g.timeframe !== activeTimeframe)
        return false;
      if (priorityFilter !== "all" && g.priority !== priorityFilter)
        return false;
      if (dreamFilter !== "all" && g.dream_tag !== dreamFilter) return false;
      if (
        q &&
        !g.title.toLowerCase().includes(q) &&
        !g.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [goals, scopeFilter, activeTimeframe, priorityFilter, dreamFilter, search]);

  const handleOpenCreate = () => {
    setEditingGoal(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Goals &amp; Roadmap 2027
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Pecah visi tahunan menjadi langkah 6 bulanan, kuartalan, bulanan,
            hingga kebiasaan mingguan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-extrabold shadow-sm transition"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Target</span>
        </button>
      </div>

      {/* Horizontal Timeframe Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {TIMEFRAME_TABS.map((tab) => {
          const active = activeTimeframe === tab.id;
          const count =
            tab.id === "all"
              ? goals.length
              : goals.filter((g) => g.timeframe === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTimeframe(tab.id)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition"
              style={{
                backgroundColor: active
                  ? "var(--accent-color)"
                  : "var(--bg-surface)",
                color: active
                  ? "var(--accent-contrast)"
                  : "var(--text-secondary)",
                border: `1px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
              }}
            >
              <span>{tab.label}</span>
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px]"
                style={{
                  backgroundColor: active
                    ? "rgba(255,255,255,0.2)"
                    : "var(--bg-elevated)",
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Bar (Scope, Priority, DREAM Tag, Search) */}
      <div className="surface-card flex flex-col gap-3 rounded-2xl p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Scope */}
          <div className="flex items-center gap-1">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "me", label: "Aslam" },
                { id: "partner", label: "Bela" },
                { id: "couple", label: "Kita" },
              ] as { id: QuickScopeFilter; label: string }[]
            ).map((s) => {
              const active = scopeFilter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScopeFilter(s.id)}
                  className="cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition"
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

          {/* Priority dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "all" | GoalPriority)
            }
            className="input-field px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">Semua Prioritas</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_META[p].label} ({PRIORITY_META[p].subtitle})
              </option>
            ))}
          </select>

          {/* DREAM tag filter */}
          <select
            value={dreamFilter}
            onChange={(e) =>
              setDreamFilter(e.target.value as "all" | DreamTag)
            }
            className="input-field px-2.5 py-1.5 text-xs font-semibold"
          >
            <option value="all">Semua DREAM</option>
            {DREAM_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag} — {DREAM_META[tag].label}
              </option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative w-full lg:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari target 2027..."
            className="input-field w-full py-1.5 pr-3 pl-8 text-xs"
          />
        </div>
      </div>

      {/* Multi-Column Goal Grid (2–3 kolom di desktop) */}
      {filteredGoals.length === 0 ? (
        <div
          className="surface-card flex flex-col items-center justify-center rounded-3xl border-dashed p-10 text-center"
          style={{ borderColor: "var(--border-strong)" }}
        >
          <p
            className="text-sm font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Belum ada target yang cocok dengan filter ini
          </p>
          <p
            className="mt-1 text-xs"
            style={{ color: "var(--text-secondary)" }}
          >
            Tambahkan target baru atau ubah filter kerangka waktu &amp; prioritas.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="accent-btn mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Buat Target Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGoals.map((goal) => {
            const prio = PRIORITY_META[goal.priority];
            const dream = DREAM_META[goal.dream_tag];
            const status = STATUS_META[goal.status];
            const tf = TIMEFRAME_META[goal.timeframe];
            const parentGoal = goal.parent_goal_id
              ? goalById.get(goal.parent_goal_id)
              : null;
            const isDone = goal.status === "done";

            return (
              <article
                key={goal.id}
                className="surface-card flex flex-col justify-between overflow-hidden rounded-3xl transition hover:-translate-y-0.5"
              >
                {/* Optional Vision Board WebP Image (ikuti rasio potret/landscape, anti penyet) */}
                {goal.image_url && (
                  <div className="flex max-h-72 w-full items-center justify-center overflow-hidden bg-black/5">
                    <img
                      src={goal.image_url}
                      alt={goal.title}
                      className="max-h-72 w-full object-cover"
                      style={{
                        objectPosition: getImageObjectPosition(goal.image_url),
                      }}
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-lg px-2 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: prio.bg,
                          color: prio.color,
                        }}
                      >
                        {prio.label}
                      </span>
                      <span
                        className="rounded-lg px-2 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: `${dream.badgeColor}1a`,
                          color: dream.badgeColor,
                        }}
                      >
                        {dream.tag} · {dream.label}
                      </span>
                      <span
                        className="rounded-lg px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {tf.shortLabel}
                      </span>
                    </div>

                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-color)",
                      }}
                    >
                      {goal.scope === "couple"
                        ? "Kita"
                        : goal.scope === "me"
                          ? "Aslam"
                          : "Bela"}
                    </span>
                  </div>

                  {/* Parent hierarchy indicator */}
                  {parentGoal && (
                    <div
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-semibold"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <GitBranch className="h-3 w-3 shrink-0" />
                      <span className="truncate">Induk: {parentGoal.title}</span>
                    </div>
                  )}

                  {/* Title & Quick Toggle */}
                  <div className="mt-2.5 flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleGoalDone(goal)}
                      className="mt-0.5 shrink-0 cursor-pointer transition hover:scale-110"
                      style={{
                        color: isDone
                          ? "var(--accent-color)"
                          : "var(--text-muted)",
                      }}
                      title={
                        isDone ? "Tandai belum selesai" : "Tandai selesai"
                      }
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-sm font-extrabold leading-snug ${
                          isDone ? "line-through opacity-60" : ""
                        }`}
                        style={{ color: "var(--text-primary)" }}
                      >
                        {goal.title}
                      </h3>
                      {goal.description && (
                        <p
                          className="mt-1 line-clamp-2 text-xs leading-relaxed"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {goal.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span
                        className="rounded-md px-1.5 py-0.5 font-bold"
                        style={{
                          backgroundColor: status.bg,
                          color: status.color,
                        }}
                      >
                        {status.label}
                      </span>
                      <span
                        className="font-extrabold"
                        style={{ color: "var(--accent-color)" }}
                      >
                        {goal.progress}%
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${goal.progress}%`,
                          backgroundColor: "var(--accent-color)",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div
                  className="flex items-center justify-between gap-2 border-t px-4 py-2.5 text-[11px]"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-primary)",
                  }}
                >
                  <span style={{ color: "var(--text-muted)" }}>
                    {goal.due_date
                      ? `Due: ${new Date(goal.due_date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`
                      : "Tanpa tenggat"}
                  </span>

                  <div className="flex items-center gap-1">
                    {goal.due_date && (
                      <>
                        <a
                          href={buildGoogleCalendarUrl({
                            title: goal.title,
                            description: goal.description,
                            startDate: new Date(`${goal.due_date}T09:00:00`),
                          })}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg p-1.5 transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--accent-color)",
                          }}
                          title="Export ke Google Calendar"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            downloadIcsFile({
                              title: goal.title,
                              description: goal.description,
                              startDate: new Date(`${goal.due_date}T09:00:00`),
                            })
                          }
                          className="cursor-pointer rounded-lg p-1.5 transition hover:opacity-80"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--text-secondary)",
                          }}
                          title="Download .ics"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(goal)}
                      className="cursor-pointer rounded-lg p-1.5 transition hover:opacity-80"
                      style={{
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-secondary)",
                      }}
                      title="Edit Target"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteGoal(goal.id)}
                      className="cursor-pointer rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                      title="Hapus Target"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <GoalFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingGoal={editingGoal}
        defaultTimeframe={
          activeTimeframe === "all" ? "yearly" : activeTimeframe
        }
      />
    </div>
  );
}

export default function GoalsPage() {
  return (
    <AppShell>
      <GoalsRoadmapContent />
    </AppShell>
  );
}
