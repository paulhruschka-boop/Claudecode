"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useRef } from "react";
import { useUi } from "@/components/providers/UiProvider";
import { Icon } from "@/components/ui/Icon";
import type { Story } from "@/lib/news/types";
import { BookmarkButton } from "./BookmarkButton";
import { CategoryTag, RegionTag, SourceStack, TimeAgo } from "./Meta";
import { StoryImage } from "./StoryImage";

export function TopStory({ story }: { story: Story }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { openStory } = useUi();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", reduce ? "0%" : "18%"]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.08]);

  return (
    <motion.section
      ref={ref}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className="group relative isolate overflow-hidden rounded-[32px] card"
      aria-labelledby="top-story-title"
    >
      <motion.div style={{ y, scale }} className="absolute inset-0 -z-10">
        <StoryImage story={story} eager className="h-full w-full" />
      </motion.div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/55 to-black/5" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/50 to-transparent" />

      <div className="flex min-h-[min(78vh,600px)] flex-col justify-end gap-5 p-5 text-white sm:min-h-[560px] sm:p-10">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1.5 text-white shadow-lg shadow-accent/30">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-white text-white" />
            Top-Story
          </span>
          <span className="rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-md">
            <RegionTag story={story} />
          </span>
          <span className="rounded-full bg-white/12 px-3 py-1.5 backdrop-blur-md">
            <CategoryTag story={story} />
          </span>
        </div>

        <h2
          id="top-story-title"
          className="max-w-4xl font-display text-[2.6rem] leading-[0.98] tracking-[-0.01em] text-balance sm:text-6xl lg:text-7xl"
        >
          {story.title}
        </h2>
        {story.teaser && (
          <p className="max-w-2xl text-base leading-relaxed text-white/80 text-pretty sm:text-lg">{story.teaser}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/75">
            <span className="font-semibold text-white">{story.sourceName}</span>
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={14} />
              <TimeAgo iso={story.publishedAt} />
            </span>
            <SourceStack story={story} />
          </div>
          <div className="flex items-center gap-2">
            <BookmarkButton story={story} className="rounded-full bg-white/12 p-3 backdrop-blur-md transition hover:bg-white/20" />
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => openStory(story)}
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black transition hover:bg-white/90"
            >
              Mehr erfahren
              <Icon name="arrowRight" size={16} />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
