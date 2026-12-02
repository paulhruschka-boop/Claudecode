"use client";

import { motion } from "motion/react";
import { useUi } from "@/components/providers/UiProvider";
import { Icon } from "@/components/ui/Icon";
import { useBookmarks } from "@/lib/client/bookmarks";
import type { Story } from "@/lib/news/types";

export function BookmarkButton({
  story,
  className = "",
  size = 18,
  label = false,
}: {
  story: Story;
  className?: string;
  size?: number;
  label?: boolean;
}) {
  const { isSaved, toggle } = useBookmarks();
  const { toast } = useUi();
  const saved = isSaved(story);

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.stopPropagation();
        const nowSaved = toggle(story);
        toast(nowSaved ? "Gemerkt" : "Lesezeichen entfernt");
      }}
      aria-pressed={saved}
      aria-label={saved ? "Lesezeichen entfernen" : "Merken"}
      className={`inline-flex items-center gap-2 ${className}`}
    >
      <motion.span
        key={saved ? "on" : "off"}
        initial={{ scale: 0.6, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 18 }}
        className={saved ? "text-accent" : ""}
      >
        <Icon name="bookmark" size={size} filled={saved} />
      </motion.span>
      {label && <span>{saved ? "Gemerkt" : "Merken"}</span>}
    </motion.button>
  );
}
