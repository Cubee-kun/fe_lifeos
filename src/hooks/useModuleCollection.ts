"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { useLifeOs } from "@/context/LifeOsContext";

interface HasId {
  id: string;
}

export function useModuleCollection<T extends HasId>(options: {
  table: string;
  cacheKey: string;
  orderBy: string;
  ascending?: boolean;
}) {
  const { table, cacheKey, orderBy, ascending = false } = options;
  const { currentUser } = useLifeOs();

  const [items, setItems] = useState<T[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const persistCache = useCallback(
    (next: T[]) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
    },
    [cacheKey]
  );

  useEffect(() => {
    let mounted = true;

    // 1. Muat cache lokal segera agar instan
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(cacheKey);
        if (raw) {
          setItems(JSON.parse(raw) as T[]);
        }
      } catch {
        // ignore
      }
    }

    // 2. Sinkronisasi dengan Supabase
    async function load() {
      const sb = getSupabaseClient();
      if (!sb || !currentUser) {
        if (mounted) setIsLoaded(true);
        return;
      }

      const { data, error } = await sb
        .from(table)
        .select("*")
        .order(orderBy, { ascending });

      if (!mounted) return;
      if (!error && data) {
        const rows = data as T[];
        setItems(rows);
        persistCache(rows);
      }
      setIsLoaded(true);
    }

    void load();
    return () => {
      mounted = false;
    };
  }, [table, cacheKey, orderBy, ascending, currentUser?.id, currentUser, persistCache]);

  const addItem = useCallback(
    async (record: T): Promise<T> => {
      setItems((prev) => {
        const next = ascending ? [...prev, record] : [record, ...prev];
        persistCache(next);
        return next;
      });

      const sb = getSupabaseClient();
      if (sb) {
        const { data, error } = await sb
          .from(table)
          .insert(record)
          .select()
          .single();
        if (!error && data) {
          setItems((prev) => {
            const next = prev.map((it) =>
              it.id === record.id ? (data as T) : it
            );
            persistCache(next);
            return next;
          });
          return data as T;
        }
      }
      return record;
    },
    [table, ascending, persistCache]
  );

  const updateItem = useCallback(
    async (id: string, updates: Partial<T>): Promise<void> => {
      setItems((prev) => {
        const next = prev.map((it) =>
          it.id === id ? { ...it, ...updates } : it
        );
        persistCache(next);
        return next;
      });

      const sb = getSupabaseClient();
      if (sb) {
        await sb
          .from(table)
          .update(updates as Record<string, unknown>)
          .eq("id", id);
      }
    },
    [table, persistCache]
  );

  const deleteItem = useCallback(
    async (id: string): Promise<void> => {
      setItems((prev) => {
        const next = prev.filter((it) => it.id !== id);
        persistCache(next);
        return next;
      });

      const sb = getSupabaseClient();
      if (sb) {
        await sb.from(table).delete().eq("id", id);
      }
    },
    [table, persistCache]
  );

  return {
    items,
    isLoaded,
    addItem,
    updateItem,
    deleteItem,
  };
}
