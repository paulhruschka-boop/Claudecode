"use client";

import { useCallback, useMemo } from "react";
import type { Story } from "@/lib/news/types";
import { useLocalStorage } from "./storage";

export interface SavedStory extends Story {
  savedAt: string;
}

const KEY = "wp:bookmarks:v1";
const EMPTY: SavedStory[] = [];

/** Lesezeichen – lokal im Browser gespeichert (inkl. Kopie der Meldung, falls sie später aus dem Feed fällt). */
export function useBookmarks() {
  const [items, setItems] = useLocalStorage<SavedStory[]>(KEY, EMPTY);
  const urls = useMemo(() => new Set(items.map((s) => s.url)), [items]);

  const isSaved = useCallback((story: Pick<Story, "url">) => urls.has(story.url), [urls]);

  const toggle = useCallback(
    (story: Story): boolean => {
      let saved = false;
      setItems((prev) => {
        if (prev.some((s) => s.url === story.url)) return prev.filter((s) => s.url !== story.url);
        saved = true;
        return [{ ...story, savedAt: new Date().toISOString() }, ...prev].slice(0, 300);
      });
      return saved;
    },
    [setItems],
  );

  const remove = useCallback((url: string) => setItems((prev) => prev.filter((s) => s.url !== url)), [setItems]);

  return { items, isSaved, toggle, remove };
}
