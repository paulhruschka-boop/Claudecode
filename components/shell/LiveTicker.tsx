"use client";

import { useMemo } from "react";
import { useNews } from "@/components/providers/NewsProvider";
import { useUi } from "@/components/providers/UiProvider";
import { formatClock } from "@/lib/client/time";
import { REGION_BY_ID } from "@/lib/news/taxonomy";

/** Laufband mit den neuesten Schlagzeilen (unabhängig vom Ranking). */
export function LiveTicker() {
  const { data, status } = useNews();
  const { openStory } = useUi();
  const latest = useMemo(
    () =>
      [...(data?.stories ?? [])]
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
        .slice(0, 16),
    [data],
  );

  return (
    <div className="flex h-9 items-center gap-3 border-t border-line text-[13px]">
      <span className="ml-4 inline-flex shrink-0 items-center gap-2 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-accent sm:ml-6">
        <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent text-accent" />
        Live
      </span>
      <div className="marquee relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_24px,black_calc(100%-48px),transparent)]">
        {latest.length === 0 ? (
          <span className="block truncate text-muted">
            {status === "error" ? "Gerade keine Schlagzeilen verfügbar" : "Neueste Schlagzeilen werden geladen…"}
          </span>
        ) : (
          <div
            className="marquee-track flex w-max"
            style={{ ["--marquee-duration" as string]: `${latest.length * 7}s` }}
          >
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
                {latest.map((story) => (
                  <li key={story.id} className="flex items-center">
                    <button
                      type="button"
                      tabIndex={copy === 1 ? -1 : 0}
                      onClick={() => openStory(story)}
                      className="group flex items-center gap-2 whitespace-nowrap px-4 py-1"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-subtle">{formatClock(story.publishedAt)}</span>
                      <span
                        className="h-1 w-1 rounded-full"
                        style={{ background: story.region ? REGION_BY_ID[story.region].color : "var(--subtle)" }}
                      />
                      <span className="font-semibold">{story.sourceName}</span>
                      <span className="text-muted transition group-hover:text-fg">{story.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
