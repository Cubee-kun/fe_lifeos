import type {
  CalendarEvent,
  Goal,
  Reflection2026,
  UserProfile,
} from "@/types/lifeos";

export const DEMO_PROFILES: Record<"partner_a" | "partner_b", UserProfile> = {
  partner_a: {
    id: "partner-a-uuid",
    email: "partnera@gmail.com",
    display_name: "Partner A (Aku)",
    avatar_url: null,
    role: "partner_a",
    theme_mode: "light",
    accent_color: "#6366f1", // Lavender default
    created_at: "2026-12-20T08:00:00.000Z",
  },
  partner_b: {
    id: "partner-b-uuid",
    email: "partnerb@gmail.com",
    display_name: "Partner B (Kamu)",
    avatar_url: null,
    role: "partner_b",
    theme_mode: "dark",
    accent_color: "#e15b84", // Soft Rose default
    created_at: "2026-12-20T08:00:00.000Z",
  },
};

export const INITIAL_REFLECTIONS_2026: Reflection2026[] = [
  {
    id: "ref-1",
    user_id: "partner-a-uuid",
    author_name: "Partner A (Aku)",
    author_role: "partner_a",
    scope: "personal",
    category: "wins",
    content:
      "Berhasil menjaga konsistensi olahraga minimal 3x seminggu selama paruh kedua 2026 dan menyelesaikan proyek portofolio LifeOS v1.",
    updated_at: "2026-12-28T10:30:00.000Z",
  },
  {
    id: "ref-2",
    user_id: "partner-a-uuid",
    author_name: "Partner A (Aku)",
    author_role: "partner_a",
    scope: "personal",
    category: "lessons",
    content:
      "Masih sering terlalu ambisius menyusun daftar tugas harian tanpa jeda istirahat. Di 2027 perlu fokus pada 1-2 target Primer saja per minggu.",
    updated_at: "2026-12-28T11:15:00.000Z",
  },
  {
    id: "ref-3",
    user_id: "partner-b-uuid",
    author_name: "Partner B (Kamu)",
    author_role: "partner_b",
    scope: "personal",
    category: "wins",
    content:
      "Berhasil menabung dana darurat sesuai target dan mulai rutin membaca buku non-fiksi sebelum tidur.",
    updated_at: "2026-12-29T09:00:00.000Z",
  },
  {
    id: "ref-4",
    user_id: "partner-b-uuid",
    author_name: "Partner B (Kamu)",
    author_role: "partner_b",
    scope: "personal",
    category: "lessons",
    content:
      "Manajemen stres saat pekerjaan menumpuk masih perlu dilatih. Perlu lebih cepat bercerita daripada memendam sendiri.",
    updated_at: "2026-12-29T09:20:00.000Z",
  },
  {
    id: "ref-5",
    user_id: "partner-a-uuid",
    author_name: "Partner A (Aku)",
    author_role: "partner_a",
    scope: "couple",
    category: "relationship",
    content:
      "Sesi ngobrol santai tiap akhir bulan terbukti bikin komunikasi jauh lebih tenang dan minim salah paham. Wajib dijadikan Monthly Check-in rutin di 2027!",
    updated_at: "2026-12-30T14:00:00.000Z",
  },
  {
    id: "ref-6",
    user_id: "partner-b-uuid",
    author_name: "Partner B (Kamu)",
    author_role: "partner_b",
    scope: "couple",
    category: "wins",
    content:
      "Berhasil liburan bareng tanpa mengganggu tabungan utama dan saling mendukung di momen-momen sibuk akhir tahun.",
    updated_at: "2026-12-30T14:40:00.000Z",
  },
];

export const INITIAL_GOALS_2027: Goal[] = [
  {
    id: "goal-y-1",
    owner_id: null,
    scope: "couple",
    parent_goal_id: null,
    title: "Tabungan Bersama & Dana Masa Depan 2027",
    description:
      "Membangun fondasi finansial bersama secara disiplin melalui autodebet bulanan dan review keuangan tiap Monthly Check-in.",
    priority: "primer",
    timeframe: "yearly",
    dream_tag: "D",
    status: "in_progress",
    progress: 35,
    due_date: "2027-12-20",
    image_url: null,
    created_at: "2026-12-30T08:00:00.000Z",
  },
  {
    id: "goal-y-2",
    owner_id: "partner-a-uuid",
    scope: "me",
    parent_goal_id: null,
    title: "Kuasai Fullstack Architecture & Cloud Certification",
    description:
      "Menyelesaikan 2 sertifikasi teknis dan membangun 3 produk nyata berkualitas produksi sepanjang tahun 2027.",
    priority: "primer",
    timeframe: "yearly",
    dream_tag: "E",
    status: "in_progress",
    progress: 40,
    due_date: "2027-11-30",
    image_url: null,
    created_at: "2026-12-30T08:15:00.000Z",
  },
  {
    id: "goal-y-3",
    owner_id: "partner-b-uuid",
    scope: "partner",
    parent_goal_id: null,
    title: "Bangun Kebiasaan Sehat & Lari 10K Pertama",
    description:
      "Menjaga kebugaran fisik, pola tidur teratur 7 jam/hari, dan menyelesaikan race 10K bersama di Q4 2027.",
    priority: "sekunder",
    timeframe: "yearly",
    dream_tag: "R",
    status: "in_progress",
    progress: 25,
    due_date: "2027-10-18",
    image_url: null,
    created_at: "2026-12-30T08:25:00.000Z",
  },
  {
    id: "goal-s-1",
    owner_id: null,
    scope: "couple",
    parent_goal_id: "goal-y-1",
    title: "Semester 1: Capai 50% Target Dana Bersama",
    description:
      "Evaluasi pemasukan, pangkas pengeluaran impulsif, dan pastikan alokasi tabungan konsisten selama Jan–Jun 2027.",
    priority: "primer",
    timeframe: "semiannual",
    dream_tag: "D",
    status: "in_progress",
    progress: 50,
    due_date: "2027-06-30",
    image_url: null,
    created_at: "2026-12-30T08:30:00.000Z",
  },
  {
    id: "goal-q-1",
    owner_id: "partner-a-uuid",
    scope: "me",
    parent_goal_id: "goal-y-2",
    title: "Q1: Luncurkan LifeOS v2.0 DREAM 2027 ke Production",
    description:
      "Rilis web app PWA lengkap dengan Supabase Auth, WebP Vision Board, dan custom theme per pengguna.",
    priority: "primer",
    timeframe: "quarterly",
    dream_tag: "A",
    status: "done",
    progress: 100,
    due_date: "2027-03-31",
    image_url: null,
    created_at: "2026-12-30T08:40:00.000Z",
  },
  {
    id: "goal-q-2",
    owner_id: null,
    scope: "couple",
    parent_goal_id: null,
    title: "Q2: Quality Trip & Retreat Tengah Tahun",
    description:
      "Merencanakan liburan singkat 3 hari 2 malam tanpa laptop untuk recharge mental dan refleksi pertengahan tahun.",
    priority: "tersier",
    timeframe: "quarterly",
    dream_tag: "M",
    status: "todo",
    progress: 15,
    due_date: "2027-06-15",
    image_url: null,
    created_at: "2026-12-30T08:50:00.000Z",
  },
  {
    id: "goal-m-1",
    owner_id: null,
    scope: "couple",
    parent_goal_id: "goal-s-1",
    title: "Januari: Audit Anggaran & Setup Autodebet Bulanan",
    description:
      "Menyepakati pos tabungan, dana date night, dan batas pengeluaran bulanan bersama.",
    priority: "primer",
    timeframe: "monthly",
    dream_tag: "R",
    status: "in_progress",
    progress: 70,
    due_date: "2027-01-31",
    image_url: null,
    created_at: "2026-12-30T09:00:00.000Z",
  },
  {
    id: "goal-w-1",
    owner_id: null,
    scope: "couple",
    parent_goal_id: "goal-m-1",
    title: "Weekly Sunday Check-in 30 Menit (Tanpa Gadget)",
    description:
      "Review pencapaian minggu ini, saling mengapresiasi, dan sinkronkan agenda minggu depan.",
    priority: "primer",
    timeframe: "weekly",
    dream_tag: "M",
    status: "done",
    progress: 100,
    due_date: "2027-01-03",
    image_url: null,
    created_at: "2026-12-30T09:10:00.000Z",
  },
  {
    id: "goal-w-2",
    owner_id: "partner-a-uuid",
    scope: "me",
    parent_goal_id: "goal-y-2",
    title: "Deep Work & Belajar 4x Seminggu (Minimal 90 Menit)",
    description:
      "Fokus belajar dokumentasi arsitektur, latihan coding, dan mencatat ringkasan materi.",
    priority: "primer",
    timeframe: "weekly",
    dream_tag: "D",
    status: "in_progress",
    progress: 75,
    due_date: "2027-01-05",
    image_url: null,
    created_at: "2026-12-30T09:15:00.000Z",
  },
  {
    id: "goal-w-3",
    owner_id: "partner-b-uuid",
    scope: "partner",
    parent_goal_id: "goal-y-3",
    title: "Jogging Pagi / Workout 3x Seminggu",
    description:
      "Minimal 30 menit lari santai atau strength training untuk membangun stamina menuju 10K.",
    priority: "sekunder",
    timeframe: "weekly",
    dream_tag: "R",
    status: "todo",
    progress: 30,
    due_date: "2027-01-06",
    image_url: null,
    created_at: "2026-12-30T09:20:00.000Z",
  },
  {
    id: "goal-w-4",
    owner_id: null,
    scope: "couple",
    parent_goal_id: null,
    title: "Baca Buku / Podcast Edukasi & Share 1 Insight",
    description:
      "Setiap minggu masing-masing membagikan 1 hal baru yang dipelajari untuk saling menumbuhkan mindset.",
    priority: "tersier",
    timeframe: "weekly",
    dream_tag: "E",
    status: "todo",
    progress: 0,
    due_date: "2027-01-07",
    image_url: null,
    created_at: "2026-12-30T09:25:00.000Z",
  },
];

function getUpcomingCheckInIso(daysAhead: number, hour = 19): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: "evt-1",
    title: "Monthly Check-in & Coffee Date",
    event_date: getUpcomingCheckInIso(6, 19),
    notes:
      "Review progres tabungan bersama, evaluasi target bulanan DREAM 2027, dan rayakan small wins bulan ini di kafe favorit.",
    image_url: null,
    is_recurring: true,
    recurrence_rule: "monthly",
  },
  {
    id: "evt-2",
    title: "Weekly Sprint Sync & Gratitude Talk",
    event_date: getUpcomingCheckInIso(2, 20),
    notes:
      "Sinkronkan jadwal pekan depan agar tidak bentrok, cek checklist Weekly Discipline, dan berbagi 3 hal yang disyukuri.",
    image_url: null,
    is_recurring: true,
    recurrence_rule: "weekly",
  },
  {
    id: "evt-3",
    title: "Q1 Dream Review & Vision Board Update",
    event_date: getUpcomingCheckInIso(28, 16),
    notes:
      "Evaluasi target 3 bulanan Q1 dan perbarui foto-foto inspirasi di Vision Board untuk Q2 2027.",
    image_url: null,
    is_recurring: true,
    recurrence_rule: "quarterly",
  },
];
