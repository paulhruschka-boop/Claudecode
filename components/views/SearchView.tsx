"use client";

import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ListSkeleton } from "@/components/news/Skeletons";
import { StoryCard } from "@/components/news/StoryCard";
import { useNews } from "@/components/providers/NewsProvider";
import { Icon } from "@/components/ui/Icon";
import { useLocalStorage } from "@/lib/client/storage";
import { searchStories, trendingTerms } from "@/lib/news/search";
import { EmptyState, PageTitle, StatusNotice } from "./common";
import { readParam, writeParam } from "./FilterTabs";

const RECENT_KEY = "wp:search:recent:v1";
const NO_RECENT: string[] = [];

function Chip({ children, onClick, onRemove }: { children: React.ReactNode; onClick: () => void; onRemove?: () => void }) {
  return (
    <motion.span layout className="inline-flex items-center rounded-full border border-line bg-card text-sm">
      <button type="button" onClick={onClick} className="px-3.5 py-2 transition hover:text-fg">
        {children}
      </button>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label="Entfernen" className="-ml-1 pr-2.5 text-subtle hover:text-fg">
          <Icon name="close" size={13} />
        </button>
      )}
    </motion.span>
  );
}

export function SearchView() {
  const { data, status } = useNews();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useLocalStorage<string[]>(RECENT_KEY, NO_RECENT);
  const deferred = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = readParam("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Suchbegriff aus der URL übernehmen
    if (q) setQuery(q);
    if (window.matchMedia("(min-width: 768px)").matches) inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => writeParam("q", query.trim() || null), 300);
    return () => window.clearTimeout(id);
  }, [query]);

  const stories = useMemo(() => data?.stories ?? [], [data]);
  const results = useMemo(() => searchStories(stories, deferred), [stories, deferred]);
  const trending = useMemo(() => trendingTerms(stories), [stories]);
  const hasQuery = deferred.trim().length >= 2;

  const remember = (q: string) => {
    const term = q.trim();
    if (term.length < 2) return;
    setRecent((prev) => [term, ...prev.filter((t) => t.toLowerCase() !== term.toLowerCase())].slice(0, 6));
  };

  const run = (q: string) => {
    setQuery(q);
    remember(q);
  };

  return (
    <>
      <StatusNotice />
      <PageTitle eyebrow="Finden" title="Suche" />

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          remember(query);
          inputRef.current?.blur();
        }}
        className="relative mb-8"
      >
        <Icon name="search" size={22} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={() => remember(query)}
          placeholder="Themen, Länder, Quellen …"
          aria-label="Nachrichten durchsuchen"
          className="w-full rounded-full border border-line bg-card py-4 pl-14 pr-12 text-lg shadow-card outline-none transition placeholder:text-subtle focus:border-line-strong focus:ring-4 focus:ring-accent/15 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Suche leeren"
            className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-card hover:text-fg"
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </form>

      {!data && status === "loading" ? (
        <ListSkeleton />
      ) : !hasQuery ? (
        <div className="flex flex-col gap-8">
          {trending.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                <Icon name="pulse" size={14} className="text-accent" /> Im Trend
              </h2>
              <div className="flex flex-wrap gap-2">
                {trending.map((t) => (
                  <Chip key={t} onClick={() => run(t)}>
                    {t}
                  </Chip>
                ))}
              </div>
            </section>
          )}
          {recent.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                <Icon name="clock" size={14} /> Zuletzt gesucht
              </h2>
              <div className="flex flex-wrap gap-2">
                <AnimatePresence>
                  {recent.map((t) => (
                    <Chip key={t} onClick={() => run(t)} onRemove={() => setRecent((prev) => prev.filter((x) => x !== t))}>
                      {t}
                    </Chip>
                  ))}
                </AnimatePresence>
              </div>
            </section>
          )}
          <p className="text-sm text-muted">
            Durchsucht werden alle {stories.length} aktuellen Meldungen – Schlagzeilen, Kurztexte, Quellen, Regionen und
            Ressorts.
          </p>
        </div>
      ) : results.length === 0 ? (
        <EmptyState icon="search" title="Keine Treffer">
          Zu „{deferred.trim()}“ gibt es in den heutigen Meldungen nichts. Versuch einen anderen Begriff.
        </EmptyState>
      ) : (
        <section aria-live="polite">
          <p className="mb-3 text-sm text-muted">
            {results.length} {results.length === 1 ? "Treffer" : "Treffer"} für „{deferred.trim()}“
          </p>
          <div className="grid gap-x-6 gap-y-1 md:grid-cols-2">
            {results.slice(0, 60).map((story, i) => (
              <StoryCard key={story.id} story={story} variant="row" index={i} highlight={deferred} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
