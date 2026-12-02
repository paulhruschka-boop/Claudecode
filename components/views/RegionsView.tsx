"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ListSkeleton } from "@/components/news/Skeletons";
import { useNews } from "@/components/providers/NewsProvider";
import { isRegionId, REGION_BY_ID, REGIONS } from "@/lib/news/taxonomy";
import type { RegionId } from "@/lib/news/types";
import { ErrorState, PageTitle, StatusNotice } from "./common";
import { FilterTabs, readParam, writeParam } from "./FilterTabs";
import { StoryFeed } from "./StoryFeed";

const Globe = dynamic(() => import("@/components/regions/Globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => (
    <div className="mx-auto aspect-square w-full max-w-[520px] p-[14px]">
      <div className="skeleton h-full w-full rounded-full" />
    </div>
  ),
});

export function RegionsView() {
  const { data, status } = useNews();
  const [region, setRegion] = useState<RegionId>("oesterreich");

  useEffect(() => {
    const fromUrl = readParam("r");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Region aus der URL übernehmen
    if (isRegionId(fromUrl)) setRegion(fromUrl);
  }, []);

  const select = useCallback((id: RegionId) => {
    setRegion(id);
    writeParam("r", id);
  }, []);

  const counts = useMemo(() => {
    const c: Partial<Record<RegionId, number>> = {};
    for (const s of data?.stories ?? []) if (s.region) c[s.region] = (c[s.region] ?? 0) + 1;
    return c;
  }, [data]);

  const stories = useMemo(() => (data?.stories ?? []).filter((s) => s.region === region), [data, region]);
  const meta = REGION_BY_ID[region];

  return (
    <>
      <StatusNotice />
      <div className="grid items-center gap-6 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
        <PageTitle eyebrow="Weltweit" title="Regionen">
          Dreh den Globus oder tippe auf ein Land – WorldPulse zeigt dir, was dort gerade passiert.
        </PageTitle>
        <div className="relative -mt-4 mb-4 lg:mt-0">
          <Globe selected={region} counts={counts} onSelect={select} />
          <div
            className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-4 py-2 text-sm font-semibold glass"
            aria-live="polite"
          >
            <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: meta.color }} />
            {meta.label} · {counts[region] ?? 0} Meldungen
          </div>
        </div>
      </div>

      <FilterTabs
        label="Regionen"
        layoutId="region-tab"
        value={region}
        onChange={select}
        items={REGIONS.map((r) => ({ id: r.id, label: r.label, color: r.color, count: counts[r.id] ?? 0 }))}
      />

      {!data && status === "loading" ? (
        <ListSkeleton />
      ) : !data ? (
        <ErrorState />
      ) : (
        <StoryFeed
          feedKey={region}
          stories={stories}
          emptyIcon="globe"
          emptyTitle={`Gerade nichts aus ${meta.label}`}
          emptyText="Aus dieser Region gibt es im Moment keine aktuellen Meldungen. Schau später wieder vorbei."
        />
      )}
    </>
  );
}
