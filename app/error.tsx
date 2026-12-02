"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Unerwarteter Fehler</p>
      <h1 className="font-display text-6xl">Da ist etwas schiefgelaufen</h1>
      <p className="max-w-sm text-muted">Keine Sorge – deine Lesezeichen und Quiz-Statistik sind sicher gespeichert.</p>
      <button type="button" onClick={() => retry()} className="mt-4 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-bg">
        Erneut versuchen
      </button>
    </div>
  );
}
