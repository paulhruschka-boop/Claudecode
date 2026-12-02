"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useNews } from "@/components/providers/NewsProvider";
import { useUi } from "@/components/providers/UiProvider";
import { Icon } from "@/components/ui/Icon";
import { LiveTicker } from "./LiveTicker";
import { Logo } from "./Logo";
import { isActive, NAV_ITEMS } from "./nav";
import { ThemeToggle } from "./ThemeToggle";

export function AppHeader() {
  const pathname = usePathname();
  const { refresh, refreshing } = useNews();
  const { toast } = useUi();

  const onRefresh = async () => {
    const result = await refresh();
    if (!result.ok) toast("Aktualisierung fehlgeschlagen – zeige gespeicherten Stand");
    else toast(result.newStories ? `${result.newStories} neue Meldungen` : "Du bist auf dem neuesten Stand");
  };

  return (
    <header className="glass sticky top-0 z-40 border-x-0 border-t-0 pt-safe">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="WorldPulse – Startseite" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Hauptnavigation" className="hidden items-center gap-1 rounded-full border border-line p-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative rounded-full px-4 py-1.5 text-sm font-medium transition ${active ? "text-bg" : "text-muted hover:text-fg"}`}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-nav-pill"
                    className="absolute inset-0 rounded-full bg-fg"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Aktualisieren"
            className="hidden h-10 w-10 place-items-center rounded-full border border-line transition hover:bg-card disabled:opacity-60 md:grid"
          >
            <Icon name="refresh" size={18} className={refreshing ? "animate-spin" : ""} />
          </button>
          <ThemeToggle />
        </div>
      </div>
      <div className="mx-auto max-w-6xl">
        <LiveTicker />
      </div>
    </header>
  );
}
