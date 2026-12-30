import type {
  GoogleCalendarEvent,
  GoogleCalendarSource,
} from "@/types/lifeos";

export const GOOGLE_CALENDAR_SCOPE =
  "https://www.googleapis.com/auth/calendar.readonly";

const TOKEN_STORAGE_KEY = "lifeos_google_provider_token_v1";
const CACHE_STORAGE_PREFIX = "lifeos_google_calendar_cache_v1_";

interface StoredGoogleToken {
  token: string;
  email: string;
  savedAt: number;
}

interface CachedGoogleCalendarData {
  calendars: GoogleCalendarSource[];
  events: GoogleCalendarEvent[];
  syncedAt: string;
}

export class GoogleCalendarApiError extends Error {
  constructor(
    public code: "EXPIRED" | "SCOPE_MISSING" | "API_DISABLED" | "NETWORK",
    message: string
  ) {
    super(message);
    this.name = "GoogleCalendarApiError";
  }
}

export function saveGoogleProviderToken(token: string, email: string): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredGoogleToken = {
      token,
      email: email.toLowerCase(),
      savedAt: Date.now(),
    };
    window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika storage tidak tersedia
  }
}

export function getGoogleProviderToken(email: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredGoogleToken;
    if (parsed.email !== email.toLowerCase()) return null;
    // Google access token umumnya aktif ~60 menit; beri batas aman 55 menit
    if (Date.now() - parsed.savedAt > 55 * 60 * 1000) {
      return null;
    }
    return parsed.token;
  } catch {
    return null;
  }
}

export function clearGoogleProviderToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function readCachedGoogleCalendar(
  email: string
): CachedGoogleCalendarData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(
      `${CACHE_STORAGE_PREFIX}${email.toLowerCase()}`
    );
    if (!raw) return null;
    return JSON.parse(raw) as CachedGoogleCalendarData;
  } catch {
    return null;
  }
}

export function writeCachedGoogleCalendar(
  email: string,
  data: CachedGoogleCalendarData
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${CACHE_STORAGE_PREFIX}${email.toLowerCase()}`,
      JSON.stringify(data)
    );
  } catch {
    // ignore
  }
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface RawGoogleCalendarListItem {
  id: string;
  summary?: string;
  backgroundColor?: string;
  primary?: boolean;
  selected?: boolean;
  hidden?: boolean;
}

interface RawGoogleEventItem {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  hangoutLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

async function parseGoogleError(res: Response): Promise<GoogleCalendarApiError> {
  let reason = "";
  let message = `Google Calendar API error (${res.status})`;
  try {
    const body = (await res.json()) as {
      error?: {
        message?: string;
        errors?: { reason?: string }[];
      };
    };
    if (body?.error?.message) message = body.error.message;
    reason = body?.error?.errors?.[0]?.reason || "";
  } catch {
    // fallback message
  }

  if (res.status === 401) {
    return new GoogleCalendarApiError(
      "EXPIRED",
      "Sesi akses Google Calendar sudah kedaluwarsa. Klik Sinkronkan ulang untuk memperbarui."
    );
  }
  if (
    res.status === 403 &&
    (reason === "accessNotConfigured" ||
      message.toLowerCase().includes("has not been used in project") ||
      message.toLowerCase().includes("not enabled"))
  ) {
    return new GoogleCalendarApiError(
      "API_DISABLED",
      "Google Calendar API belum diaktifkan di Google Cloud Console proyek OAuth kamu. Aktifkan 'Google Calendar API' di Google Cloud lalu klik Sinkronkan."
    );
  }
  if (res.status === 403) {
    return new GoogleCalendarApiError(
      "SCOPE_MISSING",
      "Izin baca Google Calendar belum diberikan. Klik Hubungkan Google Calendar untuk menyetujui akses."
    );
  }
  return new GoogleCalendarApiError("NETWORK", message);
}

export async function fetchGoogleCalendarBundle(
  accessToken: string,
  options?: { monthsBack?: number; monthsForward?: number }
): Promise<{
  calendars: GoogleCalendarSource[];
  events: GoogleCalendarEvent[];
}> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  // 1. Ambil daftar kalender milik user (Primary, Shared, Libur Nasional, dll.)
  const listRes = await fetch(
    "https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader&showHidden=false",
    { headers }
  );

  if (!listRes.ok) {
    throw await parseGoogleError(listRes);
  }

  const listJson = (await listRes.json()) as {
    items?: RawGoogleCalendarListItem[];
  };

  const rawCalendars = (listJson.items ?? []).filter((c) => !c.hidden);
  // Prioritaskan kalender primary dan kalender yang aktif/selected (maks 6 kalender agar cepat)
  const sortedCalendars = [...rawCalendars]
    .sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)))
    .slice(0, 6);

  const calendars: GoogleCalendarSource[] = sortedCalendars.map((c) => ({
    id: c.id,
    summary: c.primary ? `${c.summary || "Kalender Utama"} (Utama)` : c.summary || c.id,
    backgroundColor: c.backgroundColor || "#4285f4",
    primary: Boolean(c.primary),
    selected: c.selected !== false,
  }));

  // 2. Rentang waktu default: 3 bulan ke belakang s/d 14 bulan ke depan (mencakup 2027 penuh)
  const now = new Date();
  const timeMin = new Date(
    now.getFullYear(),
    now.getMonth() - (options?.monthsBack ?? 3),
    1
  ).toISOString();
  const timeMax = new Date(
    now.getFullYear(),
    now.getMonth() + (options?.monthsForward ?? 14),
    28,
    23,
    59,
    59
  ).toISOString();

  // 3. Ambil acara secara paralel dari setiap kalender
  const perCalendarResults = await Promise.all(
    calendars.map(async (cal) => {
      const params = new URLSearchParams({
        singleEvents: "true",
        orderBy: "startTime",
        timeMin,
        timeMax,
        maxResults: "250",
      });

      const evRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events?${params.toString()}`,
        { headers }
      );

      if (!evRes.ok) {
        if (cal.primary) {
          throw await parseGoogleError(evRes);
        }
        return [] as GoogleCalendarEvent[];
      }

      const evJson = (await evRes.json()) as { items?: RawGoogleEventItem[] };
      const normalized: GoogleCalendarEvent[] = [];

      for (const item of evJson.items ?? []) {
        if (item.status === "cancelled") continue;
        const startRaw = item.start?.dateTime || item.start?.date;
        const endRaw = item.end?.dateTime || item.end?.date || startRaw;
        if (!startRaw || !endRaw) continue;

        const isAllDay = Boolean(item.start?.date && !item.start?.dateTime);
        const dateKey = isAllDay
          ? startRaw.slice(0, 10)
          : toLocalDateKey(new Date(startRaw));

        normalized.push({
          id: `${cal.id}::${item.id}`,
          calendarId: cal.id,
          calendarName: cal.summary,
          calendarColor: cal.backgroundColor,
          title: item.summary?.trim() || "(Tanpa Judul)",
          description: item.description?.trim() || "",
          location: item.location?.trim() || null,
          start: startRaw,
          end: endRaw,
          dateKey,
          isAllDay,
          htmlLink: item.htmlLink || null,
          hangoutLink: item.hangoutLink || null,
        });
      }

      return normalized;
    })
  );

  const events = perCalendarResults
    .flat()
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  return { calendars, events };
}
