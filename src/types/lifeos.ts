export type PartnerRole = "partner_a" | "partner_b";

export type ThemeMode = "light" | "dark" | "system";

export type NavKey = "home" | "goals" | "calendar" | "reflect" | "settings";
export type NavIconPrefs = Record<NavKey, string>;

export type ReflectionScope = "personal" | "couple";
export type ReflectionCategory = "wins" | "lessons" | "relationship";

export type GoalScope = "me" | "partner" | "couple";
export type GoalPriority = "primer" | "sekunder" | "tersier";
export type GoalTimeframe =
  | "yearly"
  | "semiannual"
  | "quarterly"
  | "monthly"
  | "weekly";
export type DreamTag = "D" | "R" | "E" | "A" | "M";
export type GoalStatus = "todo" | "in_progress" | "done";

export type RecurrenceRule = "weekly" | "monthly" | "quarterly";

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  role: PartnerRole;
  theme_mode: ThemeMode;
  accent_color: string;
  nav_icons?: NavIconPrefs | null;
  created_at: string;
}

export interface Reflection2026 {
  id: string;
  user_id: string;
  author_name?: string;
  author_role?: PartnerRole;
  scope: ReflectionScope;
  category: ReflectionCategory;
  content: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  owner_id: string | null;
  scope: GoalScope;
  parent_goal_id: string | null;
  title: string;
  description: string;
  priority: GoalPriority;
  timeframe: GoalTimeframe;
  dream_tag: DreamTag;
  status: GoalStatus;
  progress: number; // 0 - 100
  due_date: string | null; // YYYY-MM-DD
  image_url: string | null;
  created_at: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  event_date: string; // ISO string or YYYY-MM-DDTHH:mm
  notes: string;
  image_url: string | null;
  is_recurring: boolean;
  recurrence_rule: RecurrenceRule | null;
  created_at?: string;
}

export interface DailyTask {
  id: string;
  user_id: string | null;
  scope: GoalScope;
  task_date: string; // YYYY-MM-DD
  title: string;
  time_slot: string | null;
  dream_tag: DreamTag;
  is_completed: boolean;
  created_at: string;
}

export interface GoogleCalendarSource {
  id: string;
  summary: string;
  backgroundColor: string;
  primary: boolean;
  selected: boolean;
}

export interface GoogleCalendarEvent {
  id: string;
  calendarId: string;
  calendarName: string;
  calendarColor: string;
  title: string;
  description: string;
  location: string | null;
  start: string; // ISO dateTime or YYYY-MM-DD
  end: string; // ISO dateTime or YYYY-MM-DD
  dateKey: string; // YYYY-MM-DD (local date of event start)
  isAllDay: boolean;
  htmlLink: string | null;
  hangoutLink: string | null;
}

export type GoogleCalendarSyncStatus =
  | "idle"
  | "syncing"
  | "connected"
  | "needs_permission"
  | "expired"
  | "error";

export interface DreamMeta {
  tag: DreamTag;
  label: string;
  subtitle: string;
  badgeColor: string;
}

export const DREAM_META: Record<DreamTag, DreamMeta> = {
  D: {
    tag: "D",
    label: "Discipline",
    subtitle: "Komitmen & konsistensi harian",
    badgeColor: "#6366f1",
  },
  R: {
    tag: "R",
    label: "Routine",
    subtitle: "Sistem & kebiasaan terstruktur",
    badgeColor: "#0ea5e9",
  },
  E: {
    tag: "E",
    label: "Education",
    subtitle: "Belajar, karir & skill baru",
    badgeColor: "#10b981",
  },
  A: {
    tag: "A",
    label: "Action",
    subtitle: "Eksekusi nyata & proyek konkret",
    badgeColor: "#f59e0b",
  },
  M: {
    tag: "M",
    label: "Mentality",
    subtitle: "Kesehatan mental, spiritual & relasi",
    badgeColor: "#ec4899",
  },
};

export const TIMEFRAME_META: Record<
  GoalTimeframe,
  { label: string; shortLabel: string; hint: string }
> = {
  yearly: {
    label: "Tahunan (12 Bulan)",
    shortLabel: "Tahunan",
    hint: "Visi besar sepanjang 2027",
  },
  semiannual: {
    label: "6 Bulanan",
    shortLabel: "6 Bulan",
    hint: "Semester 1 & Semester 2",
  },
  quarterly: {
    label: "3 Bulanan",
    shortLabel: "3 Bulan",
    hint: "Kuartal Q1, Q2, Q3, Q4",
  },
  monthly: {
    label: "1 Bulanan",
    shortLabel: "Bulanan",
    hint: "Fokus pencapaian bulan berjalan",
  },
  weekly: {
    label: "1 Mingguan",
    shortLabel: "Mingguan",
    hint: "Micro-habits & weekly checklist",
  },
};

export const PRIORITY_META: Record<
  GoalPriority,
  { label: string; subtitle: string; color: string; bg: string }
> = {
  primer: {
    label: "Primer",
    subtitle: "Wajib / Non-Negotiable",
    color: "#e11d48",
    bg: "rgba(225, 29, 72, 0.12)",
  },
  sekunder: {
    label: "Sekunder",
    subtitle: "Penting",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.12)",
  },
  tersier: {
    label: "Tersier",
    subtitle: "Bonus",
    color: "#0284c7",
    bg: "rgba(2, 132, 199, 0.12)",
  },
};

export const STATUS_META: Record<
  GoalStatus,
  { label: string; color: string; bg: string }
> = {
  todo: {
    label: "Belum Mulai",
    color: "#64748b",
    bg: "rgba(100, 116, 139, 0.14)",
  },
  in_progress: {
    label: "Berjalan",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.14)",
  },
  done: {
    label: "Selesai",
    color: "#16a34a",
    bg: "rgba(22, 163, 74, 0.14)",
  },
};

export const REFLECTION_CATEGORY_META: Record<
  ReflectionCategory,
  { label: string; subtitle: string; color: string }
> = {
  wins: {
    label: "Wins",
    subtitle: "Pencapaian & hal yang patut disyukuri di 2026",
    color: "#16a34a",
  },
  lessons: {
    label: "Lessons",
    subtitle: "Tantangan, kegagalan & pelajaran berharga",
    color: "#d97706",
  },
  relationship: {
    label: "Relationship",
    subtitle: "Komunikasi, kualitas waktu & dukungan pasangan",
    color: "#ec4899",
  },
};

export interface ThemePreset {
  id: string;
  name: string;
  hex: string;
  description: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "sage",
    name: "Sage Green",
    hex: "#52796f",
    description: "Tenang, alami & fokus",
  },
  {
    id: "rose",
    name: "Soft Rose",
    hex: "#e15b84",
    description: "Hangat, romantis & personal",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    hex: "#0284c7",
    description: "Segar, jernih & produktif",
  },
  {
    id: "lavender",
    name: "Lavender",
    hex: "#6366f1",
    description: "Kreatif, modern & elegan",
  },
  {
    id: "amber",
    name: "Warm Amber",
    hex: "#d97706",
    description: "Berenergi & penuh semangat",
  },
  {
    id: "monochrome",
    name: "Monochrome",
    hex: "#475569",
    description: "Minimalis ala Notion",
  },
];
