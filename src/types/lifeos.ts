export type PartnerRole = "partner_a" | "partner_b";

export type ThemeMode = "light" | "dark" | "system";

export type NavKey =
  | "home"
  | "calendar"
  | "todo"
  | "goals"
  | "habits"
  | "health"
  | "fitness"
  | "finance"
  | "notes"
  | "settings";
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
  custom_bg_url?: string | null;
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

export interface HabitItem {
  id: string;
  user_id: string | null;
  scope: GoalScope;
  title: string;
  dream_tag: DreamTag;
  target_per_week: number; // 1 - 7
  completed_dates: string[]; // Array of YYYY-MM-DD
  created_at: string;
}

export interface PeriodLog {
  id: string;
  user_id: string | null;
  start_date: string; // YYYY-MM-DD
  end_date: string | null; // YYYY-MM-DD
  cycle_length: number; // default 28
  period_length: number; // default 5
  flow_level: "ringan" | "sedang" | "deras";
  pain_level: number; // 0 - 5
  symptoms: string[];
  notes: string;
  created_at: string;
}

export interface FitnessLog {
  id: string;
  user_id: string | null;
  scope: GoalScope;
  activity_date: string; // YYYY-MM-DD
  workout_type: string;
  title: string;
  duration_minutes: number;
  calories: number;
  intensity: "ringan" | "sedang" | "tinggi";
  notes: string;
  created_at: string;
}

export interface FinanceEntry {
  id: string;
  user_id: string | null;
  scope: GoalScope;
  entry_date: string; // YYYY-MM-DD
  type: "income" | "expense";
  category: string;
  title: string;
  amount: number;
  notes: string;
  created_at: string;
}

export interface NoteItem {
  id: string;
  user_id: string | null;
  scope: GoalScope;
  category: string;
  title: string;
  content: string;
  is_pinned: boolean;
  updated_at: string;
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
  {
    label: string;
    fullTitle: string;
    subtitle: string;
    placeholder: string;
    color: string;
  }
> = {
  wins: {
    label: "Wins",
    fullTitle: "Kemenangan & Pencapaian (Wins)",
    subtitle:
      "Apa 3 hal terbaik yang berhasil kalian capai (baik secara individu maupun sebagai pasangan) di tahun 2026?",
    placeholder:
      "Contoh:\n• Pencapaian terbaik pertama di 2026...\n• Pencapaian terbaik kedua...\n• Pencapaian terbaik ketiga...",
    color: "#16a34a",
  },
  lessons: {
    label: "Lessons",
    fullTitle: "Tantangan & Pelajaran (Lessons)",
    subtitle:
      "Rencana apa yang meleset atau kebiasaan buruk apa yang masih sering muncul? Apa penyebab utamanya?",
    placeholder:
      "Contoh:\n• Rencana yang belum tercapai atau kebiasaan buruk yang sering muncul...\n• Penyebab utamanya & pelajaran untuk 2027...",
    color: "#d97706",
  },
  relationship: {
    label: "Pola Hubungan",
    fullTitle: "Pola Hubungan",
    subtitle:
      "Bagaimana cara komunikasi dan dukungan kalian selama 2026? Hal apa yang ingin dipertahankan dan apa yang perlu diperbaiki di 2027?",
    placeholder:
      "Contoh:\n• Komunikasi & dukungan baik yang ingin dipertahankan...\n• Hal yang perlu diperbaiki bersama di 2027...",
    color: "#ec4899",
  },
};

export interface ThemePreset {
  id: string;
  name: string;
  hex: string;
  description: string;
  emoji: string;
  wallpaper: string;
  sceneLabel: string;
  sidebarStart: string;
  sidebarEnd: string;
  lightCanvasA: string;
  lightCanvasB: string;
  darkCanvasA: string;
  darkCanvasB: string;
  highlight: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "emerald",
    name: "Hijau Emerald",
    hex: "#1f6a56",
    description: "Danau teratai & kodok",
    emoji: "🌿",
    wallpaper: "/themes/emerald.webp",
    sceneLabel: "Danau Teratai & Kodok 3D",
    sidebarStart: "#2a6052",
    sidebarEnd: "#153b32",
    lightCanvasA: "#f4f6ea",
    lightCanvasB: "#dfece5",
    darkCanvasA: "#0b1a16",
    darkCanvasB: "#112822",
    highlight: "#e5d3a3",
  },
  {
    id: "maroon",
    name: "Merah Maroon",
    hex: "#8b1e36",
    description: "Mawar velvet & senja",
    emoji: "🍷",
    wallpaper: "/themes/maroon.webp",
    sceneLabel: "Mawar Velvet & Bokeh 3D",
    sidebarStart: "#7b1c31",
    sidebarEnd: "#460d1b",
    lightCanvasA: "#fbf2f3",
    lightCanvasB: "#f2dfe3",
    darkCanvasA: "#190a0e",
    darkCanvasB: "#291017",
    highlight: "#f3cdb8",
  },
  {
    id: "sakura",
    name: "Sakura Rose",
    hex: "#d64d7d",
    description: "Pohon & guguran sakura",
    emoji: "🌸",
    wallpaper: "/themes/sakura.webp",
    sceneLabel: "Pohon & Guguran Sakura 3D",
    sidebarStart: "#b53966",
    sidebarEnd: "#6f1d3d",
    lightCanvasA: "#fff5f8",
    lightCanvasB: "#fce3ec",
    darkCanvasA: "#1c0d14",
    darkCanvasB: "#2c1420",
    highlight: "#ffd6e5",
  },
  {
    id: "ocean",
    name: "Ocean Deep",
    hex: "#146394",
    description: "Teluk laut & perahu layar",
    emoji: "🌊",
    wallpaper: "/themes/ocean.webp",
    sceneLabel: "Teluk Laut & Ombak 3D",
    sidebarStart: "#165985",
    sidebarEnd: "#0a304d",
    lightCanvasA: "#f0f7fc",
    lightCanvasB: "#dcebf7",
    darkCanvasA: "#091520",
    darkCanvasB: "#0f2436",
    highlight: "#b6e1fa",
  },
  {
    id: "lavender",
    name: "Royal Lavender",
    hex: "#6149c4",
    description: "Bukit lavender & senja",
    emoji: "🪻",
    wallpaper: "/themes/lavender.webp",
    sceneLabel: "Bukit Lavender 3D",
    sidebarStart: "#503ba8",
    sidebarEnd: "#2b1e63",
    lightCanvasA: "#f6f4ff",
    lightCanvasB: "#e6e0fb",
    darkCanvasA: "#110e21",
    darkCanvasB: "#1d1638",
    highlight: "#dcd4ff",
  },
  {
    id: "autumn",
    name: "Autumn Amber",
    hex: "#b45a1c",
    description: "Daun maple musim gugur",
    emoji: "🍁",
    wallpaper: "/themes/autumn.webp",
    sceneLabel: "Hutan Maple Musim Gugur 3D",
    sidebarStart: "#8f4514",
    sidebarEnd: "#4f2308",
    lightCanvasA: "#fcf7ef",
    lightCanvasB: "#f3e5d1",
    darkCanvasA: "#1a110a",
    darkCanvasB: "#2b1b0f",
    highlight: "#f7d7aa",
  },
  {
    id: "midnight",
    name: "Midnight Slate",
    hex: "#334155",
    description: "Danau malam & bulan sabit",
    emoji: "🌙",
    wallpaper: "/themes/midnight.webp",
    sceneLabel: "Danau Malam Berbintang 3D",
    sidebarStart: "#273449",
    sidebarEnd: "#0f172a",
    lightCanvasA: "#f8fafc",
    lightCanvasB: "#e9eff6",
    darkCanvasA: "#090e18",
    darkCanvasB: "#131c2e",
    highlight: "#cbd5e1",
  },
];
