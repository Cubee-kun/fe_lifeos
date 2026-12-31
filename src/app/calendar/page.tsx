"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Repeat,
  Target,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { WebpImageUploader } from "@/components/WebpImageUploader";
import { useLifeOs } from "@/context/LifeOsContext";
import { getImageObjectPosition } from "@/lib/convertToWebp";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from "@/lib/calendarExport";
import type {
  CalendarEvent,
  Goal,
  GoogleCalendarEvent,
  RecurrenceRule,
} from "@/types/lifeos";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

type ViewMode = "month" | "week" | "vision";

interface UnifiedCalendarItem {
  id: string;
  kind: "google" | "event" | "goal";
  title: string;
  dateStr: string; // YYYY-MM-DD
  sortTime: number;
  timeLabel: string;
  color: string;
  sourceLabel: string;
  googleEvent?: GoogleCalendarEvent;
  event?: CalendarEvent;
  goal?: Goal;
}

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatTimeRange(start: string, end: string, isAllDay: boolean): string {
  if (isAllDay) return "Sepanjang Hari";
  const s = new Date(start);
  const e = new Date(end);
  const fmt = (d: Date) =>
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${fmt(s)} – ${fmt(e)}`;
}

function CalendarAndVisionContent() {
  const {
    isSupabaseReady,
    events,
    goals,
    googleCalendars,
    googleEvents,
    googleSyncStatus,
    googleSyncError,
    googleLastSyncedAt,
    syncGoogleCalendar,
    reconnectGoogleCalendar,
    toggleGoogleCalendarSource,
    addEvent,
    updateEvent,
    deleteEvent,
  } = useLifeOs();

  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [cursorDate, setCursorDate] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() =>
    toDateKey(new Date())
  );
  const [selectedItem, setSelectedItem] = useState<UnifiedCalendarItem | null>(
    null
  );

  // Event Form Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [notes, setNotes] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] =
    useState<RecurrenceRule>("monthly");

  const activeGoogleCalendarIds = useMemo(
    () =>
      new Set(
        googleCalendars.filter((c) => c.selected).map((c) => c.id)
      ),
    [googleCalendars]
  );

  // Gabungkan: Google Calendar Events + LifeOS Calendar Events + Goal Due Dates
  const allItems = useMemo<UnifiedCalendarItem[]>(() => {
    const items: UnifiedCalendarItem[] = [];

    // 1. Acara otomatis dari Google Calendar
    for (const gEvt of googleEvents) {
      if (
        googleCalendars.length > 0 &&
        !activeGoogleCalendarIds.has(gEvt.calendarId)
      ) {
        continue;
      }
      const startTs = gEvt.isAllDay
        ? new Date(`${gEvt.dateKey}T00:00:00`).getTime()
        : new Date(gEvt.start).getTime();

      items.push({
        id: `gcal-${gEvt.id}`,
        kind: "google",
        title: gEvt.title,
        dateStr: gEvt.dateKey,
        sortTime: startTs,
        timeLabel: gEvt.isAllDay
          ? "Seharian"
          : new Date(gEvt.start).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            }),
        color: gEvt.calendarColor || "#4285f4",
        sourceLabel: gEvt.calendarName,
        googleEvent: gEvt,
      });
    }

    // 2. Acara LifeOS DREAM 2027 (Check-in, Vision Date)
    for (const evt of events) {
      const d = new Date(evt.event_date);
      items.push({
        id: `evt-${evt.id}`,
        kind: "event",
        title: evt.title,
        dateStr: toDateKey(d),
        sortTime: d.getTime(),
        timeLabel: d.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        color: "var(--accent-color)",
        sourceLabel: "LifeOS Check-in",
        event: evt,
      });
    }

    // 3. Tenggat Target 2027
    for (const goal of goals) {
      if (!goal.due_date) continue;
      items.push({
        id: `goal-${goal.id}`,
        kind: "goal",
        title: goal.title,
        dateStr: goal.due_date,
        sortTime: new Date(`${goal.due_date}T09:00:00`).getTime(),
        timeLabel: "Target",
        color: "#f59e0b",
        sourceLabel: "Tenggat Target 2027",
        goal,
      });
    }

    return items.sort((a, b) => a.sortTime - b.sortTime);
  }, [
    googleEvents,
    googleCalendars.length,
    activeGoogleCalendarIds,
    events,
    goals,
  ]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, UnifiedCalendarItem[]>();
    for (const item of allItems) {
      const list = map.get(item.dateStr) ?? [];
      list.push(item);
      map.set(item.dateStr, list);
    }
    return map;
  }, [allItems]);

  const selectedDayItems = useMemo(
    () => itemsByDate.get(selectedDateKey) ?? [],
    [itemsByDate, selectedDateKey]
  );

  // Vision Board gallery items (WebP images)
  const visionItems = useMemo(() => {
    const list: {
      id: string;
      title: string;
      subtitle: string;
      imageUrl: string;
      kind: "event" | "goal";
    }[] = [];

    for (const g of goals) {
      if (g.image_url) {
        list.push({
          id: `v-goal-${g.id}`,
          title: g.title,
          subtitle: g.description || "Target DREAM 2027",
          imageUrl: g.image_url,
          kind: "goal",
        });
      }
    }
    for (const e of events) {
      if (e.image_url) {
        list.push({
          id: `v-evt-${e.id}`,
          title: e.title,
          subtitle: e.notes || "Jadwal Check-in",
          imageUrl: e.image_url,
          kind: "event",
        });
      }
    }
    return list;
  }, [goals, events]);

  // Build Month Grid cells (Monday-first)
  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const startDate = new Date(year, month, 1 - startOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + idx);
      return {
        date: d,
        dateStr: toDateKey(d),
        inCurrentMonth: d.getMonth() === month,
        isToday: toDateKey(d) === toDateKey(new Date()),
      };
    });
  }, [cursorDate]);

  // Build Week Grid cells (Monday - Sunday)
  const weekDays = useMemo(() => {
    const offset = (cursorDate.getDay() + 6) % 7;
    const monday = new Date(cursorDate);
    monday.setDate(cursorDate.getDate() - offset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        date: d,
        dateStr: toDateKey(d),
        isToday: toDateKey(d) === toDateKey(new Date()),
      };
    });
  }, [cursorDate]);

  const openCreateEvent = (prefillDateStr?: string) => {
    const base = prefillDateStr
      ? new Date(`${prefillDateStr}T19:00:00`)
      : new Date(`${selectedDateKey}T19:00:00`);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localDt = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T19:00`;
    setEditingEvent(null);
    setTitle("");
    setEventDate(localDt);
    setNotes("");
    setImageUrl(null);
    setIsRecurring(false);
    setRecurrenceRule("monthly");
    setFormOpen(true);
  };

  const openEditEvent = (evt: CalendarEvent) => {
    const d = new Date(evt.event_date);
    const pad = (n: number) => String(n).padStart(2, "0");
    const localDt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    setEditingEvent(evt);
    setTitle(evt.title);
    setEventDate(localDt);
    setNotes(evt.notes);
    setImageUrl(evt.image_url);
    setIsRecurring(evt.is_recurring);
    setRecurrenceRule(evt.recurrence_rule ?? "monthly");
    setSelectedItem(null);
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !eventDate) return;
    const payload = {
      title: title.trim(),
      event_date: new Date(eventDate).toISOString(),
      notes: notes.trim(),
      image_url: imageUrl,
      is_recurring: isRecurring,
      recurrence_rule: isRecurring ? recurrenceRule : null,
    };
    if (editingEvent) {
      await updateEvent(editingEvent.id, payload);
    } else {
      await addEvent(payload);
    }
    setFormOpen(false);
  };

  const stepPeriod = (delta: number) => {
    const next = new Date(cursorDate);
    if (viewMode === "week") {
      next.setDate(next.getDate() + delta * 7);
    } else {
      next.setMonth(next.getMonth() + delta);
    }
    setCursorDate(next);
  };

  const selectedDateDisplay = useMemo(() => {
    const d = new Date(`${selectedDateKey}T00:00:00`);
    return d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, [selectedDateKey]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Kalender &amp; Vision Board
          </h1>
          <p className="mt-0.5 text-sm" style={{ color: "var(--text-secondary)" }}>
            Kalender utuh yang menggabungkan acara Google Calendar, Monthly
            Check-in, dan tenggat Target 2027.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateEvent()}
          className="accent-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Jadwal / Vision</span>
        </button>
      </div>

      {/* ================= GOOGLE CALENDAR SYNC STATUS BAR ================= */}
      <div className="surface-card rounded-2xl p-3.5 sm:p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <div
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor:
                  googleSyncStatus === "connected"
                    ? "rgba(22, 163, 74, 0.14)"
                    : googleSyncStatus === "error"
                      ? "rgba(225, 29, 72, 0.14)"
                      : "var(--accent-soft)",
                color:
                  googleSyncStatus === "connected"
                    ? "#16a34a"
                    : googleSyncStatus === "error"
                      ? "#e11d48"
                      : "var(--accent-color)",
              }}
            >
              {googleSyncStatus === "syncing" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : googleSyncStatus === "error" ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CalendarCheck2 className="h-4 w-4" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className="text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {!isSupabaseReady
                    ? "Google Calendar Auto-Sync (Aktif Saat Login Google)"
                    : googleSyncStatus === "syncing"
                      ? "Menarik acara dari Google Calendar..."
                      : googleSyncStatus === "connected"
                        ? `Google Calendar Tersinkron · ${googleEvents.length} acara dari ${googleCalendars.length} kalender`
                        : googleSyncStatus === "expired"
                          ? `Menampilkan ${googleEvents.length} acara tersimpan · Perlu sinkronkan ulang`
                          : googleSyncStatus === "error"
                            ? "Gagal menyinkronkan Google Calendar"
                            : "Hubungkan Izin Baca Google Calendar"}
                </p>
                {googleLastSyncedAt && googleSyncStatus === "connected" && (
                  <span
                    className="text-[10px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Update{" "}
                    {new Date(googleLastSyncedAt).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                )}
              </div>

              {googleSyncError && (
                <p className="mt-1 text-[11px] leading-relaxed text-rose-500">
                  {googleSyncError}
                </p>
              )}

              {!isSupabaseReady && (
                <p
                  className="mt-0.5 text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Login menggunakan Google OAuth di Supabase untuk otomatis
                  menampilkan seluruh acara Google Calendar milikmu di sini.
                </p>
              )}
            </div>
          </div>

          {isSupabaseReady && (
            <div className="flex shrink-0 items-center gap-2">
              {googleSyncStatus === "connected" ? (
                <button
                  type="button"
                  onClick={() => void syncGoogleCalendar()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition hover:opacity-85"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={googleSyncStatus === "syncing"}
                  onClick={() => void reconnectGoogleCalendar()}
                  className="accent-btn inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>
                    {googleSyncStatus === "expired"
                      ? "Sinkronkan Ulang"
                      : "Izinkan & Sinkronkan Google Calendar"}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Google Calendar Source Filter Pills */}
        {googleCalendars.length > 0 && (
          <div
            className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            <span
              className="mr-1 text-[10px] font-bold uppercase tracking-wider"
              style={{ color: "var(--text-muted)" }}
            >
              Kalender Google:
            </span>
            {googleCalendars.map((cal) => (
              <button
                key={cal.id}
                type="button"
                onClick={() => toggleGoogleCalendarSource(cal.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition"
                style={{
                  backgroundColor: cal.selected
                    ? `${cal.backgroundColor}1f`
                    : "var(--bg-primary)",
                  color: cal.selected
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
                  border: `1px solid ${cal.selected ? cal.backgroundColor : "var(--border-subtle)"}`,
                  opacity: cal.selected ? 1 : 0.65,
                }}
              >
                <span
                  className="flex h-3 w-3 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: cal.backgroundColor }}
                >
                  {cal.selected && <Check className="h-2 w-2 stroke-[3]" />}
                </span>
                <span className="max-w-[160px] truncate">{cal.summary}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Toolbar: View Switcher + Date Navigator */}
      <div className="surface-card flex flex-col justify-between gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "month", label: "Bulanan", icon: CalendarDays },
              { id: "week", label: "Mingguan", icon: CalendarDays },
              {
                id: "vision",
                label: `Vision Board (${visionItems.length})`,
                icon: ImageIcon,
              },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = viewMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition"
                style={{
                  backgroundColor: active
                    ? "var(--accent-color)"
                    : "var(--bg-primary)",
                  color: active
                    ? "var(--accent-contrast)"
                    : "var(--text-secondary)",
                  border: `1px solid ${active ? "var(--accent-color)" : "var(--border-subtle)"}`,
                }}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        {viewMode !== "vision" && (
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              className="cursor-pointer rounded-xl p-1.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span
              className="min-w-[140px] text-center text-xs font-bold capitalize"
              style={{ color: "var(--text-primary)" }}
            >
              {cursorDate.toLocaleDateString("id-ID", {
                month: "long",
                year: "numeric",
              })}
            </span>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              className="cursor-pointer rounded-xl p-1.5"
              style={{
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-secondary)",
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                setCursorDate(today);
                setSelectedDateKey(toDateKey(today));
              }}
              className="accent-soft-badge cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
            >
              Hari Ini
            </button>
          </div>
        )}
      </div>

      {/* ================= UNIFIED CALENDAR + SELECTED DAY AGENDA ================= */}
      {viewMode !== "vision" && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Calendar Main Canvas */}
          <div className="xl:col-span-8">
            {viewMode === "month" ? (
              <div className="surface-card overflow-hidden rounded-3xl">
                <div
                  className="grid grid-cols-7 border-b text-center text-[11px] font-bold"
                  style={{
                    borderColor: "var(--border-subtle)",
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {WEEKDAYS.map((day) => (
                    <div key={day} className="py-2.5">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7">
                  {monthDays.map((cell) => {
                    const dayItems = itemsByDate.get(cell.dateStr) ?? [];
                    const isSelected = cell.dateStr === selectedDateKey;

                    return (
                      <div
                        key={cell.dateStr}
                        onClick={() => setSelectedDateKey(cell.dateStr)}
                        className="min-h-[84px] cursor-pointer border-r border-b p-1.5 transition sm:min-h-[108px] sm:p-2"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor: isSelected
                            ? "var(--accent-soft)"
                            : cell.inCurrentMonth
                              ? "var(--bg-surface)"
                              : "var(--bg-primary)",
                          opacity: cell.inCurrentMonth ? 1 : 0.52,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                            style={{
                              backgroundColor: cell.isToday
                                ? "var(--accent-color)"
                                : "transparent",
                              color: cell.isToday
                                ? "var(--accent-contrast)"
                                : isSelected
                                  ? "var(--accent-color)"
                                  : "var(--text-primary)",
                            }}
                          >
                            {cell.date.getDate()}
                          </span>

                          {/* Mobile color dots */}
                          {dayItems.length > 0 && (
                            <div className="flex items-center gap-0.5 sm:hidden">
                              {dayItems.slice(0, 3).map((it) => (
                                <span
                                  key={it.id}
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: it.color }}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-1 hidden space-y-1 sm:block">
                          {dayItems.slice(0, 3).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDateKey(cell.dateStr);
                                setSelectedItem(item);
                              }}
                              className="flex w-full items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-semibold transition hover:opacity-85"
                              style={{
                                backgroundColor:
                                  item.kind === "google"
                                    ? `${item.color}20`
                                    : item.kind === "event"
                                      ? "var(--accent-soft)"
                                      : "rgba(245, 158, 11, 0.16)",
                                color:
                                  item.kind === "google"
                                    ? "var(--text-primary)"
                                    : item.kind === "event"
                                      ? "var(--accent-color)"
                                      : "#d97706",
                                borderLeft: `2.5px solid ${item.color}`,
                              }}
                            >
                              <span className="truncate">{item.title}</span>
                            </button>
                          ))}
                          {dayItems.length > 3 && (
                            <p
                              className="px-1 text-[9.5px] font-bold"
                              style={{ color: "var(--text-muted)" }}
                            >
                              +{dayItems.length - 3} acara lagi
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Weekly View */
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                {weekDays.map((cell) => {
                  const dayItems = itemsByDate.get(cell.dateStr) ?? [];
                  const isSelected = cell.dateStr === selectedDateKey;
                  return (
                    <div
                      key={cell.dateStr}
                      onClick={() => setSelectedDateKey(cell.dateStr)}
                      className="surface-card flex cursor-pointer flex-col rounded-2xl p-3 transition"
                      style={{
                        borderColor:
                          isSelected || cell.isToday
                            ? "var(--accent-color)"
                            : "var(--border-subtle)",
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <div>
                          <p
                            className="text-[10px] font-bold uppercase"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {cell.date.toLocaleDateString("id-ID", {
                              weekday: "short",
                            })}
                          </p>
                          <p
                            className="text-base font-bold"
                            style={{
                              color: cell.isToday
                                ? "var(--accent-color)"
                                : "var(--text-primary)",
                            }}
                          >
                            {cell.date.getDate()}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreateEvent(cell.dateStr);
                          }}
                          className="cursor-pointer rounded-lg p-1"
                          style={{
                            backgroundColor: "var(--bg-elevated)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex-1 space-y-1.5">
                        {dayItems.length === 0 ? (
                          <p
                            className="text-[11px]"
                            style={{ color: "var(--text-muted)" }}
                          >
                            Kosong
                          </p>
                        ) : (
                          dayItems.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDateKey(cell.dateStr);
                                setSelectedItem(item);
                              }}
                              className="w-full cursor-pointer rounded-xl p-2 text-left text-[11px] transition hover:opacity-90"
                              style={{
                                backgroundColor: "var(--bg-primary)",
                                border: "1px solid var(--border-subtle)",
                                borderLeft: `3px solid ${item.color}`,
                              }}
                            >
                              <p
                                className="text-[9.5px] font-bold"
                                style={{ color: "var(--text-muted)" }}
                              >
                                {item.timeLabel}
                              </p>
                              <p
                                className="line-clamp-2 font-semibold"
                                style={{ color: "var(--text-primary)" }}
                              >
                                {item.title}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Panel: Agenda Lengkap Tanggal Terpilih */}
          <aside className="surface-card flex flex-col rounded-3xl p-4 sm:p-5 xl:col-span-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  className="text-[10.5px] font-bold uppercase tracking-wider"
                  style={{ color: "var(--accent-color)" }}
                >
                  Agenda Tanggal Terpilih
                </p>
                <h2
                  className="mt-0.5 text-sm font-bold capitalize"
                  style={{ color: "var(--text-primary)" }}
                >
                  {selectedDateDisplay}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openCreateEvent(selectedDateKey)}
                className="accent-soft-badge inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Acara</span>
              </button>
            </div>

            <div
              className="my-3 h-px w-full"
              style={{ backgroundColor: "var(--border-subtle)" }}
            />

            {selectedDayItems.length === 0 ? (
              <div
                className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-10 text-center"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <CalendarDays
                  className="mb-2 h-7 w-7"
                  style={{ color: "var(--text-muted)" }}
                />
                <p
                  className="text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Belum ada acara di tanggal ini
                </p>
                <p
                  className="mt-1 text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Tambahkan jadwal check-in atau klik tanggal lain yang
                  bertanda.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 overflow-y-auto xl:max-h-[540px]">
                {selectedDayItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="w-full cursor-pointer rounded-2xl p-3 text-left transition hover:opacity-90"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      border: "1px solid var(--border-subtle)",
                      borderLeft: `4px solid ${item.color}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1 text-[10.5px] font-bold"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <Clock className="h-3 w-3" />
                        {item.googleEvent
                          ? formatTimeRange(
                              item.googleEvent.start,
                              item.googleEvent.end,
                              item.googleEvent.isAllDay
                            )
                          : item.timeLabel}
                      </span>
                      <span
                        className="max-w-[130px] truncate rounded-md px-1.5 py-0.5 text-[9.5px] font-bold"
                        style={{
                          backgroundColor: "var(--bg-elevated)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {item.sourceLabel}
                      </span>
                    </div>

                    <p
                      className="mt-1.5 text-xs font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.title}
                    </p>

                    {item.googleEvent?.location && (
                      <p
                        className="mt-1 flex items-center gap-1 truncate text-[10.5px]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {item.googleEvent.location}
                        </span>
                      </p>
                    )}

                    {item.event?.notes && (
                      <p
                        className="mt-1 line-clamp-2 text-[11px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {item.event.notes}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* ================= VISION BOARD GALLERY (WebP) ================= */}
      {viewMode === "vision" && (
        <div>
          {visionItems.length === 0 ? (
            <div
              className="surface-card flex flex-col items-center justify-center rounded-3xl border-dashed p-10 text-center"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  color: "var(--accent-color)",
                }}
              >
                <ImageIcon className="h-6 w-6" />
              </div>
              <h3
                className="text-sm font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Vision Board 2027 Masih Kosong
              </h3>
              <p
                className="mt-1 max-w-sm text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Unggah foto inspirasi, destinasi impian, atau bukti progres pada
                Target atau Jadwal Kalender. Semua foto otomatis dikompresi ke
                format <strong>.webp</strong>.
              </p>
              <button
                type="button"
                onClick={() => openCreateEvent()}
                className="accent-btn mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Foto Vision Board</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visionItems.map((v) => (
                <div
                  key={v.id}
                  className="surface-card overflow-hidden rounded-3xl"
                >
                  <div className="flex max-h-72 w-full items-center justify-center overflow-hidden bg-black/5">
                    <img
                      src={v.imageUrl}
                      alt={v.title}
                      className="max-h-72 w-full object-cover transition duration-300 hover:scale-105"
                      style={{
                        objectPosition: getImageObjectPosition(v.imageUrl),
                      }}
                    />
                  </div>
                  <div className="p-4">
                    <span
                      className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: "var(--accent-soft)",
                        color: "var(--accent-color)",
                      }}
                    >
                      {v.kind === "goal" ? "Goal Vision" : "Calendar Memory"}
                    </span>
                    <h3
                      className="mt-2 text-sm font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {v.title}
                    </h3>
                    <p
                      className="mt-1 line-clamp-2 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {v.subtitle}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= DETAIL MODAL / DRAWER ================= */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="surface-card w-full max-w-lg overflow-hidden rounded-t-3xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Optional WebP preview */}
            {(selectedItem.event?.image_url ||
              selectedItem.goal?.image_url) && (
              <div className="flex max-h-80 w-full items-center justify-center overflow-hidden bg-black/10">
                <img
                  src={
                    selectedItem.event?.image_url ||
                    selectedItem.goal?.image_url ||
                    ""
                  }
                  alt={selectedItem.title}
                  className="max-h-80 w-auto max-w-full object-contain"
                  style={{
                    objectPosition: getImageObjectPosition(
                      selectedItem.event?.image_url ||
                        selectedItem.goal?.image_url
                    ),
                  }}
                />
              </div>
            )}

            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                    style={{
                      backgroundColor:
                        selectedItem.kind === "google"
                          ? `${selectedItem.color}20`
                          : "var(--accent-soft)",
                      color:
                        selectedItem.kind === "google"
                          ? selectedItem.color
                          : "var(--accent-color)",
                    }}
                  >
                    {selectedItem.kind === "goal" ? (
                      <>
                        <Target className="h-3 w-3" /> Tenggat Target 2027
                      </>
                    ) : selectedItem.kind === "google" ? (
                      <>
                        <CalendarCheck2 className="h-3 w-3" />{" "}
                        {selectedItem.sourceLabel}
                      </>
                    ) : (
                      <>
                        <CalendarDays className="h-3 w-3" /> Jadwal Check-in
                      </>
                    )}
                  </span>
                  <h3
                    className="mt-2 text-lg font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {selectedItem.title}
                  </h3>
                  <p
                    className="mt-0.5 text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {new Date(
                      selectedItem.googleEvent?.isAllDay
                        ? `${selectedItem.dateStr}T00:00:00`
                        : selectedItem.googleEvent?.start ||
                            selectedItem.event?.event_date ||
                            `${selectedItem.dateStr}T09:00:00`
                    ).toLocaleDateString("id-ID", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                    {selectedItem.googleEvent
                      ? ` · ${formatTimeRange(
                          selectedItem.googleEvent.start,
                          selectedItem.googleEvent.end,
                          selectedItem.googleEvent.isAllDay
                        )}`
                      : ""}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="cursor-pointer rounded-xl p-2"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedItem.googleEvent?.location && (
                <div
                  className="flex items-center gap-2 text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{selectedItem.googleEvent.location}</span>
                </div>
              )}

              {(selectedItem.googleEvent?.description ||
                selectedItem.event?.notes ||
                selectedItem.goal?.description) && (
                <div
                  className="max-h-40 overflow-y-auto rounded-2xl p-3.5 text-xs leading-relaxed whitespace-pre-wrap"
                  style={{
                    backgroundColor: "var(--bg-primary)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  {selectedItem.googleEvent?.description ||
                    selectedItem.event?.notes ||
                    selectedItem.goal?.description}
                </div>
              )}

              {selectedItem.event?.is_recurring &&
                selectedItem.event.recurrence_rule && (
                  <div
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <Repeat className="h-3 w-3" />
                    <span>Berulang: {selectedItem.event.recurrence_rule}</span>
                  </div>
                )}

              {/* Actions */}
              {selectedItem.googleEvent ? (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedItem.googleEvent.hangoutLink && (
                    <a
                      href={selectedItem.googleEvent.hangoutLink}
                      target="_blank"
                      rel="noreferrer"
                      className="accent-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                    >
                      <Video className="h-4 w-4" />
                      <span>Gabung Google Meet</span>
                    </a>
                  )}
                  {selectedItem.googleEvent.htmlLink && (
                    <a
                      href={selectedItem.googleEvent.htmlLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                      style={{
                        backgroundColor: "var(--bg-primary)",
                        color: "var(--text-primary)",
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>Buka di Google Calendar</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildGoogleCalendarUrl({
                      title: selectedItem.title,
                      description:
                        selectedItem.event?.notes ||
                        selectedItem.goal?.description,
                      startDate: new Date(
                        selectedItem.event?.event_date ||
                          `${selectedItem.dateStr}T09:00:00`
                      ),
                      recurrenceRule: selectedItem.event?.recurrence_rule,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="accent-btn inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Export ke Google Calendar</span>
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadIcsFile({
                        title: selectedItem.title,
                        description:
                          selectedItem.event?.notes ||
                          selectedItem.goal?.description,
                        startDate: new Date(
                          selectedItem.event?.event_date ||
                            `${selectedItem.dateStr}T09:00:00`
                        ),
                        recurrenceRule: selectedItem.event?.recurrence_rule,
                      })
                    }
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                    style={{
                      backgroundColor: "var(--bg-primary)",
                      color: "var(--text-primary)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <Download className="h-4 w-4" />
                    <span>Download .ics</span>
                  </button>
                </div>
              )}

              {selectedItem.event && (
                <div
                  className="flex items-center justify-end gap-2 border-t pt-3"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <button
                    type="button"
                    onClick={() => openEditEvent(selectedItem.event!)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                    style={{
                      backgroundColor: "var(--bg-elevated)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteEvent(selectedItem.event!.id);
                      setSelectedItem(null);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= CREATE / EDIT EVENT MODAL ================= */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="surface-card flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-4"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h3
                className="text-base font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                {editingEvent
                  ? "Edit Jadwal Kalender"
                  : "Tambah Jadwal / Vision Board"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="cursor-pointer rounded-xl p-2"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSaveEvent(e)}
              className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
            >
              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Judul Acara / Check-in *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Monthly Date & Review Keuangan"
                  className="input-field w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Tanggal &amp; Jam *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="input-field w-full px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  className="mb-1.5 block text-xs font-bold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Catatan (Notes)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Agenda obrolan, daftar evaluasi, atau detail destinasi..."
                  className="input-field w-full resize-none px-3.5 py-2.5 text-sm"
                />
              </div>

              {/* Recurring rule */}
              <div
                className="rounded-2xl p-3.5"
                style={{
                  backgroundColor: "var(--bg-primary)",
                  border: "1px solid var(--border-subtle)",
                }}
              >
                <label className="flex cursor-pointer items-center justify-between text-xs font-bold">
                  <span style={{ color: "var(--text-primary)" }}>
                    Jadwal Berulang (Recurring Check-in)
                  </span>
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="h-4 w-4 accent-[var(--accent-color)]"
                  />
                </label>
                {isRecurring && (
                  <div className="mt-3 grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "weekly", label: "Mingguan" },
                        { id: "monthly", label: "Bulanan" },
                        { id: "quarterly", label: "3 Bulanan" },
                      ] as const
                    ).map((opt) => {
                      const active = recurrenceRule === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRecurrenceRule(opt.id)}
                          className="cursor-pointer rounded-xl py-1.5 text-xs font-bold"
                          style={{
                            backgroundColor: active
                              ? "var(--accent-color)"
                              : "var(--bg-surface)",
                            color: active
                              ? "var(--accent-contrast)"
                              : "var(--text-secondary)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* WebP Upload */}
              <WebpImageUploader value={imageUrl} onChange={setImageUrl} />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: "var(--bg-elevated)",
                    color: "var(--text-secondary)",
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="accent-btn cursor-pointer rounded-xl px-5 py-2 text-xs font-bold"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <AppShell>
      <CalendarAndVisionContent />
    </AppShell>
  );
}
