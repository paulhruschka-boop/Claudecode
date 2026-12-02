"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export const THEME_KEY = "wp:theme";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#060709" : "#f3f1ec");
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Zustand aus dem DOM übernehmen (vom Inline-Script gesetzt)
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !(dark ?? true);
    setDark(next);
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark === false ? "Dunkles Design aktivieren" : "Helles Design aktivieren"}
      className={`relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-line transition hover:bg-card ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark === false ? "sun" : "moon"}
          initial={{ y: 14, opacity: 0, rotate: -40 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: -14, opacity: 0, rotate: 40 }}
          transition={{ duration: 0.22 }}
        >
          <Icon name={dark === false ? "sun" : "moon"} size={18} />
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/** Wird vor dem ersten Rendern ausgeführt, damit es kein Aufflackern gibt. Standard: dunkel. */
export const themeScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');var d=t!=='light';document.documentElement.classList.toggle('dark',d);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#060709':'#f3f1ec');}catch(e){}})();`;
