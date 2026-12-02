"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useNews } from "@/components/providers/NewsProvider";
import { Icon, type IconName } from "@/components/ui/Icon";
import { formatClock } from "@/lib/client/time";
import type { NewsPayload } from "@/lib/news/types";

export function PageTitle({ eyebrow, title, children }: { eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-3 sm:mb-10">
      {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{eyebrow}</p>}
      <h1 className="font-display text-[3.2rem] leading-[0.95] tracking-[-0.015em] text-balance sm:text-7xl">{title}</h1>
      {children && <div className="text-base text-muted text-pretty sm:text-lg">{children}</div>}
    </header>
  );
}

export function SectionTitle({ title, kicker, action }: { title: string; kicker?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {kicker && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{kicker}</p>}
        <h2 className="font-display text-[2.1rem] leading-none tracking-[-0.01em] sm:text-5xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/** Hinweise zu Demo-Daten oder Offline-Stand. */
export function StatusNotice() {
  const { data, offline } = useNews();
  if (!data) return null;
  const notices: { icon: IconName; text: string; tone: string }[] = [];
  if (data.demo) {
    notices.push({
      icon: "info",
      tone: "border-amber-400/30 bg-amber-400/10 text-amber-800 dark:text-amber-200",
      text: "Demo-Modus: Es werden erfundene Beispielmeldungen angezeigt, keine echten Nachrichten.",
    });
  }
  if (offline) {
    notices.push({
      icon: "wifiOff",
      tone: "border-line bg-card text-muted",
      text: `Quellen gerade nicht erreichbar – du siehst den Stand von ${formatClock(data.generatedAt)} Uhr.`,
    });
  }
  if (!notices.length) return null;
  return (
    <div className="mb-6 flex flex-col gap-2">
      {notices.map((n) => (
        <motion.div
          key={n.text}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${n.tone}`}
          role="status"
        >
          <Icon name={n.icon} size={18} className="mt-0.5 shrink-0" />
          <span>{n.text}</span>
        </motion.div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center gap-4 rounded-[28px] border border-dashed border-line-strong px-6 py-16 text-center"
    >
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-card text-muted ring-1 ring-line">
        <Icon name={icon} size={26} />
      </span>
      <h2 className="font-display text-3xl">{title}</h2>
      {children && <div className="max-w-sm text-sm text-muted text-pretty">{children}</div>}
    </motion.div>
  );
}

export function ErrorState() {
  const { refresh, refreshing } = useNews();
  return (
    <EmptyState icon="wifiOff" title="Gerade keine Nachrichten">
      <p>
        Die Nachrichtenquellen sind im Moment nicht erreichbar oder du bist offline. Sobald eine Verbindung besteht,
        lädt WorldPulse automatisch neu.
      </p>
      <button
        type="button"
        onClick={() => refresh()}
        disabled={refreshing}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-bg disabled:opacity-60"
      >
        <Icon name="refresh" size={16} className={refreshing ? "animate-spin" : ""} />
        Erneut versuchen
      </button>
    </EmptyState>
  );
}

/** Übersicht, welche Quellen erreichbar sind, und rechtlicher Hinweis. */
export function SourcesFooter({ data }: { data: NewsPayload }) {
  const [open, setOpen] = useState(false);
  const ok = data.sources.filter((s) => s.ok).length;
  const failed = data.sources.filter((s) => !s.ok);
  return (
    <footer className="mt-20 border-t border-line pt-8 text-sm text-muted">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="inline-flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${failed.length ? "bg-amber-400" : "bg-success"}`} />
          {ok} von {data.sources.length} Feeds erreichbar
          {failed.length > 0 && <span className="text-subtle">· {failed.length} gerade offline</span>}
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }}>
          <Icon name="chevronDown" size={16} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-4 grid gap-x-6 gap-y-1.5 overflow-hidden sm:grid-cols-2 lg:grid-cols-3"
          >
            {data.sources.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${s.ok ? "bg-success" : "bg-danger"}`} />
                  <span className="font-medium text-fg">{s.name}</span>
                  <span className="text-subtle">{s.id}</span>
                </span>
                <span className="text-subtle">{s.ok ? `${s.count} Meldungen` : s.error ?? "nicht erreichbar"}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
      <p className="mt-6 max-w-2xl text-xs leading-relaxed text-subtle">
        WorldPulse zeigt ausschließlich Schlagzeilen, Kurztexte und Vorschaubilder aus den öffentlichen RSS-Feeds der
        jeweiligen Medien und verlinkt auf die Originalartikel. Alle Rechte an den Inhalten liegen bei den Quellen.
        Stand: {formatClock(data.generatedAt)} Uhr.
      </p>
    </footer>
  );
}
