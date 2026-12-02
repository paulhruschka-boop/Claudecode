"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { REGION_BY_ID } from "@/lib/news/taxonomy";
import type { Story } from "@/lib/news/types";

function hueShift(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return h;
}

/** Grafischer Platzhalter in der Regionsfarbe, wenn eine Meldung kein Bild hat. */
export function FallbackArt({ story, className = "", compact = false }: { story: Story; className?: string; compact?: boolean }) {
  const color = story.region ? REGION_BY_ID[story.region].color : "#8b8b96";
  const angle = hueShift(story.id) % 180;
  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(120% 90% at ${20 + (angle % 60)}% 0%, color-mix(in oklab, ${color} 55%, transparent), transparent 60%),
          radial-gradient(90% 80% at 100% 100%, color-mix(in oklab, ${color} 30%, transparent), transparent 70%),
          linear-gradient(${angle}deg, color-mix(in oklab, ${color} 22%, var(--bg-elev)), var(--bg-elev))`,
      }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, rgba(255,255,255,.5) 0 1px, transparent 1px 14px)",
        }}
      />
      {!compact && (
        <Icon
          name={story.category}
          size={140}
          strokeWidth={0.8}
          className="absolute -bottom-6 -right-6 text-white/25 dark:text-white/15"
        />
      )}
    </div>
  );
}

export function StoryImage({
  story,
  className = "",
  imgClassName = "",
  eager = false,
  compact = false,
}: {
  story: Story;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  compact?: boolean;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    // Bild war schon vor der Hydration geladen
    if (img?.complete && img.naturalWidth > 0) setState("loaded");
  }, [story.image]);

  const positioned = /\b(absolute|fixed)\b/.test(className);
  return (
    <div className={`${positioned ? "" : "relative"} overflow-hidden ${className}`}>
      <FallbackArt story={story} compact={compact} className="absolute inset-0" />
      {story.image && state !== "error" && (
        // Externe Bilder der Quellen: bewusst <img> statt next/image (beliebige Hosts, kein Proxy nötig)
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={ref}
          src={story.image}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-out ${
            state === "loaded" ? "scale-100 opacity-100" : "scale-[1.04] opacity-0"
          } ${imgClassName}`}
        />
      )}
    </div>
  );
}
