import { cacheLife, cacheTag } from "next/cache";
import { aggregateNews } from "./aggregate";
import { demoNews } from "./demo";
import type { NewsPayload } from "./types";

let lastGood: NewsPayload | null = null;

/**
 * Aggregierte Nachrichten, serverseitig ca. 30 Minuten gecacht.
 * Fallen alle Quellen aus, wird der letzte erfolgreiche Stand dieser Instanz geliefert
 * und nach kurzer Zeit erneut versucht.
 */
export async function getNews(): Promise<NewsPayload> {
  "use cache";
  cacheTag("news");

  const payload = process.env.WORLDPULSE_DEMO === "1" ? await demoNews() : await aggregateNews();

  if (payload.stories.length === 0) {
    cacheLife({ stale: 60, revalidate: 60, expire: 600 });
    if (lastGood) return { ...lastGood, sources: payload.sources };
    return payload;
  }

  cacheLife({ stale: 300, revalidate: 1800, expire: 86400 });
  lastGood = payload;
  return payload;
}
