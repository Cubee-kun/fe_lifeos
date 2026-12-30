# LifeOS — DREAM 2027 Couple Goal & Life Tracker (`fe_lifeos`)

Aplikasi web pribadi responsif & PWA-ready untuk merencanakan, melacak, dan mengevaluasi target tahun 2027 bersama pasangan berdasarkan motto **DREAM** (*Discipline, Routine, Education, Action, Mentality*).

## 🚀 Tech Stack
- **Frontend:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + CSS Custom Properties (`[data-theme="dark"]` & dynamic accent color)
- **Icons:** Lucide React
- **Media Optimization:** Native HTML5 Canvas API (`src/lib/convertToWebp.ts` — auto-resize max 1200px & convert ke `.webp` 80% di browser)
- **Backend & Database:** Supabase (PostgreSQL + Storage `goal-images` + Google OAuth + RLS)
- **Calendar Export:** Google Calendar Link & `.ics` file dengan reminder otomatis

## 🛠️ Cara Menjalankan di Lokal

1. Masuk ke folder `fe_lifeos` dan install dependencies:
   ```bash
   cd fe_lifeos
   npm install
   ```

2. (Opsional untuk sync cloud) Salin `.env.local.example` menjadi `.env.local` dan isi kredensial Supabase:
   ```bash
   cp .env.local.example .env.local
   ```
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6...
   NEXT_PUBLIC_ALLOWED_EMAILS=emailkamu@gmail.com,emailpacar@gmail.com
   ```
   > Tanpa `.env.local`, aplikasi tetap berjalan penuh menggunakan **Mode Pratinjau Pasangan (Lokal)** lengkap dengan fitur pindah akun Partner A / Partner B dan tema independen per pengguna.

3. Jalankan server development:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

## 🗄️ Setup Supabase
1. Buka Supabase Dashboard → **SQL Editor**, lalu jalankan isi file `supabase/schema.sql` (jangan lupa ubah dua email whitelist pada fungsi `public.is_whitelisted_couple()`).
2. Masuk ke **Authentication → Providers → Google**, aktifkan Google OAuth dengan Client ID & Secret dari Google Cloud Console.
3. Bucket Storage `goal-images` (khusus `image/webp`, max 2 MB) sudah otomatis dikonfigurasi oleh `supabase/schema.sql`.
