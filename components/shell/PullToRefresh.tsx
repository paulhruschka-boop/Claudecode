"use client";

import { motion, useMotionValue, useTransform, animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useNews } from "@/components/providers/NewsProvider";
import { useUi } from "@/components/providers/UiProvider";
import { Icon } from "@/components/ui/Icon";

const THRESHOLD = 72;
const MAX_PULL = 120;

/**
 * Pull-to-Refresh für Touch-Geräte. Funktioniert auch in der installierten iPhone-App,
 * in der Safari selbst kein Pull-to-Refresh anbietet.
 */
export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const { refresh } = useNews();
  const { toast } = useUi();
  const pull = useMotionValue(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const busyRef = useRef(false);

  const rotate = useTransform(pull, [0, THRESHOLD], [0, 270]);
  const opacity = useTransform(pull, [0, 24, THRESHOLD], [0, 0.6, 1]);
  const indicatorY = useTransform(pull, (v) => v * 0.6 - 8);
  const contentY = useTransform(pull, (v) => v * 0.45);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      if (busyRef.current || window.scrollY > 0 || e.touches.length !== 1) return;
      if ((e.target as HTMLElement).closest("[data-no-ptr], [role=dialog]")) return;
      start.current = e.touches[0].clientY;
    };
    const onMove = (e: TouchEvent) => {
      if (start.current == null) return;
      const dy = e.touches[0].clientY - start.current;
      if (dy <= 0 || window.scrollY > 0) {
        pull.set(0);
        return;
      }
      pull.set(Math.min(MAX_PULL, dy * 0.55));
    };
    const onEnd = async () => {
      if (start.current == null) return;
      start.current = null;
      if (pull.get() >= THRESHOLD) {
        busyRef.current = true;
        setBusy(true);
        animate(pull, THRESHOLD * 0.8, { type: "spring", stiffness: 400, damping: 30 });
        navigator.vibrate?.(8);
        const result = await refresh();
        toast(
          !result.ok
            ? "Aktualisierung fehlgeschlagen"
            : result.newStories
              ? `${result.newStories} neue Meldungen`
              : "Du bist auf dem neuesten Stand",
        );
        busyRef.current = false;
        setBusy(false);
      }
      animate(pull, 0, { type: "spring", stiffness: 380, damping: 34 });
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, [pull, refresh, toast]);

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ y: indicatorY, opacity }}
        className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+5.75rem)] z-30 -ml-5 md:hidden"
      >
        <motion.span
          style={{ rotate: busy ? undefined : rotate }}
          animate={busy ? { rotate: 360 } : undefined}
          transition={busy ? { repeat: Infinity, duration: 0.8, ease: "linear" } : undefined}
          className="glass grid h-10 w-10 place-items-center rounded-full shadow-card"
        >
          <Icon name="refresh" size={18} />
        </motion.span>
      </motion.div>
      <motion.div style={{ y: contentY }}>{children}</motion.div>
    </>
  );
}
