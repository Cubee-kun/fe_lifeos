"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  Flame,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { DailyTasklistCard } from "@/components/DailyTasklistCard";
import { useLifeOs } from "@/context/LifeOsContext";
import {
  DREAM_META,
  PRIORITY_META,
  type DreamTag,
} from "@/types/lifeos";
import { buildGoogleCalendarUrl, downloadIcsFile } from "@/lib/calendarExport";

const DREAM_ORDER: DreamTag[] = ["D", "R", "E", "A", "M"];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return "Selamat Pagi";
  if (hour >= 11 && hour < 15) return "Selamat Siang";
  if (hour >= 15 && hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function useCountdown(targetIso: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, isDue: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, minutes, isDue: false };
}

function HomeDashboardContent() {
  const {
    currentUser,
    isSupabaseReady,
    goals,
    events,
    googleEvents,
    googleSyncStatus,
    reconnectGoogleCalendar,
    scopeFilter,
    setScopeFilter,
    toggleGoalDone,
    openQuickGoalModal,
  } = useLifeOs();

  const upcomingGoogleEvents = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const minTs = startOfToday.getTime();
    return googleEvents
      .filter((e) => {
        const ts = e.isAllDay
          ? new Date(`${e.dateKey}T00:00:00`).getTime()
          : new Date(e.start).getTime();
        return ts >= minTs;
      })
      .slice(0, 6);
  }, [googleEvents]);

  const scopedGoals = useMemo(() => {
    if (scopeFilter === "all") return goals;
    return goals.filter((g) => g.scope === scopeFilter);
  }, [goals, scopeFilter]);

  const totalGoals = scopedGoals.length;
  const doneGoals = scopedGoals.filter((g) => g.status === "done").length;
  const averageProgress = useMemo(() => {
    if (scopedGoals.length === 0) return 0;
    const sum = scopedGoals.reduce((acc, g) => acc + g.progress, 0);
    return Math.round(sum / scopedGoals.length);
  }, [scopedGoals]);

  const weeklyGoals = useMemo(
    () => scopedGoals.filter((g) => g.timeframe === "weekly"),
    [scopedGoals]
  );

  const primerGoals = useMemo(
    () =>
      scopedGoals
        .filter((g) => g.priority === "primer" && g.timeframe !== "weekly")
        .slice(0, 4),
    [scopedGoals]
  );

  const nextCheckIn = useMemo(() => {
    const now = Date.now();
    const upcoming = events
      .filter((e) => new Date(e.event_date).getTime() >= now - 3_600_000)
      .sort(
        (a, b) =>
          new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
      );
    return upcoming[0] ?? events[0] ?? null;
  }, [events]);

  const countdown = useCountdown(nextCheckIn?.event_date ?? null);

  // SVG Ring calculation
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (averageProgress / 100) * circumference;

  const firstName =
    currentUser?.display_name.split(" ")[0] || "Partner";

  return (
    <div className="space-y-6">
      {/* 1. Hero Greeting & Mobile Scope Filter */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="accent-soft-badge mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold">
            <Sparkles className="h-3 w-3" />
            <span>DREAM 2027 · Roadmap &amp; Weekly Discipline</span>
          </div>
          <h1
            className="text-2xl font-extrabold tracking-tight sm:text-3xl"
            style={{ color: "var(--text-primary)" }}
          >
            {getTimeGreeting()}, {firstName} 👋
          </h1>
          <p
            className="mt-1 text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            Fokus langkah kecil hari ini untuk mewujudkan visi besar 2027 kita.
          </p>
        </div>

        {/* Mobile quick scope filter */}
        <div className="flex items-center gap-1.5 md:hidden">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "me", label: "Aku" },
              { id: "partner", label: "Kamu" },
              { id: "couple", label: "Kita" },
            ] as const
          ).map((item) => {
            const active = scopeFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScopeFilter(item.id)}
                className="cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition"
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
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Tasklist & Checkbox Harian */}
      <DailyTasklistCard />

      {/* 3. Top Grid: Yearly Progress Ring + Countdown Monthly Check-in */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Yearly Progress Card */}
        <div className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Progress Ring */}
            <div className="relative mx-auto flex h-32 w-32 shrink-0 items-center justify-center sm:mx-0">
              <svg className="h-32 w-32 -rotate-90" viewBox="0 0 124 124">
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  fill="none"
                  stroke="var(--bg-elevated)"
                  strokeWidth="10"
                />
                <circle
                  cx="62"
                  cy="62"
                  r={radius}
                  fill="none"
                  stroke="var(--accent-color)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className="text-2xl font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {averageProgress}%
                </span>
                <span
                  className="text-[10px] font-bold uppercase"
                  style={{ color: "var(--text-muted)" }}
                >
                  Progres 2027
                </span>
              </div>
            </div>

            {/* Stats & Linear Breakdown */}
            <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2
                    className="text-base font-extrabold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Ringkasan Target 2027
                  </h2>
                  <p
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {doneGoals} dari {totalGoals} target selesai
                  </p>
                </div>
                <Link
                  href="/goals"
                  className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                  style={{ color: "var(--accent-color)" }}
                >
                  <span>Roadmap</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* DREAM 5-Pillar Mini Bars */}
              <div className="grid grid-cols-5 gap-2">
                {DREAM_ORDER.map((tag) => {
                  const meta = DREAM_META[tag];
                  const pillarGoals = scopedGoals.filter(
                    (g) => g.dream_tag === tag
                  );
                  const pct =
                    pillarGoals.length > 0
                      ? Math.round(
                          pillarGoals.reduce((a, b) => a + b.progress, 0) /
                            pillarGoals.length
                        )
                      : 0;
                  return (
                    <div
                      key={tag}
                      className="rounded-xl p-2 text-center"
                      style={{
                        backgroundColor: "var(--bg-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <span
                        className="text-xs font-extrabold"
                        style={{ color: meta.badgeColor }}
                      >
                        {meta.tag}
                      </span>
                      <div
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--bg-elevated)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: meta.badgeColor,
                          }}
                        />
                      </div>
                      <p
                        className="mt-1 text-[10px] font-bold"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {pct}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Countdown Monthly Check-in Card */}
        <div className="surface-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
                style={{ color: "var(--accent-color)" }}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>Next Check-in Date</span>
              </span>
              {nextCheckIn?.is_recurring && nextCheckIn.recurrence_rule && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold capitalize"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {nextCheckIn.recurrence_rule}
                </span>
              )}
            </div>

            {nextCheckIn ? (
              <>
                <h3
                  className="mt-2 text-lg font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {nextCheckIn.title}
                </h3>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {new Date(nextCheckIn.event_date).toLocaleDateString("id-ID", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}{" "}
                  ·{" "}
                  {new Date(nextCheckIn.event_date).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>

                {countdown && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {[
                      { label: "Hari", value: countdown.days },
                      { label: "Jam", value: countdown.hours },
                      { label: "Menit", value: countdown.minutes },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="rounded-2xl py-2.5 text-center"
                        style={{
                          backgroundColor: "var(--bg-primary)",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        <div
                          className="text-xl font-extrabold"
                          style={{ color: "var(--accent-color)" }}
                        >
                          {String(unit.value).padStart(2, "0")}
                        </div>
                        <div
                          className="text-[10px] font-bold uppercase"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p
                className="mt-3 text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                Belum ada jadwal check-in. Tambahkan jadwal Monthly Date di
                halaman Kalender.
              </p>
            )}
          </div>

          {nextCheckIn && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href={buildGoogleCalendarUrl({
                  title: nextCheckIn.title,
                  description: nextCheckIn.notes,
                  startDate: new Date(nextCheckIn.event_date),
                  recurrenceRule: nextCheckIn.recurrence_rule,
                })}
                target="_blank"
                rel="noreferrer"
                className="accent-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Google Calendar</span>
              </a>
              <button
                type="button"
                onClick={() =>
                  downloadIcsFile({
                    title: nextCheckIn.title,
                    description: nextCheckIn.notes,
                    startDate: new Date(nextCheckIn.event_date),
                    recurrenceRule: nextCheckIn.recurrence_rule,
                  })
                }
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition hover:opacity-85"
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
          )}
        </div>
      </div>

      {/* 3. Weekly Discipline Checklist + Primer Highlights */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Weekly Discipline Checklist (Checkable Directly) */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Flame
                  className="h-4.5 w-4.5"
                  style={{ color: "var(--accent-color)" }}
                />
                <h2
                  className="text-base font-extrabold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Weekly Discipline Checklist
                </h2>
              </div>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Centang langsung kebiasaan mingguan yang sudah kamu selesaikan
              </p>
            </div>
            <button
              type="button"
              onClick={openQuickGoalModal}
              className="accent-soft-badge inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition hover:opacity-85"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          {weeklyGoals.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-6 text-center"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Belum ada target mingguan pada filter ini.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {weeklyGoals.map((goal) => {
                const isDone = goal.status === "done";
                const dream = DREAM_META[goal.dream_tag];
                const prio = PRIORITY_META[goal.priority];

                return (
                  <div
                    key={goal.id}
                    onClick={() => void toggleGoalDone(goal)}
                    className="group flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 transition"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: `1px solid ${isDone ? "var(--accent-border)" : "var(--border-subtle)"}`,
                    }}
                  >
                    <button
                      type="button"
                      aria-label="Toggle status selesai"
                      className="mt-0.5 shrink-0 transition group-hover:scale-110"
                      style={{
                        color: isDone
                          ? "var(--accent-color)"
                          : "var(--text-muted)",
                      }}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-bold transition ${
                          isDone ? "line-through opacity-60" : ""
                        }`}
                        style={{ color: "var(--text-primary)" }}
                      >
                        {goal.title}
                      </p>
                      {goal.description && (
                        <p
                          className="mt-0.5 line-clamp-1 text-xs"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {goal.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: `${dream.badgeColor}1a`,
                            color: dream.badgeColor,
                          }}
                        >
                          {dream.tag} · {dream.label}
                        </span>
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: prio.bg,
                            color: prio.color,
                          }}
                        >
                          {prio.label}
                        </span>
                        <span
                          className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          {goal.scope === "couple"
                            ? "Kita"
                            : goal.scope === "me"
                              ? "Milikku"
                              : "Milikmu"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Primer Non-Negotiable Spotlight */}
        <section className="surface-card rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target
                className="h-4.5 w-4.5"
                style={{ color: "var(--accent-color)" }}
              />
              <h2
                className="text-base font-extrabold"
                style={{ color: "var(--text-primary)" }}
              >
                Target Primer 2027
              </h2>
            </div>
            <Link
              href="/goals"
              className="text-xs font-bold hover:underline"
              style={{ color: "var(--accent-color)" }}
            >
              Lihat Semua →
            </Link>
          </div>

          <div className="space-y-3">
            {primerGoals.map((goal) => {
              const dream = DREAM_META[goal.dream_tag];
              return (
                <div
                  key={goal.id}
                  className="rounded-2xl p-3.5"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className="text-sm font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {goal.title}
                    </p>
                    <span
                      className="shrink-0 text-xs font-extrabold"
                      style={{ color: "var(--accent-color)" }}
                    >
                      {goal.progress}%
                    </span>
                  </div>
                  <div
                    className="mt-2.5 h-2 w-full overflow-hidden rounded-full"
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
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span
                      className="font-bold"
                      style={{ color: dream.badgeColor }}
                    >
                      {dream.tag} · {dream.label}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {goal.due_date
                        ? `Target ${new Date(goal.due_date).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}`
                        : "Sepanjang 2027"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Jump to 2026 Reflection */}
          <Link
            href="/reflect"
            className="mt-4 flex items-center justify-between rounded-2xl p-3.5 transition hover:opacity-90"
            style={{
              backgroundColor: "var(--accent-soft)",
              border: "1px solid var(--accent-border)",
            }}
          >
            <div>
              <p
                className="text-xs font-extrabold"
                style={{ color: "var(--accent-color)" }}
              >
                Evaluasi Tahun 2026
              </p>
              <p
                className="text-[11px]"
                style={{ color: "var(--text-secondary)" }}
              >
                Baca Wins, Lessons &amp; Pola Hubungan sebelum merancang target baru
              </p>
            </div>
            <ArrowRight
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--accent-color)" }}
            />
          </Link>
        </section>
      </div>

      {/* 4. Agenda Google Calendar Terdekat (Otomatis Terisi Saat Login Google) */}
      {isSupabaseReady && (
        <section className="surface-card rounded-3xl p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarCheck2
                className="h-4.5 w-4.5"
                style={{ color: "var(--accent-color)" }}
              />
              <div>
                <h2
                  className="text-base font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Agenda Google Calendar Terdekat
                </h2>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Tersinkron otomatis dari akun Google yang kamu gunakan untuk
                  login
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {googleSyncStatus === "syncing" && (
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: "var(--accent-color)" }}
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Sinkronisasi...</span>
                </span>
              )}
              {(googleSyncStatus === "needs_permission" ||
                googleSyncStatus === "expired") && (
                <button
                  type="button"
                  onClick={() => void reconnectGoogleCalendar()}
                  className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sinkronkan Google Calendar</span>
                </button>
              )}
              <Link
                href="/calendar"
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                style={{ color: "var(--accent-color)" }}
              >
                <span>Buka Kalender Utuh</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {upcomingGoogleEvents.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-5 text-center"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <p
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                {googleSyncStatus === "connected"
                  ? "Tidak ada acara mendatang di Google Calendar kamu."
                  : "Klik Sinkronkan Google Calendar agar seluruh acara kamu langsung muncul otomatis di sini."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingGoogleEvents.map((evt) => (
                <Link
                  key={evt.id}
                  href="/calendar"
                  className="flex flex-col justify-between rounded-2xl p-3.5 transition hover:opacity-90"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    border: "1px solid var(--border-subtle)",
                    borderLeft: `4px solid ${evt.calendarColor}`,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span
                        className="font-bold"
                        style={{ color: "var(--accent-color)" }}
                      >
                        {new Date(
                          evt.isAllDay
                            ? `${evt.dateKey}T00:00:00`
                            : evt.start
                        ).toLocaleDateString("id-ID", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}
                        {!evt.isAllDay &&
                          ` · ${new Date(evt.start).toLocaleTimeString(
                            "id-ID",
                            { hour: "2-digit", minute: "2-digit" }
                          )}`}
                      </span>
                      <span
                        className="max-w-[110px] truncate rounded px-1.5 py-0.5 text-[9.5px] font-semibold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-muted)",
                        }}
                      >
                        {evt.calendarName}
                      </span>
                    </div>
                    <p
                      className="mt-1.5 line-clamp-2 text-xs font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {evt.title}
                    </p>
                  </div>

                  {evt.location && (
                    <p
                      className="mt-2 flex items-center gap-1 truncate text-[10.5px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{evt.location}</span>
                    </p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <AppShell>
      <HomeDashboardContent />
    </AppShell>
  );
}
