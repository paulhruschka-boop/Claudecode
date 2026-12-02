/**
 * Prüft alle Nachrichtenquellen: erreichbar? wie viele Meldungen? mit Bildern?
 * Aufruf: npm run check:feeds
 */
import { describeError, fetchFeedText } from "../lib/news/fetch-feed";
import { parseFeed } from "../lib/news/parse";
import { SOURCES } from "../lib/news/sources";

const results = await Promise.all(
  SOURCES.map(async (source) => {
    const started = performance.now();
    try {
      const xml = await fetchFeedText(source, 10_000);
      const items = parseFeed(xml, source.url);
      const withImage = items.filter((i) => i.image).length;
      const newest = items
        .map((i) => i.publishedAt)
        .filter(Boolean)
        .sort()
        .at(-1);
      return {
        Quelle: source.id,
        Status: items.length ? "✅" : "⚠️ leer",
        Meldungen: items.length,
        "mit Bild": items.length ? `${Math.round((withImage / items.length) * 100)}%` : "-",
        Neueste: newest ? new Date(newest).toLocaleString("de-AT", { timeZone: "Europe/Vienna" }) : "-",
        ms: Math.round(performance.now() - started),
      };
    } catch (error) {
      return { Quelle: source.id, Status: `❌ ${describeError(error)}`, Meldungen: 0, "mit Bild": "-", Neueste: "-", ms: Math.round(performance.now() - started) };
    }
  }),
);

console.table(results);
const ok = results.filter((r) => r.Meldungen > 0).length;
console.log(`\n${ok} von ${SOURCES.length} Feeds liefern Meldungen.`);
if (ok === 0) process.exitCode = 1;
