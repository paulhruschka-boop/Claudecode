"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Story } from "@/lib/news/types";
import { StoryCard } from "./StoryCard";

export function StoryList({ stories, pageSize = 12 }: { stories: Story[]; pageSize?: number }) {
  const [visible, setVisible] = useState(pageSize);
  const shown = stories.slice(0, visible);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-1 md:grid-cols-2">
        {shown.map((story, i) => (
          <StoryCard key={story.id} story={story} variant="row" index={i} />
        ))}
      </div>
      {visible < stories.length && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => setVisible((v) => v + pageSize)}
          className="mx-auto inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm font-semibold transition hover:bg-card"
        >
          Weitere {Math.min(pageSize, stories.length - visible)} Meldungen
          <Icon name="chevronDown" size={16} />
        </motion.button>
      )}
    </div>
  );
}
