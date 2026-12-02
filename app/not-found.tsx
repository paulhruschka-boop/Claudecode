import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">Fehler 404</p>
      <h1 className="font-display text-6xl">Seite nicht gefunden</h1>
      <p className="max-w-sm text-muted">Diese Seite gibt es nicht. Vielleicht findest du, was du suchst, auf der Startseite.</p>
      <Link href="/" className="mt-4 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-bg">
        Zur Startseite
      </Link>
    </div>
  );
}
