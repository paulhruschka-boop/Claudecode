"use client";

import { motion, useReducedMotion } from "motion/react";
import { useUi } from "@/components/providers/UiProvider";
import { REGION_BY_ID } from "@/lib/news/taxonomy";
import type { Story } from "@/lib/news/types";
import { BookmarkButton } from "./BookmarkButton";
import { Highlight } from "./Highlight";
import { CategoryTag, MetaLine, RegionTag } from "./Meta";
import { StoryImage } from "./StoryImage";

export type CardVariant = "feature" | "wide" | "tall" | "small" | "row";

const SPAN: Record<CardVariant, string> = {
  feature: "col-span-2 row-span-2",
  wide: "col-span-2",
  tall: "row-span-2",
  small: "",
  row: "",
};

/** Einblende-Animation beim Scrollen */
export function Reveal({
  children,
  index = 0,
  className = "",
  as = "div",
}: {
  children: React.ReactNode;
  index?: number;
  className?: string;
  as?: "div" | "article" | "li" | "section";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: (index % 4) * 0.06 }}
    >
      {children}
    </Comp>
  );
}

function OpenOverlay({ story }: { story: Story }) {
  const { openStory } = useUi();
  return (
    <button
      type="button"
      onClick={() => openStory(story)}
      className="absolute inset-0 z-[1] rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      aria-label={`Details: ${story.title}`}
    />
  );
}

export function StoryCard({
  story,
  variant = "small",
  index = 0,
  highlight,
}: {
  story: Story;
  variant?: CardVariant;
  index?: number;
  /** Suchbegriff, der im Titel hervorgehoben wird */
  highlight?: string;
}) {
  const regionColor = story.region ? REGION_BY_ID[story.region].color : "var(--subtle)";

  if (variant === "feature") {
    return (
      <Reveal as="article" index={index} className={`${SPAN.feature} group relative min-h-[340px] overflow-hidden rounded-[28px] card`}>
        <StoryImage story={story} className="absolute inset-0" imgClassName="group-hover:scale-[1.03]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/0" />
        <div className="relative flex h-full flex-col justify-end gap-3 p-5 text-white sm:p-6">
          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.14em] text-white/80">
            <RegionTag story={story} />
            <CategoryTag story={story} />
          </div>
          <h3 className="font-display text-[1.85rem] leading-[1.05] text-balance sm:text-[2.35rem]">{story.title}</h3>
          {story.teaser && <p className="line-clamp-2 max-w-xl text-sm text-white/75 text-pretty">{story.teaser}</p>}
          <div className="flex items-center justify-between gap-3">
            <MetaLine story={story} className="text-white/70 [&_span:first-child]:text-white" />
            <BookmarkButton story={story} className="relative z-[2] rounded-full bg-white/10 p-2 backdrop-blur-md hover:bg-white/20" />
          </div>
        </div>
        <OpenOverlay story={story} />
      </Reveal>
    );
  }

  if (variant === "wide") {
    return (
      <Reveal as="article" index={index} className={`${SPAN.wide} group relative flex min-h-[170px] overflow-hidden rounded-[24px] card`}>
        <StoryImage story={story} className="w-[38%] shrink-0" imgClassName="group-hover:scale-[1.04]" compact />
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4 sm:p-5">
          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            <RegionTag story={story} />
            <CategoryTag story={story} />
          </div>
          <h3 className="line-clamp-3 text-[1.05rem] font-semibold leading-snug tracking-[-0.01em] text-balance sm:text-lg">{story.title}</h3>
          <p className="line-clamp-2 hidden text-sm text-muted sm:block">{story.teaser}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-1">
            <MetaLine story={story} />
            <BookmarkButton story={story} className="relative z-[2] -m-2 p-2 text-muted hover:text-fg" />
          </div>
        </div>
        <OpenOverlay story={story} />
      </Reveal>
    );
  }

  if (variant === "tall") {
    return (
      <Reveal as="article" index={index} className={`${SPAN.tall} group relative flex flex-col overflow-hidden rounded-[24px] card`}>
        <StoryImage story={story} className="aspect-[4/3] w-full shrink-0 sm:aspect-auto sm:flex-[1.15]" imgClassName="group-hover:scale-[1.04]" compact />
        <div className="flex flex-1 flex-col gap-2 p-4">
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            <RegionTag story={story} />
            <BookmarkButton story={story} size={16} className="relative z-[2] -m-2 p-2 text-muted hover:text-fg" />
          </div>
          <h3 className="line-clamp-4 text-base font-semibold leading-snug tracking-[-0.01em] text-balance">{story.title}</h3>
          <MetaLine story={story} compact className="mt-auto pt-1" />
        </div>
        <OpenOverlay story={story} />
      </Reveal>
    );
  }

  if (variant === "row") {
    return (
      <Reveal as="article" index={index} className="group relative flex gap-4 rounded-[20px] p-3 transition-colors hover:bg-card">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            <RegionTag story={story} />
            <CategoryTag story={story} />
          </div>
          <h3 className="line-clamp-3 text-[0.98rem] font-semibold leading-snug tracking-[-0.01em] text-pretty">
            <Highlight text={story.title} query={highlight} />
          </h3>
          <MetaLine story={story} />
        </div>
        <div className="relative shrink-0">
          <StoryImage story={story} className="h-[84px] w-[84px] rounded-2xl sm:h-24 sm:w-32" compact />
          <BookmarkButton
            story={story}
            size={15}
            className="absolute -bottom-1.5 -right-1.5 z-[2] rounded-full border border-line bg-bg-elev p-1.5 text-muted shadow-card hover:text-fg"
          />
        </div>
        <OpenOverlay story={story} />
      </Reveal>
    );
  }

  // small
  return (
    <Reveal as="article" index={index} className="group relative flex min-h-[168px] flex-col overflow-hidden rounded-[24px] card p-4">
      <span className="absolute inset-x-0 top-0 h-[3px] opacity-80" style={{ background: `linear-gradient(90deg, ${regionColor}, transparent)` }} />
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
        <RegionTag story={story} />
        <BookmarkButton story={story} size={16} className="relative z-[2] -m-2 p-2 text-muted hover:text-fg" />
      </div>
      <h3 className="mt-1 line-clamp-5 text-[0.98rem] font-semibold leading-snug tracking-[-0.01em] text-pretty">{story.title}</h3>
      <MetaLine story={story} compact className="mt-auto pt-3" />
      <OpenOverlay story={story} />
    </Reveal>
  );
}
