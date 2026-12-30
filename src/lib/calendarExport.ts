/**
 * Integrasi Kalender HP (PRD Section 3.D):
 * - Export ke Google Calendar Link (terbuka di web / aplikasi Google Calendar HP)
 * - Download file .ics (iCalendar) lengkap dengan VALARM reminder/notifikasi
 */

import type { RecurrenceRule } from "@/types/lifeos";

export interface CalendarExportPayload {
  title: string;
  description?: string;
  startDate: Date;
  durationMinutes?: number;
  recurrenceRule?: RecurrenceRule | null;
}

function toIcsUtcString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    date.getUTCFullYear().toString() +
    pad(date.getUTCMonth() + 1) +
    pad(date.getUTCDate()) +
    "T" +
    pad(date.getUTCHours()) +
    pad(date.getUTCMinutes()) +
    pad(date.getUTCSeconds()) +
    "Z"
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function mapRecurrenceToRrule(rule?: RecurrenceRule | null): string | null {
  if (!rule) return null;
  switch (rule) {
    case "weekly":
      return "FREQ=WEEKLY";
    case "monthly":
      return "FREQ=MONTHLY";
    case "quarterly":
      return "FREQ=MONTHLY;INTERVAL=3";
  }
}

export function buildGoogleCalendarUrl(payload: CalendarExportPayload): string {
  const endDate = new Date(
    payload.startDate.getTime() + (payload.durationMinutes ?? 60) * 60_000
  );
  const dates = `${toIcsUtcString(payload.startDate)}/${toIcsUtcString(endDate)}`;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `[LifeOS DREAM 2027] ${payload.title}`,
    dates,
    details:
      payload.description?.trim() ||
      "Jadwal dari LifeOS — DREAM 2027 Couple Goal & Life Tracker.",
  });

  const rrule = mapRecurrenceToRrule(payload.recurrenceRule);
  if (rrule) {
    params.set("recur", `RRULE:${rrule}`);
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadIcsFile(payload: CalendarExportPayload): void {
  const now = new Date();
  const endDate = new Date(
    payload.startDate.getTime() + (payload.durationMinutes ?? 60) * 60_000
  );
  const rrule = mapRecurrenceToRrule(payload.recurrenceRule);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LifeOS//DREAM 2027 Couple Tracker//ID",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${now.getTime()}-${Math.random().toString(36).slice(2, 8)}@lifeos.dream2027`,
    `DTSTAMP:${toIcsUtcString(now)}`,
    `DTSTART:${toIcsUtcString(payload.startDate)}`,
    `DTEND:${toIcsUtcString(endDate)}`,
    `SUMMARY:${escapeIcsText(`[LifeOS] ${payload.title}`)}`,
    `DESCRIPTION:${escapeIcsText(
      payload.description?.trim() || "Target & jadwal LifeOS DREAM 2027"
    )}`,
    ...(rrule ? [`RRULE:${rrule}`] : []),
    "BEGIN:VALARM",
    "TRIGGER:-PT60M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Pengingat 1 jam lagi: ${payload.title}`)}`,
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`Pengingat besok: ${payload.title}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const slug = payload.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  a.download = `lifeos-${slug || "event"}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
