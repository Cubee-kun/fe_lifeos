import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
const supabasePublicKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  "";

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabasePublicKey) &&
  !supabaseUrl.includes("your-project-id") &&
  !supabasePublicKey.includes("your-anon-public-key") &&
  !supabasePublicKey.includes("sb_publishable_xxx");

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedClient;
}

const PLACEHOLDER_EMAILS = new Set([
  "partnera@gmail.com",
  "partnerb@gmail.com",
]);

export function getAllowedEmails(): string[] {
  const raw = process.env.NEXT_PUBLIC_ALLOWED_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => Boolean(e) && !PLACEHOLDER_EMAILS.has(e));
}

export function isEmailWhitelisted(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowed = getAllowedEmails();
  if (allowed.length === 0) return true; // Jika whitelist belum disetel di env, izinkan selama testing
  return allowed.includes(email.trim().toLowerCase());
}
