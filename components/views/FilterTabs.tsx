"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
  color?: string;
  icon?: React.ReactNode;
}

/** Horizontale, klebende Tab-Leiste (Regionen / Kategorien). */
export function FilterTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  label,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  layoutId: string;
  label: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Nur horizontal scrollen – scrollIntoView würde auch die Seite verschieben
    const box = scroller.current;
    const el = box?.querySelector<HTMLElement>(`[data-tab="${value}"]`);
    if (!box || !el) return;
    const left = el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [value]);

  return (
    <div className="glass sticky top-[calc(env(safe-area-inset-top)+5.75rem)] z-30 -mx-4 mb-8 border-x-0 px-4 py-2.5 sm:-mx-6 sm:px-6 md:rounded-full md:border-x md:px-2 md:mx-0">
      <div ref={scroller} role="tablist" aria-label={label} className="no-scrollbar relative flex gap-1.5 overflow-x-auto" data-no-ptr>
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              data-tab={item.id}
              aria-selected={active}
              onClick={() => onChange(item.id)}
              className={`relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                active ? "text-bg" : "text-muted hover:text-fg"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-full bg-fg"
                  transition={{ type: "spring", stiffness: 480, damping: 38 }}
                />
              )}
              <span className="relative flex items-center gap-2">
                {item.color && <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />}
                {item.icon}
                {item.label}
                {item.count != null && (
                  <span className={`text-xs tabular-nums ${active ? "text-bg/60" : "text-subtle"}`}>{item.count}</span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Liest/schreibt einen Query-Parameter, ohne die Seite neu zu laden. */
export function readParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get(name);
}

export function writeParam(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  window.history.replaceState(window.history.state, "", url);
}
