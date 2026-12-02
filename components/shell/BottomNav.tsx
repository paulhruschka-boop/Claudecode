"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useBookmarks } from "@/lib/client/bookmarks";
import { isActive, NAV_ITEMS } from "./nav";

export function BottomNav() {
  const pathname = usePathname();
  const { items } = useBookmarks();

  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="glass mx-auto flex max-w-md items-stretch justify-between rounded-[26px] p-1.5 shadow-card">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-0.5 rounded-[20px] py-2 text-[10.5px] font-medium transition ${
                  active ? "text-fg" : "text-subtle"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-[20px] bg-card-solid shadow-card ring-1 ring-line"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">
                  <Icon name={item.icon} size={21} strokeWidth={active ? 2.1 : 1.75} filled={active && item.icon === "bookmark"} />
                  {item.icon === "bookmark" && items.length > 0 && (
                    <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">
                      {items.length > 99 ? "99+" : items.length}
                    </span>
                  )}
                </span>
                <span className="relative">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
