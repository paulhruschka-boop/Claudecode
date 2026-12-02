"use client";

import { AnimatePresence, motion } from "motion/react";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { StorySheet } from "@/components/news/StorySheet";
import type { Story } from "@/lib/news/types";

interface UiContextValue {
  openStory: (story: Story) => void;
  closeStory: () => void;
  toast: (message: string) => void;
}

const UiContext = createContext<UiContextValue | null>(null);

export function UiProvider({ children }: { children: React.ReactNode }) {
  const [story, setStory] = useState<Story | null>(null);
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const toast = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    setMessage({ id: Date.now(), text });
    timer.current = window.setTimeout(() => setMessage(null), 2600);
  }, []);

  const openStory = useCallback((s: Story) => setStory(s), []);
  const closeStory = useCallback(() => setStory(null), []);

  const value = useMemo(() => ({ openStory, closeStory, toast }), [openStory, closeStory, toast]);

  return (
    <UiContext.Provider value={value}>
      {children}
      <StorySheet story={story} onClose={closeStory} />
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-[70] flex justify-center md:bottom-8">
        <AnimatePresence>
          {message && (
            <motion.div
              key={message.id}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="glass rounded-full px-4 py-2.5 text-sm font-medium shadow-card"
            >
              {message.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </UiContext.Provider>
  );
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi muss innerhalb von <UiProvider> verwendet werden");
  return ctx;
}
