"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ListSkeleton } from "@/components/news/Skeletons";
import { useNews } from "@/components/providers/NewsProvider";
import { Icon } from "@/components/ui/Icon";
import { CATEGORIES, CATEGORY_BY_ID, isCategoryId } from "@/lib/news/taxonomy";
import type { CategoryId } from "@/lib/news/types";
import { ErrorState, PageTitle, StatusNotice } from "./common";
import { FilterTabs, readParam, writeParam } from "./FilterTabs";
import { StoryFeed } from "./StoryFeed";

const INTRO: Record<CategoryId, string> = {
  politik: "Regierungen, Wahlen, Diplomatie und Konflikte – das politische Geschehen weltweit.",
  wirtschaft: "Märkte, Unternehmen, Zinsen und Jobs – was die Wirtschaft bewegt.",
  tech: "KI, Digitales, Netzpolitik und neue Geräte – Technik, die verändert.",
  wissenschaft: "Forschung, Klima, Medizin und Weltraum – neue Erkenntnisse aus der Wissenschaft.",
  sport: "Ergebnisse, Transfers und große Momente aus der Welt des Sports.",
  kultur: "Film, Musik, Literatur, Kunst und Bühne.",
};

export function CategoriesView() {
  const { data, status } = useNews();
  const [category, setCategory] = useState<CategoryId>("politik");

  useEffect(() => {
    const fromUrl = readParam("k");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Kategorie aus der URL übernehmen
    if (isCategoryId(fromUrl)) setCategory(fromUrl);
  }, []);

  const select = useCallback((id: CategoryId) => {
    setCategory(id);
    writeParam("k", id);
  }, []);

  const counts = useMemo(() => {
    const c: Partial<Record<CategoryId, number>> = {};
    for (const s of data?.stories ?? []) c[s.category] = (c[s.category] ?? 0) + 1;
    return c;
  }, [data]);

  const stories = useMemo(() => (data?.stories ?? []).filter((s) => s.category === category), [data, category]);

  return (
    <>
      <StatusNotice />
      <PageTitle eyebrow="Ressorts" title={CATEGORY_BY_ID[category].label}>
        {INTRO[category]}
      </PageTitle>

      <FilterTabs
        label="Kategorien"
        layoutId="category-tab"
        value={category}
        onChange={select}
        items={CATEGORIES.map((c) => ({
          id: c.id,
          label: c.label,
          count: counts[c.id] ?? 0,
          icon: <Icon name={c.id} size={15} />,
        }))}
      />

      {!data && status === "loading" ? (
        <ListSkeleton />
      ) : !data ? (
        <ErrorState />
      ) : (
        <StoryFeed
          feedKey={category}
          stories={stories}
          emptyIcon={category}
          emptyTitle="Gerade keine Meldungen"
          emptyText={`Im Ressort ${CATEGORY_BY_ID[category].label} gibt es im Moment keine aktuellen Meldungen.`}
        />
      )}
    </>
  );
}
