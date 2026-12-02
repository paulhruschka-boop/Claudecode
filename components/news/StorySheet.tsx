"use client";

import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Story } from "@/lib/news/types";
import { BookmarkButton } from "./BookmarkButton";
import { CategoryTag, RegionTag, TimeAgo } from "./Meta";
import { StoryImage } from "./StoryImage";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

/** Detailansicht einer Meldung: Bottom-Sheet am Handy, Dialog am Desktop. */
export function StorySheet({ story, onClose }: { story: Story | null; onClose: () => void }) {
  const desktop = useIsDesktop();
  const controls = useDragControls();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!story) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [story, onClose]);

  const share = async (s: Story) => {
    const data = { title: s.title, text: s.teaser, url: s.url };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(s.url);
    } catch {
      // abgebrochen
    }
  };

  return (
    <AnimatePresence>
      {story && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
          <motion.div
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            key={story.id}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[32px] border border-line bg-bg-elev shadow-2xl md:max-w-2xl md:rounded-[32px]"
            initial={desktop ? { opacity: 0, scale: 0.96, y: 12 } : { y: "100%" }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            drag={desktop ? false : "y"}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            <div
              className="absolute inset-x-0 top-0 z-10 flex h-8 touch-none justify-center pt-2.5 md:hidden"
              onPointerDown={(e) => controls.start(e)}
            >
              <span className="h-1.5 w-11 rounded-full bg-white/70 shadow" />
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="absolute right-4 top-4 z-10 rounded-full bg-black/40 p-2 text-white backdrop-blur-md transition hover:bg-black/60"
            >
              <Icon name="close" size={18} />
            </button>

            <div className="overflow-y-auto overscroll-contain pb-safe">
              <div onPointerDown={(e) => !desktop && controls.start(e)} className="touch-pan-x">
                <StoryImage story={story} eager className="aspect-[16/9] w-full" />
              </div>
              <div className="flex flex-col gap-4 p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  <RegionTag story={story} />
                  <CategoryTag story={story} />
                </div>
                <h2 id="sheet-title" className="font-display text-[2rem] leading-[1.04] text-balance sm:text-[2.6rem]">
                  {story.title}
                </h2>
                {story.teaser && <p className="text-base leading-relaxed text-muted text-pretty">{story.teaser}</p>}
                <div className="flex items-center gap-2 text-sm text-muted">
                  <span className="font-semibold text-fg">{story.sourceName}</span>
                  <span>·</span>
                  <TimeAgo iso={story.publishedAt} />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <a
                    href={story.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-fg px-5 py-3.5 text-sm font-semibold text-bg transition hover:opacity-90 sm:flex-none"
                  >
                    Artikel bei {story.sourceName} lesen
                    <Icon name="external" size={16} />
                  </a>
                  <BookmarkButton story={story} label className="rounded-full border border-line px-4 py-3 text-sm font-medium transition hover:bg-card" />
                  <button
                    type="button"
                    onClick={() => share(story)}
                    className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-3 text-sm font-medium transition hover:bg-card"
                  >
                    <Icon name="share" size={18} />
                    Teilen
                  </button>
                </div>

                {story.related.length > 0 && (
                  <div className="mt-2 border-t border-line pt-5">
                    <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                      <Icon name="layers" size={14} />
                      Auch berichtet von
                    </h3>
                    <ul className="flex flex-col gap-1">
                      {story.related.map((r) => (
                        <li key={r.url}>
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-start gap-3 rounded-2xl p-3 -mx-3 transition hover:bg-card"
                          >
                            <span className="mt-0.5 shrink-0 text-xs font-bold">{r.sourceName}</span>
                            <span className="flex-1 text-sm leading-snug text-muted group-hover:text-fg">{r.title}</span>
                            <Icon name="external" size={14} className="mt-0.5 shrink-0 text-subtle" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="mt-2 text-xs leading-relaxed text-subtle">
                  Schlagzeile und Kurztext stammen aus dem RSS-Feed von {story.sourceName}. Den vollständigen Artikel
                  liest du auf {hostOf(story.url)}.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
