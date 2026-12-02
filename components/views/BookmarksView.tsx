"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { StoryCard } from "@/components/news/StoryCard";
import { useUi } from "@/components/providers/UiProvider";
import { Icon } from "@/components/ui/Icon";
import { useBookmarks } from "@/lib/client/bookmarks";
import { EmptyState, PageTitle } from "./common";

export function BookmarksView() {
  const { items, remove } = useBookmarks();
  const { toast } = useUi();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Lesezeichen gibt es nur im Browser
  useEffect(() => setMounted(true), []);

  const sorted = [...items].sort((a, b) => b.savedAt.localeCompare(a.savedAt));

  return (
    <>
      <PageTitle eyebrow="Deine Sammlung" title="Gemerkt">
        {mounted && items.length > 0
          ? `${items.length} ${items.length === 1 ? "Meldung" : "Meldungen"} – lokal auf diesem Gerät gespeichert.`
          : "Meldungen, die du dir merkst, landen hier – lokal auf diesem Gerät gespeichert."}
      </PageTitle>

      {!mounted ? (
        <div className="skeleton h-40 rounded-[28px]" />
      ) : sorted.length === 0 ? (
        <EmptyState icon="bookmark" title="Noch nichts gemerkt">
          Tippe bei einer Meldung auf das Lesezeichen-Symbol, um sie für später zu speichern.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="grid gap-x-6 gap-y-1 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {sorted.map((story, i) => (
                <motion.div
                  key={story.url}
                  layout
                  exit={{ opacity: 0, x: -40, transition: { duration: 0.25 } }}
                >
                  <StoryCard story={story} variant="row" index={i} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Alle Lesezeichen löschen?")) {
                sorted.forEach((s) => remove(s.url));
                toast("Alle Lesezeichen gelöscht");
              }
            }}
            className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm text-muted transition hover:bg-card hover:text-fg"
          >
            <Icon name="close" size={14} />
            Alle löschen
          </button>
        </div>
      )}
    </>
  );
}
