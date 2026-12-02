"use client";

import type { Story } from "@/lib/news/types";
import { type CardVariant, StoryCard } from "./StoryCard";

const PATTERN: CardVariant[] = ["feature", "small", "small", "wide", "tall", "small", "small", "wide", "small", "small"];
const NEEDS_IMAGE = new Set<CardVariant>(["feature", "tall", "wide"]);

/** Ordnet die Meldungen den Kacheln zu – Bild-Kacheln bekommen bevorzugt Meldungen mit Bild. */
export function arrangeBento(stories: Story[]): { story: Story; variant: CardVariant }[] {
  const remaining = [...stories];
  const out: { story: Story; variant: CardVariant }[] = [];
  for (const variant of PATTERN) {
    if (!remaining.length) break;
    let pick = 0;
    if (NEEDS_IMAGE.has(variant)) {
      const withImage = remaining.slice(0, 5).findIndex((s) => s.image);
      if (withImage >= 0) pick = withImage;
    } else {
      const withoutImage = remaining.slice(0, 3).findIndex((s) => !s.image);
      if (withoutImage >= 0) pick = withoutImage;
    }
    out.push({ story: remaining.splice(pick, 1)[0], variant });
  }
  return out;
}

export function BentoGrid({ stories }: { stories: Story[] }) {
  const items = arrangeBento(stories);
  return (
    <div className="grid grid-cols-2 gap-3 [grid-auto-flow:dense] sm:gap-4 md:auto-rows-[200px] md:grid-cols-4">
      {items.map(({ story, variant }, i) => (
        <StoryCard key={story.id} story={story} variant={variant} index={i} />
      ))}
    </div>
  );
}
