"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useMemo } from "react";
import { BentoGrid, arrangeBento } from "@/components/news/BentoGrid";
import { TimeAgo } from "@/components/news/Meta";
import { TodaySkeleton } from "@/components/news/Skeletons";
import { StoryList } from "@/components/news/StoryList";
import { TopStory } from "@/components/news/TopStory";
import { useNews } from "@/components/providers/NewsProvider";
import { useUi } from "@/components/providers/UiProvider";
import { DailyQuiz } from "@/components/quiz/DailyQuiz";
import { Icon } from "@/components/ui/Icon";
import { greeting, longDate, useNow } from "@/lib/client/time";
import { REGIONS } from "@/lib/news/taxonomy";
import type { Story } from "@/lib/news/types";
import { ErrorState, SectionTitle, SourcesFooter, StatusNotice } from "./common";

function Greeting({ stories, sources, generatedAt }: { stories: number; sources: number; generatedAt: string }) {
  const now = useNow(60_000);
  const { refresh, refreshing } = useNews();
  const { toast } = useUi();
  return (
    <header className="mb-8 flex flex-col gap-3 sm:mb-10">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted" suppressHydrationWarning>
        {now ? longDate(new Date(now)) : "Heute"}
      </p>
      <h1 className="font-display text-[3.4rem] leading-[0.92] tracking-[-0.015em] sm:text-8xl">
        {now ? greeting(new Date(now)) : "Hallo"}.
        <span className="block text-muted">Die Welt heute.</span>
      </h1>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
        <span>
          {stories} Meldungen aus {sources} Quellen
        </span>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={async () => {
            const r = await refresh();
            toast(!r.ok ? "Aktualisierung fehlgeschlagen" : r.newStories ? `${r.newStories} neue Meldungen` : "Du bist auf dem neuesten Stand");
          }}
          className="inline-flex items-center gap-1.5 rounded-full transition hover:text-fg"
        >
          <Icon name="refresh" size={14} className={refreshing ? "animate-spin" : ""} />
          zuletzt aktualisiert <TimeAgo iso={generatedAt} />
        </button>
      </div>
    </header>
  );
}

function RegionStrip({ stories }: { stories: Story[] }) {
  const regions = REGIONS.map((r) => {
    const items = stories.filter((s) => s.region === r.id);
    return { ...r, count: items.length, top: items[0] };
  }).filter((r) => r.count > 0);
  if (!regions.length) return null;

  return (
    <section className="mt-16">
      <SectionTitle
        kicker="Rund um die Welt"
        title="Regionen"
        action={
          <Link href="/regionen" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-fg">
            Globus <Icon name="chevronRight" size={16} />
          </Link>
        }
      />
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6" data-no-ptr>
        {regions.map((r, i) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="snap-start"
          >
            <Link
              href={`/regionen?r=${r.id}`}
              className="group relative flex h-48 w-[15.5rem] flex-col overflow-hidden rounded-[24px] card p-5 transition hover:-translate-y-0.5"
            >
              <span
                className="absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-40 blur-2xl transition group-hover:opacity-60"
                style={{ background: r.color }}
              />
              <span className="relative flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-semibold">
                  <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
                  {r.label}
                </span>
                <span className="font-display text-3xl leading-none tabular-nums">{r.count}</span>
              </span>
              <span className="relative mt-auto line-clamp-3 text-sm leading-snug text-muted group-hover:text-fg">
                {r.top?.title}
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function TodayView() {
  const { data, status } = useNews();

  const layout = useMemo(() => {
    if (!data?.stories.length) return null;
    const ranked = data.stories;
    // Top-Story: wichtigste Meldung, bevorzugt mit Bild
    const topIndex = Math.max(0, ranked.slice(0, 3).findIndex((s) => s.image));
    const top = ranked[topIndex];
    const rest = ranked.filter((_, i) => i !== topIndex);
    const bento = arrangeBento(rest.slice(0, 14)).map((b) => b.story);
    const used = new Set([top.id, ...bento.map((s) => s.id)]);
    const more = rest.filter((s) => !used.has(s.id));
    return { top, bento, more };
  }, [data]);

  if (!data && status === "loading") return <TodaySkeleton />;
  if (!data || !layout) return <ErrorState />;

  const sourceCount = new Set(data.sources.filter((s) => s.ok).map((s) => s.name)).size;

  return (
    <>
      <StatusNotice />
      <Greeting stories={data.stories.length} sources={sourceCount} generatedAt={data.generatedAt} />
      <TopStory story={layout.top} />

      <section className="mt-16">
        <SectionTitle kicker="Kuratiert nach Relevanz" title="Das Wichtigste" />
        <BentoGrid stories={layout.bento} />
      </section>

      <RegionStrip stories={data.stories} />

      {layout.more.length > 0 && (
        <section className="mt-16">
          <SectionTitle kicker="Alles im Blick" title="Weitere Meldungen" />
          <StoryList stories={layout.more} />
        </section>
      )}

      <div className="mt-20">
        <DailyQuiz />
      </div>

      <SourcesFooter data={data} />
    </>
  );
}
