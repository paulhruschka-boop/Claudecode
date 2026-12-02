"use client";

import { Icon } from "@/components/ui/Icon";
import { relativeTime, useNow } from "@/lib/client/time";
import { CATEGORY_BY_ID, REGION_BY_ID } from "@/lib/news/taxonomy";
import type { Story } from "@/lib/news/types";

export function RegionTag({ story, className = "" }: { story: Story; className?: string }) {
  if (!story.region) return null;
  const region = REGION_BY_ID[story.region];
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: region.color }} />
      {region.label}
    </span>
  );
}

export function CategoryTag({ story, className = "" }: { story: Story; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Icon name={story.category} size={13} strokeWidth={2} />
      {CATEGORY_BY_ID[story.category].label}
    </span>
  );
}

export function TimeAgo({ iso }: { iso: string }) {
  const now = useNow();
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {relativeTime(iso, now)}
    </time>
  );
}

/** Kleine Kreise mit den Anfangsbuchstaben der Quellen, die zum Thema berichten. */
export function SourceStack({ story, max = 3 }: { story: Story; max?: number }) {
  if (story.coverage < 2) return null;
  const names = [story.sourceName, ...story.related.map((r) => r.sourceName)].slice(0, max);
  return (
    <span className="inline-flex items-center gap-1.5" title={`${story.coverage} Quellen berichten`}>
      <span className="flex -space-x-1.5">
        {names.map((n) => (
          <span
            key={n}
            className="grid h-5 w-5 place-items-center rounded-full border border-[var(--bg)] bg-fg text-[8px] font-bold uppercase tracking-tight text-bg"
          >
            {n.replace(/[^A-Za-zÄÖÜ]/g, "").slice(0, 2)}
          </span>
        ))}
      </span>
      <span>{story.coverage} Quellen</span>
    </span>
  );
}

export function MetaLine({ story, className = "", compact = false }: { story: Story; className?: string; compact?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-2 text-xs text-muted ${className}`}>
      <span className="truncate font-semibold text-fg/90">{story.sourceName}</span>
      <span aria-hidden="true">·</span>
      <span className="shrink-0">
        <TimeAgo iso={story.publishedAt} />
      </span>
      {!compact && story.coverage > 1 && (
        <>
          <span aria-hidden="true">·</span>
          <span className="shrink-0">+{story.coverage - 1}</span>
        </>
      )}
    </div>
  );
}
