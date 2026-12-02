import { buildStory, clusterArticles, dedupeByUrl } from "./cluster";
import { detectCategory, detectRegion } from "./classify";
import { describeError, fetchFeedText } from "./fetch-feed";
import { parseFeed } from "./parse";
import { SOURCES } from "./sources";
import { hashString, urlKey } from "./text";
import type { Article, FeedSource, NewsPayload, RawItem, SourceStatus } from "./types";

const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const MAX_STORIES = 320;
const MAX_ITEMS_PER_FEED = 60;

export function toArticle(raw: RawItem, source: FeedSource, now: number): Article {
  let published = raw.publishedAt ? Date.parse(raw.publishedAt) : NaN;
  // Feeds ohne Datum: vorsichtig als "vor 6 Stunden" einordnen
  if (Number.isNaN(published)) published = now - 6 * 3.6e6;
  // Falsche Zeitzonen können Daten in der Zukunft erzeugen
  if (published > now + 10 * 60 * 1000) published = now;

  const { region, detected } = detectRegion(raw.title, raw.teaser, source);
  return {
    id: hashString(urlKey(raw.url)),
    title: raw.title,
    teaser: raw.teaser,
    url: raw.url,
    image: raw.image,
    publishedAt: new Date(published).toISOString(),
    sourceId: source.id,
    sourceName: source.name,
    lang: source.lang,
    region,
    regionDetected: detected,
    category: detectCategory(raw.title, raw.teaser, raw.categories, source),
  };
}

export interface AggregateOptions {
  sources?: FeedSource[];
  /** Liefert den Feed-Inhalt als Text – austauschbar für Tests und den Demo-Modus. */
  fetcher?: (source: FeedSource) => Promise<string>;
  now?: number;
}

/**
 * Lädt alle Quellen parallel, fasst Duplikate zusammen und sortiert nach Wichtigkeit.
 * Einzelne Fehler werden pro Quelle protokolliert – die App läuft mit den übrigen weiter.
 */
export async function aggregateNews(options: AggregateOptions = {}): Promise<NewsPayload> {
  const sources = options.sources ?? SOURCES;
  const fetcher = options.fetcher ?? ((s: FeedSource) => fetchFeedText(s));
  const now = options.now ?? Date.now();

  const results = await Promise.allSettled(
    sources.map(async (source) => {
      const started = performance.now();
      try {
        const xml = await fetcher(source);
        const items = parseFeed(xml, source.url).slice(0, MAX_ITEMS_PER_FEED);
        return { source, items, ms: Math.round(performance.now() - started) };
      } catch (error) {
        throw Object.assign(new Error(describeError(error)), {
          source,
          ms: Math.round(performance.now() - started),
        });
      }
    }),
  );

  const statuses: SourceStatus[] = [];
  const articles: Article[] = [];
  results.forEach((result, i) => {
    const source = sources[i];
    if (result.status === "fulfilled") {
      const fresh = result.value.items
        .map((raw) => toArticle(raw, source, now))
        .filter((a) => now - Date.parse(a.publishedAt) <= MAX_AGE_MS);
      articles.push(...fresh);
      statuses.push({ id: source.id, name: source.name, ok: true, count: fresh.length, ms: result.value.ms });
    } else {
      const reason = result.reason as Error & { ms?: number };
      statuses.push({
        id: source.id,
        name: source.name,
        ok: false,
        count: 0,
        ms: reason.ms ?? 0,
        error: reason.message,
      });
      console.warn(`[WorldPulse] Quelle "${source.id}" nicht erreichbar: ${reason.message}`);
    }
  });

  const weights = Object.fromEntries(sources.map((s) => [s.id, s.weight ?? 1]));
  const stories = clusterArticles(dedupeByUrl(articles))
    .map((cluster) => buildStory(cluster, weights, now))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_STORIES);

  return {
    generatedAt: new Date(now).toISOString(),
    stories,
    sources: statuses,
  };
}
