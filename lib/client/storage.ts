"use client";

import { useCallback, useSyncExternalStore } from "react";

const EVENT = "worldpulse:storage";

export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Speicher voll oder privat – App funktioniert trotzdem weiter
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

const snapshotCache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(callback: () => void) {
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(EVENT, handler);
  };
}

/** Reaktiver Zugriff auf einen JSON-Wert im localStorage (synchron über Tabs hinweg). */
export function useLocalStorage<T>(key: string, fallback: T): [T, (value: T | ((prev: T) => T)) => void] {
  const getSnapshot = useCallback(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      raw = null;
    }
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) return cached.value as T;
    let value: T = fallback;
    try {
      value = raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      value = fallback;
    }
    snapshotCache.set(key, { raw, value });
    return value;
    // fallback ist absichtlich nicht in den Abhängigkeiten (soll stabil sein)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const value = useSyncExternalStore(subscribe, getSnapshot, () => fallback);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = readJSON<T>(key, fallback);
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      writeJSON(key, resolved);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  return [value, setValue];
}
