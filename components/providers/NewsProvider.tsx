"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { readJSON, writeJSON } from "@/lib/client/storage";
import type { NewsPayload } from "@/lib/news/types";

const CACHE_KEY = "wp:news:v1";
const AUTO_REFRESH_MS = 10 * 60 * 1000;

export type NewsStatus = "loading" | "ready" | "error";

export interface RefreshResult {
  ok: boolean;
  newStories: number;
}

interface NewsContextValue {
  data: NewsPayload | null;
  status: NewsStatus;
  /** true, wenn ein gespeicherter Stand angezeigt wird, weil der Server nicht erreichbar war */
  offline: boolean;
  refreshing: boolean;
  lastChecked: number | null;
  refresh: () => Promise<RefreshResult>;
}

const NewsContext = createContext<NewsContextValue | null>(null);

async function fetchNews(): Promise<NewsPayload> {
  const res = await fetch("/api/news", { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as NewsPayload;
}

export function NewsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<NewsPayload | null>(null);
  const [status, setStatus] = useState<NewsStatus>("loading");
  const [offline, setOffline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastChecked, setLastChecked] = useState<number | null>(null);
  const dataRef = useRef<NewsPayload | null>(null);
  const lastCheckedRef = useRef<number>(0);
  const inFlight = useRef<Promise<RefreshResult> | null>(null);

  const load = useCallback(async (): Promise<RefreshResult> => {
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      const previous = dataRef.current;
      try {
        const fresh = await fetchNews();
        lastCheckedRef.current = Date.now();
        setLastChecked(lastCheckedRef.current);
        if (fresh.stories.length === 0 && previous) {
          // Alle Quellen gerade nicht erreichbar → letzten Stand behalten
          setOffline(true);
          return { ok: false, newStories: 0 };
        }
        const known = new Set(previous?.stories.map((s) => s.id));
        const newStories = previous ? fresh.stories.filter((s) => !known.has(s.id)).length : 0;
        dataRef.current = fresh;
        setData(fresh);
        setOffline(false);
        setStatus(fresh.stories.length ? "ready" : "error");
        if (fresh.stories.length) writeJSON(CACHE_KEY, fresh);
        return { ok: true, newStories };
      } catch {
        lastCheckedRef.current = Date.now();
        setLastChecked(lastCheckedRef.current);
        if (previous) {
          setOffline(true);
          setStatus("ready");
        } else {
          setStatus("error");
        }
        return { ok: false, newStories: 0 };
      }
    })();
    inFlight.current = run;
    try {
      return await run;
    } finally {
      inFlight.current = null;
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      return await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  useEffect(() => {
    const cached = readJSON<NewsPayload | null>(CACHE_KEY, null);
    if (cached?.stories?.length) {
      dataRef.current = cached;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- gespeicherten Stand sofort anzeigen
      setData(cached);
      setStatus("ready");
    }
    void load();

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheckedRef.current > AUTO_REFRESH_MS) void load();
    };
    const onOnline = () => void load();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [load]);

  const value = useMemo(
    () => ({ data, status, offline, refreshing, lastChecked, refresh }),
    [data, status, offline, refreshing, lastChecked, refresh],
  );
  return <NewsContext.Provider value={value}>{children}</NewsContext.Provider>;
}

export function useNews(): NewsContextValue {
  const ctx = useContext(NewsContext);
  if (!ctx) throw new Error("useNews muss innerhalb von <NewsProvider> verwendet werden");
  return ctx;
}
