"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CalendarEvent,
  Goal,
  GoalScope,
  GoalStatus,
  GoogleCalendarEvent,
  GoogleCalendarSource,
  GoogleCalendarSyncStatus,
  PartnerRole,
  Reflection2026,
  ThemeMode,
  UserProfile,
} from "@/types/lifeos";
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
  DEMO_PROFILES,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_GOALS_2027,
  INITIAL_REFLECTIONS_2026,
} from "@/lib/seedData";
import { applyThemeToDocument, normalizeHex } from "@/lib/themeUtils";

const STORAGE_KEY_PROFILES = "lifeos_dream2027_profiles_v2";
const STORAGE_KEY_ACTIVE_ROLE = "lifeos_dream2027_active_role_v2";
const STORAGE_KEY_GOALS = "lifeos_dream2027_goals_v2";
const STORAGE_KEY_REFLECTIONS = "lifeos_dream2027_reflections_v2";
const STORAGE_KEY_EVENTS = "lifeos_dream2027_events_v2";

export type QuickScopeFilter = "all" | GoalScope;

interface LifeOsContextValue {
  // Auth & Environment
  isLoading: boolean;
  isSupabaseReady: boolean;
  isAuthenticated: boolean;
  authError: string | null;
  currentUser: UserProfile | null;
  partnerProfile: UserProfile | null;
  signInWithGoogle: () => Promise<void>;
  signInDemo: (role: PartnerRole) => void;
  switchDemoPartner: (role: PartnerRole) => void;
  signOut: () => Promise<void>;

  // Theme
  resolvedTheme: "light" | "dark";
  updateThemePreferences: (prefs: {
    theme_mode?: ThemeMode;
    accent_color?: string;
    display_name?: string;
  }) => Promise<void>;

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

  // Storage Upload (WebP)
  uploadWebpImage: (webpFile: File, fallbackDataUrl: string) => Promise<string>;
}

const LifeOsContext = createContext<LifeOsContextValue | null>(null);

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan quota error localStorage
  }
}

export function LifeOsProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [demoProfiles, setDemoProfiles] = useState<
    Record<PartnerRole, UserProfile>
  >(DEMO_PROFILES);
  const [activeRole, setActiveRole] = useState<PartnerRole | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<UserProfile | null>(null);
  const [supabasePartner, setSupabasePartner] = useState<UserProfile | null>(
    null
  );

  const [goals, setGoals] = useState<Goal[]>([]);
  const [reflections, setReflections] = useState<Reflection2026[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);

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

  const currentUser = isSupabaseConfigured
    ? supabaseUser
    : activeRole
      ? demoProfiles[activeRole]
      : null;

  const partnerProfile = isSupabaseConfigured
    ? supabasePartner
    : activeRole
      ? demoProfiles[activeRole === "partner_a" ? "partner_b" : "partner_a"]
      : null;

  const isAuthenticated = Boolean(currentUser);

  // Sync dynamic CSS variables whenever user theme preferences change
  useEffect(() => {
    const mode: ThemeMode = currentUser?.theme_mode ?? "system";
    const accent = currentUser?.accent_color ?? "#6366f1";
    const resolved = applyThemeToDocument(mode, accent);
    setResolvedTheme(resolved);

    if (mode !== "system" || typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => {
      setResolvedTheme(applyThemeToDocument("system", accent));
    };
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, [currentUser?.theme_mode, currentUser?.accent_color]);

  // Load initial state (Supabase or Local Demo Storage)
  const loadSupabaseData = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) return;

    const [profilesRes, goalsRes, reflectionsRes, eventsRes] =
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
          return {
            ...r,
            author_name: author?.display_name ?? "Partner",
            author_role: author?.role ?? "partner_a",
          };
        })
      );
    }

    if (eventsRes.data) {
      setEvents(eventsRes.data as CalendarEvent[]);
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
      if (!isSupabaseConfigured) {
        const storedProfiles = readLocal<Record<PartnerRole, UserProfile>>(
          STORAGE_KEY_PROFILES,
          DEMO_PROFILES
        );
        const storedRole = readLocal<PartnerRole | null>(
          STORAGE_KEY_ACTIVE_ROLE,
          null
        );
        const storedGoals = readLocal<Goal[]>(
          STORAGE_KEY_GOALS,
          INITIAL_GOALS_2027
        );
        const storedReflections = readLocal<Reflection2026[]>(
          STORAGE_KEY_REFLECTIONS,
          INITIAL_REFLECTIONS_2026
        );
        const storedEvents = readLocal<CalendarEvent[]>(
          STORAGE_KEY_EVENTS,
          INITIAL_CALENDAR_EVENTS
        );

        if (!mounted) return;
        setDemoProfiles(storedProfiles);
        setActiveRole(storedRole);
        setGoals(storedGoals);
        setReflections(storedReflections);
        setEvents(storedEvents);
        setIsLoading(false);
        return;
      }

      const sb = getSupabaseClient();
      if (!sb) {
        if (mounted) setIsLoading(false);
        return;
      }

      const handleSession = async (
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
          if (mounted) {
            setSupabaseUser(null);
            setIsLoading(false);
          }
          return;
        }

        const email = session.user.email || "";
        if (!isEmailWhitelisted(email)) {
          await sb.auth.signOut();
          if (mounted) {
            setAuthError(
              `Email "${email}" tidak terdaftar dalam whitelist pasangan LifeOS DREAM 2027.`
            );
            setSupabaseUser(null);
            setIsLoading(false);
          }
          return;
        }

        // Tangkap & simpan Google provider_token segera setelah login Google OAuth
        if (session.provider_token) {
          saveGoogleProviderToken(session.provider_token, email);
        }

        // Ensure profile exists
        const { data: existingProfile } = await sb
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle();

        let profile: UserProfile;
        if (existingProfile) {
          profile = existingProfile as UserProfile;
        } else {
          const { count } = await sb
            .from("profiles")
            .select("*", { count: "exact", head: true });
          const assignedRole: PartnerRole =
            (count ?? 0) === 0 ? "partner_a" : "partner_b";

          const newProfile: UserProfile = {
            id: session.user.id,
            email,
            display_name:
              session.user.user_metadata?.full_name ||
              email.split("@")[0] ||
              "Partner",
            avatar_url: session.user.user_metadata?.avatar_url || null,
            role: assignedRole,
            theme_mode: "system",
            accent_color: assignedRole === "partner_a" ? "#6366f1" : "#e15b84",
            created_at: new Date().toISOString(),
          };
          await sb.from("profiles").upsert(newProfile);
          profile = newProfile;
        }

        const { data: otherProfiles } = await sb
          .from("profiles")
          .select("*")
          .neq("id", session.user.id)
          .limit(1);

        if (!mounted) return;
        setSupabaseUser(profile);
        setSupabasePartner(
          (otherProfiles?.[0] as UserProfile | undefined) ?? null
        );
        setAuthError(null);
        await loadSupabaseData();
        // Otomatis tarik seluruh acara Google Calendar begitu login Google berhasil
        void runGoogleCalendarSync(email, session.provider_token);
        if (mounted) setIsLoading(false);
      };

      await handleSession();

      const {
        data: { subscription },
      } = sb.auth.onAuthStateChange((_event, nextSession) => {
        void handleSession(nextSession);
      });

      return () => {
        subscription.unsubscribe();
      };
    }

    const cleanupPromise = init();
    return () => {
      mounted = false;
      void cleanupPromise;
    };
  }, [loadSupabaseData, runGoogleCalendarSync]);

  // --- Auth Actions ---

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      setAuthError(
        "Supabase belum dikonfigurasi di .env.local. Gunakan tombol Mode Demo di bawah untuk mencoba langsung, atau isi kredensial Supabase kamu."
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
    if (!currentUser?.email) return;
    await runGoogleCalendarSync(currentUser.email);
  }, [currentUser?.email, runGoogleCalendarSync]);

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

  const signInDemo = useCallback((role: PartnerRole) => {
    setAuthError(null);
    setActiveRole(role);
    writeLocal(STORAGE_KEY_ACTIVE_ROLE, role);
  }, []);

  const switchDemoPartner = useCallback((role: PartnerRole) => {
    if (isSupabaseConfigured) return;
    setActiveRole(role);
    writeLocal(STORAGE_KEY_ACTIVE_ROLE, role);
  }, []);

  const signOut = useCallback(async () => {
    clearGoogleProviderToken();
    setGoogleCalendars([]);
    setGoogleEvents([]);
    setGoogleSyncStatus("idle");
    setGoogleSyncError(null);
    setGoogleLastSyncedAt(null);
    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) await sb.auth.signOut();
      setSupabaseUser(null);
      setSupabasePartner(null);
    } else {
      setActiveRole(null);
      writeLocal(STORAGE_KEY_ACTIVE_ROLE, null);
    }
  }, []);

  // --- Theme & Profile Preferences ---

  const updateThemePreferences = useCallback(
    async (prefs: {
      theme_mode?: ThemeMode;
      accent_color?: string;
      display_name?: string;
    }) => {
      if (!currentUser) return;
      const updated: UserProfile = {
        ...currentUser,
        ...(prefs.theme_mode ? { theme_mode: prefs.theme_mode } : {}),
        ...(prefs.accent_color
          ? { accent_color: normalizeHex(prefs.accent_color) }
          : {}),
        ...(prefs.display_name?.trim()
          ? { display_name: prefs.display_name.trim() }
          : {}),
      };

      if (isSupabaseConfigured) {
        setSupabaseUser(updated);
        const sb = getSupabaseClient();
        if (sb) {
          await sb
            .from("profiles")
            .update({
              theme_mode: updated.theme_mode,
              accent_color: updated.accent_color,
              display_name: updated.display_name,
            })
            .eq("id", updated.id);
        }
      } else {
        const nextProfiles = {
          ...demoProfiles,
          [updated.role]: updated,
        };
        setDemoProfiles(nextProfiles);
        writeLocal(STORAGE_KEY_PROFILES, nextProfiles);
      }
    },
    [currentUser, demoProfiles]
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
            ? currentUser?.id ?? null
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

      setGoals((prev) => {
        const next = [newGoal, ...prev];
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_GOALS, next);
        return next;
      });

      if (isSupabaseConfigured) {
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
      }
      return newGoal;
    },
    [currentUser?.id, partnerProfile?.id]
  );

  const updateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    setGoals((prev) => {
      const next = prev.map((g) => (g.id === id ? { ...g, ...updates } : g));
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_GOALS, next);
      return next;
    });

    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("goals").update(updates).eq("id", id);
      }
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
    setGoals((prev) => {
      const next = prev.filter((g) => g.id !== id);
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_GOALS, next);
      return next;
    });

    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("goals").delete().eq("id", id);
      }
    }
  }, []);

  // --- CRUD Reflections 2026 ---

  const addReflection = useCallback(
    async (
      payload: Omit<Reflection2026, "id" | "user_id" | "updated_at">
    ) => {
      if (!currentUser) return;
      const newRef: Reflection2026 = {
        ...payload,
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `ref-${Date.now()}`,
        user_id: currentUser.id,
        author_name: currentUser.display_name,
        author_role: currentUser.role,
        updated_at: new Date().toISOString(),
      };

      setReflections((prev) => {
        const next = [newRef, ...prev];
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_REFLECTIONS, next);
        return next;
      });

      if (isSupabaseConfigured) {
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
      }
    },
    [currentUser]
  );

  const updateReflection = useCallback(
    async (
      id: string,
      updates: Partial<Pick<Reflection2026, "content" | "category" | "scope">>
    ) => {
      const timestamp = new Date().toISOString();
      setReflections((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, ...updates, updated_at: timestamp } : r
        );
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_REFLECTIONS, next);
        return next;
      });

      if (isSupabaseConfigured) {
        const sb = getSupabaseClient();
        if (sb) {
          await sb
            .from("reflections_2026")
            .update({ ...updates, updated_at: timestamp })
            .eq("id", id);
        }
      }
    },
    []
  );

  const deleteReflection = useCallback(async (id: string) => {
    setReflections((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_REFLECTIONS, next);
      return next;
    });

    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("reflections_2026").delete().eq("id", id);
      }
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

      setEvents((prev) => {
        const next = [...prev, newEvt].sort(
          (a, b) =>
            new Date(a.event_date).getTime() - new Date(b.event_date).getTime()
        );
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_EVENTS, next);
        return next;
      });

      if (isSupabaseConfigured) {
        const sb = getSupabaseClient();
        if (sb) {
          await sb.from("calendar_events").insert(newEvt);
        }
      }

      return newEvt;
    },
    []
  );

  const updateEvent = useCallback(
    async (id: string, updates: Partial<CalendarEvent>) => {
      setEvents((prev) => {
        const next = prev
          .map((e) => (e.id === id ? { ...e, ...updates } : e))
          .sort(
            (a, b) =>
              new Date(a.event_date).getTime() -
              new Date(b.event_date).getTime()
          );
        if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_EVENTS, next);
        return next;
      });

      if (isSupabaseConfigured) {
        const sb = getSupabaseClient();
        if (sb) {
          await sb.from("calendar_events").update(updates).eq("id", id);
        }
      }
    },
    []
  );

  const deleteEvent = useCallback(async (id: string) => {
    setEvents((prev) => {
      const next = prev.filter((e) => e.id !== id);
      if (!isSupabaseConfigured) writeLocal(STORAGE_KEY_EVENTS, next);
      return next;
    });

    if (isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        await sb.from("calendar_events").delete().eq("id", id);
      }
    }
  }, []);

  // --- Supabase Storage WebP Upload Pipeline (DESIGN.md Section 4) ---

  const uploadWebpImage = useCallback(
    async (webpFile: File, fallbackDataUrl: string): Promise<string> => {
      const sb = getSupabaseClient();
      if (!sb || !currentUser) {
        return fallbackDataUrl;
      }

      const filePath = `${currentUser.id}/${Date.now()}-${webpFile.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await sb.storage
        .from("goal-images")
        .upload(filePath, webpFile, {
          contentType: "image/webp",
          cacheControl: "31536000", // Cache 1 tahun sesuai PRD & DESIGN.md
          upsert: false,
        });

      if (error) {
        console.warn("Gagal upload ke Supabase Storage, gunakan preview lokal:", error);
        return fallbackDataUrl;
      }

      const { data } = sb.storage.from("goal-images").getPublicUrl(filePath);
      return data.publicUrl;
    },
    [currentUser]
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
      signInDemo,
      switchDemoPartner,
      signOut,
      resolvedTheme,
      updateThemePreferences,
      scopeFilter,
      setScopeFilter,
      isQuickGoalOpen,
      openQuickGoalModal: () => setIsQuickGoalOpen(true),
      closeQuickGoalModal: () => setIsQuickGoalOpen(false),
      goals,
      reflections,
      events,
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
      uploadWebpImage,
    }),
    [
      isLoading,
      isAuthenticated,
      authError,
      currentUser,
      partnerProfile,
      signInWithGoogle,
      signInDemo,
      switchDemoPartner,
      signOut,
      resolvedTheme,
      updateThemePreferences,
      scopeFilter,
      isQuickGoalOpen,
      goals,
      reflections,
      events,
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
