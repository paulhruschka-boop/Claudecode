"use client";

import { AnimatePresence, motion } from "motion/react";
import { BentoGrid } from "@/components/news/BentoGrid";
import { StoryList } from "@/components/news/StoryList";
import type { IconName } from "@/components/ui/Icon";
import type { Story } from "@/lib/news/types";
import { EmptyState } from "./common";

/** Kacheln für die ersten Meldungen, danach eine Liste. Wechselt animiert, wenn sich der Filter ändert. */
export function StoryFeed({
  stories,
  feedKey,
  emptyIcon = "info",
  emptyTitle = "Keine Meldungen",
  emptyText,
}: {
  stories: Story[];
  feedKey: string;
  emptyIcon?: IconName;
  emptyTitle?: string;
  emptyText?: string;
}) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={feedKey}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col gap-10"
      >
        {stories.length === 0 ? (
          <EmptyState icon={emptyIcon} title={emptyTitle}>
            {emptyText}
          </EmptyState>
        ) : (
          <>
            <BentoGrid stories={stories.slice(0, 6)} />
            {stories.length > 6 && <StoryList stories={stories.slice(6)} />}
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
