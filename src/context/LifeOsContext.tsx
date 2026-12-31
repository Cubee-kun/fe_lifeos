"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CalendarEvent,
  DailyTask,
  DreamTag,
  Goal,
  GoalScope,
  GoalStatus,
  GoogleCalendarEvent,
  GoogleCalendarSource,
  GoogleCalendarSyncStatus,
  NavIconPrefs,
  PartnerRole,
  Reflection2026,
  ThemeMode,
  UserProfile,
} from "@/types/lifeos";
import { resolveNavIcons } from "@/lib/navIcons";
import {
  clearGoogleProviderToken,
  fetchGoogleCalendarBundle,
  getGoogleProviderToken,
  GOOGLE_CALENDAR_SCOPE,
  GoogleCalendarApiError,
  readCachedGoogleCalendar,
  saveGoogleProviderToken,
  writeCachedGoogleCalendar,
} from "@/lib/googleCalendar";
import {
  getSupabaseClient,
  isEmailWhitelisted,
  isSupabaseConfigured,
} from "@/lib/supabase";
import {
  applyThemeToDocument,
  normalizeHex,
  readLocalThemePrefs,
  saveLocalThemePrefs,
} from "@/lib/themeUtils";

export type QuickScopeFilter = "all" | GoalScope;
export type ThemeSaveStatus = "idle" | "saving" | "saved" | "error";

function resolvePartnerRole(
  email?: string | null,
  fallback?: PartnerRole
): PartnerRole {
  const lower = (email ?? "").toLowerCase();
  if (lower.includes("bela")) return "partner_b";
  if (lower.includes("aslam")) return "partner_a";
  return fallback ?? "partner_a";
}

interface LifeOsContextValue {
  // Auth & Environment
  isLoading: boolean;
  isSupabaseReady: boolean;
  isAuthenticated: boolean;
  authError: string | null;
  currentUser: UserProfile | null;
  partnerProfile: UserProfile | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;

  // Theme
  resolvedTheme: "light" | "dark";
  themeSaveStatus: ThemeSaveStatus;
  themeSaveError: string | null;
  updateThemePreferences: (
    prefs: {
      theme_mode?: ThemeMode;
      accent_color?: string;
      display_name?: string;
      nav_icons?: NavIconPrefs;
      custom_bg_url?: string | null;
    },
    options?: { immediate?: boolean }
  ) => Promise<boolean>;

  // Global Quick Filter (Desktop Sidebar)
  scopeFilter: QuickScopeFilter;
  setScopeFilter: (scope: QuickScopeFilter) => void;

  // Quick Create Goal Modal trigger (for FAB / CTA)
  isQuickGoalOpen: boolean;
  openQuickGoalModal: () => void;
  closeQuickGoalModal: () => void;

  // Data Collections
  goals: Goal[];
  reflections: Reflection2026[];
  events: CalendarEvent[];
  dailyTasks: DailyTask[];

  // Google Calendar Live Sync
  googleCalendars: GoogleCalendarSource[];
  googleEvents: GoogleCalendarEvent[];
  googleSyncStatus: GoogleCalendarSyncStatus;
  googleSyncError: string | null;
  googleLastSyncedAt: string | null;
  syncGoogleCalendar: () => Promise<void>;
  reconnectGoogleCalendar: () => Promise<void>;
  toggleGoogleCalendarSource: (calendarId: string) => void;

  // CRUD Goals
  addGoal: (
    payload: Omit<Goal, "id" | "created_at" | "owner_id">
  ) => Promise<Goal>;
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>;
  toggleGoalDone: (goal: Goal) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  // CRUD Reflections 2026
  addReflection: (
    payload: Omit<Reflection2026, "id" | "user_id" | "updated_at">
  ) => Promise<void>;
  updateReflection: (
    id: string,
    updates: Partial<Pick<Reflection2026, "content" | "category" | "scope">>
  ) => Promise<void>;
  deleteReflection: (id: string) => Promise<void>;

  // CRUD Calendar Events
  addEvent: (payload: Omit<CalendarEvent, "id">) => Promise<CalendarEvent>;
  updateEvent: (id: string, updates: Partial<CalendarEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;

  // CRUD Daily Tasks (Tasklist & Checkbox Harian)
  addDailyTask: (payload: {
    title: string;
    task_date: string;
    scope: GoalScope;
    dream_tag: DreamTag;
    time_slot?: string | null;
  }) => Promise<DailyTask>;
  toggleDailyTask: (task: DailyTask) => Promise<void>;
  deleteDailyTask: (id: string) => Promise<void>;

  // Storage Upload (WebP)
  uploadWebpImage: (webpFile: File, fallbackDataUrl: string) => Promise<string>;
}

const LifeOsContext = createContext<LifeOsContextValue | null>(null);

export function LifeOsProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [partnerProfile, setPartnerProfile] = useState<UserProfile | null>(
    null
  );

  const currentUserRef = useRef<UserProfile | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);
  const themeDebounceTimerRef = useRef<number | null>(null);
  const themeSavedNoticeTimerRef = useRef<number | null>(null);

  const [goals, setGoals] = useState<Goal[]>([]);
  const [reflections, setReflections] = useState<Reflection2026[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);

  // Google Calendar Live Sync State
  const [googleCalendars, setGoogleCalendars] = useState<
    GoogleCalendarSource[]
  >([]);
  const [googleEvents, setGoogleEvents] = useState<GoogleCalendarEvent[]>([]);
  const [googleSyncStatus, setGoogleSyncStatus] =
    useState<GoogleCalendarSyncStatus>("idle");
  const [googleSyncError, setGoogleSyncError] = useState<string | null>(null);
  const [googleLastSyncedAt, setGoogleLastSyncedAt] = useState<string | null>(
    null
  );

  const [scopeFilter, setScopeFilter] = useState<QuickScopeFilter>("all");
  const [isQuickGoalOpen, setIsQuickGoalOpen] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [themeSaveStatus, setThemeSaveStatus] =
    useState<ThemeSaveStatus>("idle");
  const [themeSaveError, setThemeSaveError] = useState<string | null>(null);

  const isAuthenticated = Boolean(currentUser);

  // Keep ref in sync so async/debounced callbacks never read stale state
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // Apply cached last-used theme immediately on mount (before auth finishes) to prevent flash
  useEffect(() => {
    const cached = readLocalThemePrefs();
    if (cached) {
      setResolvedTheme(
        applyThemeToDocument(cached.theme_mode, cached.accent_color)
      );
    }
  }, []);

  // Sync dynamic CSS variables whenever user theme preferences change
  useEffect(() => {
    if (!currentUser) return;
    const mode: ThemeMode = currentUser.theme_mode;
    const accent = currentUser.accent_color;
    const resolved = applyThemeToDocument(mode, accent);
    setResolvedTheme(resolved);

    if (mode !== "system" || typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      setResolvedTheme(applyThemeToDocument("system", accent));
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [currentUser?.theme_mode, currentUser?.accent_color, currentUser]);

  const loadSupabaseData = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const [profilesRes, goalsRes, reflectionsRes, eventsRes, dailyTasksRes] =
      await Promise.all([
        sb.from("profiles").select("*"),
        sb.from("goals").select("*").order("created_at", { ascending: false }),
        sb
          .from("reflections_2026")
          .select("*")
          .order("updated_at", { ascending: false }),
        sb
          .from("calendar_events")
          .select("*")
          .order("event_date", { ascending: true }),
        sb
          .from("daily_tasks")
          .select("*")
          .order("created_at", { ascending: true }),
      ]);

    const allProfiles = (profilesRes.data as UserProfile[] | null) ?? [];
    const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

    if (goalsRes.data) {
      setGoals(
        (goalsRes.data as Goal[]).map((g) => ({
          ...g,
          progress:
            typeof g.progress === "number"
              ? g.progress
              : g.status === "done"
                ? 100
                : g.status === "in_progress"
                  ? 50
                  : 0,
        }))
      );
    }

    if (reflectionsRes.data) {
      setReflections(
        (reflectionsRes.data as Reflection2026[]).map((r) => {
          const author = profileMap.get(r.user_id);
          const resolvedRole = resolvePartnerRole(author?.email, author?.role);
          return {
            ...r,
            author_name:
              author?.display_name ??
              (resolvedRole === "partner_b" ? "Bela" : "Aslam"),
            author_role: resolvedRole,
          };
        })
      );
    }

    if (eventsRes.data) {
      setEvents(eventsRes.data as CalendarEvent[]);
    }

    if (dailyTasksRes.data) {
      const rows = dailyTasksRes.data as DailyTask[];
      setDailyTasks(rows);
      try {
        window.localStorage.setItem(
          "lifeos_daily_tasks_cache_v1",
          JSON.stringify(rows)
        );
      } catch {
        // ignore
      }
    } else if (typeof window !== "undefined") {
      try {
        const cached = window.localStorage.getItem(
          "lifeos_daily_tasks_cache_v1"
        );
        if (cached) setDailyTasks(JSON.parse(cached) as DailyTask[]);
      } catch {
        // ignore
      }
    }
  }, []);

  const runGoogleCalendarSync = useCallback(
    async (email: string, explicitToken?: string | null) => {
      const cached = readCachedGoogleCalendar(email);
      if (cached) {
        setGoogleCalendars(cached.calendars);
        setGoogleEvents(cached.events);
        setGoogleLastSyncedAt(cached.syncedAt);
      }

      const token = explicitToken || getGoogleProviderToken(email);
      if (!token) {
        setGoogleSyncStatus(cached ? "expired" : "needs_permission");
        setGoogleSyncError(null);
        return;
      }

      setGoogleSyncStatus("syncing");
      setGoogleSyncError(null);

      try {
        const bundle = await fetchGoogleCalendarBundle(token);
        const syncedAt = new Date().toISOString();
        setGoogleCalendars((prev) => {
          const prevSelection = new Map(prev.map((c) => [c.id, c.selected]));
          return bundle.calendars.map((c) => ({
            ...c,
            selected: prevSelection.has(c.id)
              ? Boolean(prevSelection.get(c.id))
              : c.selected,
          }));
        });
        setGoogleEvents(bundle.events);
        setGoogleLastSyncedAt(syncedAt);
        setGoogleSyncStatus("connected");
        writeCachedGoogleCalendar(email, {
          calendars: bundle.calendars,
          events: bundle.events,
          syncedAt,
        });
      } catch (err) {
        if (err instanceof GoogleCalendarApiError) {
          if (err.code === "EXPIRED") {
            clearGoogleProviderToken();
            setGoogleSyncStatus("expired");
          } else if (err.code === "SCOPE_MISSING") {
            clearGoogleProviderToken();
            setGoogleSyncStatus("needs_permission");
          } else {
            setGoogleSyncStatus("error");
          }
          setGoogleSyncError(err.message);
        } else {
          setGoogleSyncStatus("error");
          setGoogleSyncError(
            err instanceof Error
              ? err.message
              : "Gagal menyinkronkan Google Calendar."
          );
        }
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      const sb = getSupabaseClient();
      if (!sb) {
        if (mounted) {
          setAuthError(
            "Environment variable Supabase (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) belum dikonfigurasi."
          );
          setIsLoading(false);
        }
        return;
      }

      const handleSession = async (
        authEvent: string,
        incomingSession?: {
          user?: {
            id: string;
            email?: string;
            user_metadata?: Record<string, string>;
          };
          provider_token?: string | null;
        } | null
      ) => {
        const session =
          incomingSession !== undefined
            ? incomingSession
            : (await sb.auth.getSession()).data.session;

        if (!session?.user) {
          loadedUserIdRef.current = null;
          if (mounted) {
            setCurrentUser(null);
            setPartnerProfile(null);
            setIsLoading(false);
          }
          return;
        }

        const email = session.user.email || "";
        if (!isEmailWhitelisted(email)) {
          await sb.auth.signOut();
          loadedUserIdRef.current = null;
          if (mounted) {
            setAuthError(
              `Email "${email}" tidak terdaftar dalam whitelist pasangan LifeOS DREAM 2027.`
            );
            setCurrentUser(null);
            setPartnerProfile(null);
            setIsLoading(false);
          }
          return;
        }

        // Tangkap & simpan Google provider_token jika tersedia
        if (session.provider_token) {
          saveGoogleProviderToken(session.provider_token, email);
        }

        // PENTING: Jika user yang sama sudah ter-load dan ini hanya TOKEN_REFRESHED
        // atau re-focus tab (SIGNED_IN berulang), JANGAN timpa state currentUser/tema!
        if (
          loadedUserIdRef.current === session.user.id &&
          currentUserRef.current
        ) {
          if (session.provider_token && authEvent === "SIGNED_IN") {
            void runGoogleCalendarSync(email, session.provider_token);
          }
          if (mounted) setIsLoading(false);
          return;
        }

        // Load profile dari Supabase
        const { data: existingProfile } = await sb
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle();

        const localCachedTheme = readLocalThemePrefs(session.user.id);

        let profile: UserProfile;
        if (existingProfile) {
          const dbProfile = existingProfile as UserProfile & {
            nav_icons?: (NavIconPrefs & { _custom_bg_url?: string | null }) | null;
          };
          const mergedIcons = resolveNavIcons(
            dbProfile.nav_icons ?? localCachedTheme?.nav_icons
          );
          const embeddedCustomBg =
            typeof dbProfile.nav_icons?._custom_bg_url === "string"
              ? dbProfile.nav_icons._custom_bg_url
              : null;
          const resolvedCustomBg =
            dbProfile.custom_bg_url ??
            embeddedCustomBg ??
            localCachedTheme?.custom_bg_url ??
            null;
          profile = {
            ...dbProfile,
            role: resolvePartnerRole(dbProfile.email || email, dbProfile.role),
            theme_mode:
              dbProfile.theme_mode || localCachedTheme?.theme_mode || "system",
            accent_color: normalizeHex(
              dbProfile.accent_color || localCachedTheme?.accent_color || "#6366f1"
            ),
            nav_icons: mergedIcons,
            custom_bg_url: resolvedCustomBg,
          };
          saveLocalThemePrefs(profile.id, {
            theme_mode: profile.theme_mode,
            accent_color: profile.accent_color,
            nav_icons: mergedIcons,
            custom_bg_url: resolvedCustomBg,
          });
        } else {
          const { count } = await sb
            .from("profiles")
            .select("*", { count: "exact", head: true });
          const assignedRole: PartnerRole = resolvePartnerRole(
            email,
            (count ?? 0) === 0 ? "partner_a" : "partner_b"
          );

          const defaultAccent =
            localCachedTheme?.accent_color ??
            (assignedRole === "partner_a" ? "#6366f1" : "#e15b84");
          const defaultMode: ThemeMode =
            localCachedTheme?.theme_mode ?? "system";
          const defaultIcons = resolveNavIcons(localCachedTheme?.nav_icons);

          const newProfile: UserProfile = {
            id: session.user.id,
            email,
            display_name:
              session.user.user_metadata?.full_name ||
              email.split("@")[0] ||
              "Partner",
            avatar_url: session.user.user_metadata?.avatar_url || null,
            role: assignedRole,
            theme_mode: defaultMode,
            accent_color: defaultAccent,
            nav_icons: defaultIcons,
            custom_bg_url: localCachedTheme?.custom_bg_url ?? null,
            created_at: new Date().toISOString(),
          };
          const { error: upsertErr } = await sb
            .from("profiles")
            .upsert(newProfile, { onConflict: "id" });
          if (
            upsertErr &&
            (upsertErr.message.includes("nav_icons") ||
              upsertErr.message.includes("custom_bg_url"))
          ) {
            const {
              nav_icons: _omit,
              custom_bg_url: _omitBg,
              ...withoutExtras
            } = newProfile;
            void _omit;
            void _omitBg;
            await sb
              .from("profiles")
              .upsert(withoutExtras, { onConflict: "id" });
          }
          profile = newProfile;
        }

        const { data: otherProfiles } = await sb
          .from("profiles")
          .select("*")
          .neq("id", session.user.id)
          .limit(1);

        if (!mounted) return;
        loadedUserIdRef.current = profile.id;
        currentUserRef.current = profile;
        setCurrentUser(profile);
        setPartnerProfile(
          (otherProfiles?.[0] as UserProfile | undefined) ?? null
        );
        setAuthError(null);
        await loadSupabaseData();
        // Otomatis tarik seluruh acara Google Calendar begitu login Google berhasil
        void runGoogleCalendarSync(email, session.provider_token);
        if (mounted) setIsLoading(false);
      };

      await handleSession("INITIAL_LOAD");

      const {
        data: { subscription },
      } = sb.auth.onAuthStateChange((event, nextSession) => {
        if (event === "SIGNED_OUT") {
          loadedUserIdRef.current = null;
          currentUserRef.current = null;
          if (mounted) {
            setCurrentUser(null);
            setPartnerProfile(null);
          }
          return;
        }
        void handleSession(event, nextSession);
      });

      return () => {
        subscription.unsubscribe();
      };
    }

    const cleanupPromise = init();
    return () => {
      mounted = false;
      if (themeDebounceTimerRef.current) {
        window.clearTimeout(themeDebounceTimerRef.current);
      }
      if (themeSavedNoticeTimerRef.current) {
        window.clearTimeout(themeSavedNoticeTimerRef.current);
      }
      void cleanupPromise;
    };
  }, [loadSupabaseData, runGoogleCalendarSync]);

  // --- Auth Actions ---

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      setAuthError(
        "Supabase belum dikonfigurasi. Pastikan Environment Variables sudah diisi di Netlify / .env.local."
      );
      return;
    }

    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        scopes: GOOGLE_CALENDAR_SCOPE,
        redirectTo:
          typeof window !== "undefined" ? window.location.href : undefined,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
      },
    });
    if (error) {
      setAuthError(error.message);
    }
  }, []);

  const syncGoogleCalendar = useCallback(async () => {
    const email = currentUserRef.current?.email;
    if (!email) return;
    await runGoogleCalendarSync(email);
  }, [runGoogleCalendarSync]);

  const reconnectGoogleCalendar = useCallback(async () => {
    await signInWithGoogle();
  }, [signInWithGoogle]);

  const toggleGoogleCalendarSource = useCallback((calendarId: string) => {
    setGoogleCalendars((prev) =>
      prev.map((c) =>
        c.id === calendarId ? { ...c, selected: !c.selected } : c
      )
    );
  }, []);

  const signOut = useCallback(async () => {
    clearGoogleProviderToken();
    loadedUserIdRef.current = null;
    currentUserRef.current = null;
    setGoogleCalendars([]);
    setGoogleEvents([]);
    setGoogleSyncStatus("idle");
    setGoogleSyncError(null);
    setGoogleLastSyncedAt(null);
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    setCurrentUser(null);
    setPartnerProfile(null);
  }, []);

  // --- Theme & Profile Preferences (Persisted to localStorage + Supabase upsert) ---

  const persistProfileToSupabase = useCallback(
    async (profile: UserProfile): Promise<boolean> => {
      const sb = getSupabaseClient();
      if (!sb) return false;

      setThemeSaveStatus("saving");
      setThemeSaveError(null);

      const basePayload = {
        id: profile.id,
        email: profile.email,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        role: profile.role,
        theme_mode: profile.theme_mode,
        accent_color: profile.accent_color,
      };

      const iconsWithBgFallback = {
        ...resolveNavIcons(profile.nav_icons),
        _custom_bg_url: profile.custom_bg_url ?? null,
      };

      let { error } = await sb.from("profiles").upsert(
        {
          ...basePayload,
          nav_icons: iconsWithBgFallback,
          custom_bg_url: profile.custom_bg_url ?? null,
        },
        { onConflict: "id" }
      );

      // Jika kolom custom_bg_url belum dibuat di DB, tetap simpan ke nav_icons JSONB!
      if (error && error.message.toLowerCase().includes("custom_bg_url")) {
        const retryWithJson = await sb.from("profiles").upsert(
          {
            ...basePayload,
            nav_icons: iconsWithBgFallback,
          },
          { onConflict: "id" }
        );
        error = retryWithJson.error;
      }

      // Jika kolom nav_icons juga belum ada di DB, tetap simpan tema & warna!
      if (error && error.message.toLowerCase().includes("nav_icons")) {
        const retry = await sb
          .from("profiles")
          .upsert(basePayload, { onConflict: "id" });
        error = retry.error;
      }

      if (error) {
        console.error("Gagal menyimpan preferensi tema ke Supabase:", error);
        setThemeSaveStatus("error");
        setThemeSaveError(
          `Tema aktif di perangkat ini, tapi gagal sync ke Supabase: ${error.message}`
        );
        return false;
      }

      setThemeSaveStatus("saved");
      if (themeSavedNoticeTimerRef.current) {
        window.clearTimeout(themeSavedNoticeTimerRef.current);
      }
      themeSavedNoticeTimerRef.current = window.setTimeout(() => {
        setThemeSaveStatus("idle");
      }, 2500);
      return true;
    },
    []
  );

  const updateThemePreferences = useCallback(
    async (
      prefs: {
        theme_mode?: ThemeMode;
        accent_color?: string;
        display_name?: string;
        nav_icons?: NavIconPrefs;
        custom_bg_url?: string | null;
      },
      options?: { immediate?: boolean }
    ): Promise<boolean> => {
      const base = currentUserRef.current;
      if (!base) return false;

      const updated: UserProfile = {
        ...base,
        ...(prefs.theme_mode ? { theme_mode: prefs.theme_mode } : {}),
        ...(prefs.accent_color
          ? { accent_color: normalizeHex(prefs.accent_color) }
          : {}),
        ...(prefs.display_name?.trim()
          ? { display_name: prefs.display_name.trim() }
          : {}),
        ...(prefs.nav_icons
          ? { nav_icons: resolveNavIcons(prefs.nav_icons) }
          : {}),
        ...("custom_bg_url" in prefs
          ? { custom_bg_url: prefs.custom_bg_url ?? null }
          : {}),
      };

      // 1. Update ref, React state, DOM CSS variables, dan localStorage segera
      currentUserRef.current = updated;
      setCurrentUser(updated);
      setResolvedTheme(
        applyThemeToDocument(updated.theme_mode, updated.accent_color)
      );
      saveLocalThemePrefs(updated.id, {
        theme_mode: updated.theme_mode,
        accent_color: updated.accent_color,
        nav_icons: resolveNavIcons(updated.nav_icons),
        custom_bg_url: updated.custom_bg_url ?? null,
      });

      // 2. Simpan ke Supabase (debounce untuk drag color picker, langsung untuk klik tombol)
      if (themeDebounceTimerRef.current) {
        window.clearTimeout(themeDebounceTimerRef.current);
        themeDebounceTimerRef.current = null;
      }

      if (options?.immediate) {
        return persistProfileToSupabase(updated);
      }

      setThemeSaveStatus("saving");
      return new Promise<boolean>((resolve) => {
        themeDebounceTimerRef.current = window.setTimeout(async () => {
          themeDebounceTimerRef.current = null;
          const latest = currentUserRef.current ?? updated;
          const ok = await persistProfileToSupabase(latest);
          resolve(ok);
        }, 350);
      });
    },
    [persistProfileToSupabase]
  );

  // --- CRUD Goals (Optimistic UI) ---

  const addGoal = useCallback(
    async (
      payload: Omit<Goal, "id" | "created_at" | "owner_id">
    ): Promise<Goal> => {
      const ownerId =
        payload.scope === "couple"
          ? null
          : payload.scope === "me"
            ? currentUserRef.current?.id ?? null
            : partnerProfile?.id ?? null;

      const newGoal: Goal = {
        ...payload,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `goal-${Date.now()}`,
        owner_id: ownerId,
        created_at: new Date().toISOString(),
      };

      setGoals((prev) => [newGoal, ...prev]);

      const sb = getSupabaseClient();
      if (sb) {
        const { data } = await sb
          .from("goals")
          .insert(newGoal)
          .select()
          .single();
        if (data) {
          setGoals((prev) =>
            prev.map((g) => (g.id === newGoal.id ? (data as Goal) : g))
          );
          return data as Goal;
        }
      }
      return newGoal;
    },
    [partnerProfile?.id]
  );

  const updateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
    );

    const sb = getSupabaseClient();
    if (sb) {
      await sb.from("goals").update(updates).eq("id", id);
    }
  }, []);

  const toggleGoalDone = useCallback(
    async (goal: Goal) => {
      const nextStatus: GoalStatus = goal.status === "done" ? "todo" : "done";
      const nextProgress = nextStatus === "done" ? 100 : 0;
      await updateGoal(goal.id, { status: nextStatus, progress: nextProgress });
    },
    [updateGoal]
  );

  const deleteGoal = useCallback(async (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));

    const sb = getSupabaseClient();
    if (sb) {
      await sb.from("goals").delete().eq("id", id);
    }
  }, []);

  // --- CRUD Reflections 2026 ---

  const addReflection = useCallback(
    async (
      payload: Omit<Reflection2026, "id" | "user_id" | "updated_at">
    ) => {
      const activeUser = currentUserRef.current;
      if (!activeUser) return;
      const newRef: Reflection2026 = {
        ...payload,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `ref-${Date.now()}`,
        user_id: activeUser.id,
        author_name: activeUser.display_name,
        author_role: resolvePartnerRole(activeUser.email, activeUser.role),
        updated_at: new Date().toISOString(),
      };

      setReflections((prev) => [newRef, ...prev]);

      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("reflections_2026").insert({
          id: newRef.id,
          user_id: newRef.user_id,
          scope: newRef.scope,
          category: newRef.category,
          content: newRef.content,
          updated_at: newRef.updated_at,
        });
      }
    },
    []
  );

  const updateReflection = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Reflection2026, "content" | "category" | "scope">>
    ) => {
      const timestamp = new Date().toISOString();
      setReflections((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, ...updates, updated_at: timestamp } : r
        )
      );

      const sb = getSupabaseClient();
      if (sb) {
        await sb
          .from("reflections_2026")
          .update({ ...updates, updated_at: timestamp })
          .eq("id", id);
      }
    },
    []
  );

  const deleteReflection = useCallback(async (id: string) => {
    setReflections((prev) => prev.filter((r) => r.id !== id));

    const sb = getSupabaseClient();
    if (sb) {
      await sb.from("reflections_2026").delete().eq("id", id);
    }
  }, []);

  // --- CRUD Calendar Events ---

  const addEvent = useCallback(
    async (payload: Omit<CalendarEvent, "id">): Promise<CalendarEvent> => {
      const newEvt: CalendarEvent = {
        ...payload,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `evt-${Date.now()}`,
      };

      setEvents((prev) =>
        [...prev, newEvt].sort(
          (a, b) =>
            new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
        )
      );

      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("calendar_events").insert(newEvt);
      }

      return newEvt;
    },
    []
  );

  const updateEvent = useCallback(
    async (id: string, updates: Partial<CalendarEvent>) => {
      setEvents((prev) =>
        prev
          .map((e) => (e.id === id ? { ...e, ...updates } : e))
          .sort(
            (a, b) =>
              new Date(a.event_date).getTime() -
              new Date(b.event_date).getTime()
          )
      );

      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("calendar_events").update(updates).eq("id", id);
      }
    },
    []
  );

  const deleteEvent = useCallback(async (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));

    const sb = getSupabaseClient();
    if (sb) {
      await sb.from("calendar_events").delete().eq("id", id);
    }
  }, []);

  // --- CRUD Daily Tasks (Tasklist & Checkbox Harian) ---

  const saveDailyTasksCache = (items: DailyTask[]) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        "lifeos_daily_tasks_cache_v1",
        JSON.stringify(items)
      );
    } catch {
      // ignore
    }
  };

  const addDailyTask = useCallback(
    async (payload: {
      title: string;
      task_date: string;
      scope: GoalScope;
      dream_tag: DreamTag;
      time_slot?: string | null;
    }): Promise<DailyTask> => {
      const newTask: DailyTask = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `task-${Date.now()}`,
        user_id: currentUserRef.current?.id ?? null,
        scope: payload.scope,
        task_date: payload.task_date,
        title: payload.title.trim(),
        time_slot: payload.time_slot?.trim() || null,
        dream_tag: payload.dream_tag,
        is_completed: false,
        created_at: new Date().toISOString(),
      };

      setDailyTasks((prev) => {
        const next = [...prev, newTask];
        saveDailyTasksCache(next);
        return next;
      });

      const sb = getSupabaseClient();
      if (sb) {
        const { data } = await sb
          .from("daily_tasks")
          .insert(newTask)
          .select()
          .single();
        if (data) {
          setDailyTasks((prev) => {
            const next = prev.map((t) =>
              t.id === newTask.id ? (data as DailyTask) : t
            );
            saveDailyTasksCache(next);
            return next;
          });
          return data as DailyTask;
        }
      }
      return newTask;
    },
    []
  );

  const toggleDailyTask = useCallback(async (task: DailyTask) => {
    const nextCompleted = !task.is_completed;
    setDailyTasks((prev) => {
      const next = prev.map((t) =>
        t.id === task.id ? { ...t, is_completed: nextCompleted } : t
      );
      saveDailyTasksCache(next);
      return next;
    });

    const sb = getSupabaseClient();
    if (sb) {
      await sb
        .from("daily_tasks")
        .update({ is_completed: nextCompleted })
        .eq("id", task.id);
    }
  }, []);

  const deleteDailyTask = useCallback(async (id: string) => {
    setDailyTasks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveDailyTasksCache(next);
      return next;
    });

    const sb = getSupabaseClient();
    if (sb) {
      await sb.from("daily_tasks").delete().eq("id", id);
    }
  }, []);

  // --- Supabase Storage WebP Upload Pipeline (DESIGN.md Section 4) ---

  const uploadWebpImage = useCallback(
    async (webpFile: File, fallbackDataUrl: string): Promise<string> => {
      const sb = getSupabaseClient();
      const activeUser = currentUserRef.current;
      if (!sb || !activeUser) {
        return fallbackDataUrl;
      }

      const filePath = `${activeUser.id}/${Date.now()}-${webpFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await sb.storage
        .from("goal-images")
        .upload(filePath, webpFile, {
          contentType: "image/webp",
          cacheControl: "31536000", // Cache 1 tahun sesuai PRD & DESIGN.md
          upsert: false,
        });

      if (error) {
        console.warn("Gagal upload ke Supabase Storage:", error);
        return fallbackDataUrl;
      }

      const { data } = sb.storage.from("goal-images").getPublicUrl(filePath);
      return data.publicUrl;
    },
    []
  );

  const value = useMemo<LifeOsContextValue>(
    () => ({
      isLoading,
      isSupabaseReady: isSupabaseConfigured,
      isAuthenticated,
      authError,
      currentUser,
      partnerProfile,
      signInWithGoogle,
      signOut,
      resolvedTheme,
      themeSaveStatus,
      themeSaveError,
      updateThemePreferences,
      scopeFilter,
      setScopeFilter,
      isQuickGoalOpen,
      openQuickGoalModal: () => setIsQuickGoalOpen(true),
      closeQuickGoalModal: () => setIsQuickGoalOpen(false),
      goals,
      reflections,
      events,
      dailyTasks,
      googleCalendars,
      googleEvents,
      googleSyncStatus,
      googleSyncError,
      googleLastSyncedAt,
      syncGoogleCalendar,
      reconnectGoogleCalendar,
      toggleGoogleCalendarSource,
      addGoal,
      updateGoal,
      toggleGoalDone,
      deleteGoal,
      addReflection,
      updateReflection,
      deleteReflection,
      addEvent,
      updateEvent,
      deleteEvent,
      addDailyTask,
      toggleDailyTask,
      deleteDailyTask,
      uploadWebpImage,
    }),
    [
      isLoading,
      isAuthenticated,
      authError,
      currentUser,
      partnerProfile,
      signInWithGoogle,
      signOut,
      resolvedTheme,
      themeSaveStatus,
      themeSaveError,
      updateThemePreferences,
      scopeFilter,
      isQuickGoalOpen,
      goals,
      reflections,
      events,
      dailyTasks,
      googleCalendars,
      googleEvents,
      googleSyncStatus,
      googleSyncError,
      googleLastSyncedAt,
      syncGoogleCalendar,
      reconnectGoogleCalendar,
      toggleGoogleCalendarSource,
      addGoal,
      updateGoal,
      toggleGoalDone,
      deleteGoal,
      addReflection,
      updateReflection,
      deleteReflection,
      addEvent,
      updateEvent,
      deleteEvent,
      addDailyTask,
      toggleDailyTask,
      deleteDailyTask,
      uploadWebpImage,
    ]
  );

  return (
    <LifeOsContext.Provider value={value}>{children}</LifeOsContext.Provider>
  );
}

export function useLifeOs() {
  const ctx = useContext(LifeOsContext);
  if (!ctx) {
    throw new Error("useLifeOs harus dipanggil di dalam LifeOsProvider.");
  }
  return ctx;
}
