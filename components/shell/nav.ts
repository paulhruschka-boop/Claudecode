import type { IconName } from "@/components/ui/Icon";

export const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Heute", icon: "today" },
  { href: "/regionen", label: "Regionen", icon: "globe" },
  { href: "/kategorien", label: "Kategorien", icon: "grid" },
  { href: "/suche", label: "Suche", icon: "search" },
  { href: "/gemerkt", label: "Gemerkt", icon: "bookmark" },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
