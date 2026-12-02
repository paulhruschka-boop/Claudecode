import type { Article, CategoryId, RegionId, Story } from "./types";
import { tokenize, urlKey } from "./text";

const MAX_CLUSTER_GAP_MS = 36 * 60 * 60 * 1000;

interface Prepared {
  article: Article;
  titleTokens: Set<string>;
  bodyTokens: Set<string>;
  time: number;
}

function intersectionSize(a: Set<string>, b: Set<string>): number {
  let n = 0;
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  for (const t of small) if (large.has(t)) n++;
  return n;
}

/** Liefert einen Ähnlichkeitswert > 0, wenn zwei Artikel dasselbe Thema behandeln. */
export function similarity(a: Prepared, b: Prepared): number {
  if (Math.abs(a.time - b.time) > MAX_CLUSTER_GAP_MS) return 0;
  const titleInter = intersectionSize(a.titleTokens, b.titleTokens);
  const minTitle = Math.min(a.titleTokens.size, b.titleTokens.size);
  const titleOverlap = minTitle ? titleInter / minTitle : 0;

  // Drei gemeinsame Begriffe reichen nur, wenn sie den Großteil der kürzeren Schlagzeile ausmachen
  // (sonst würden z. B. zwei verschiedene Zinsentscheide zusammengelegt).
  if ((titleInter >= 3 && titleOverlap >= 0.6) || (titleInter >= 4 && titleOverlap >= 0.5)) return titleOverlap + 1;
  if (titleInter >= 2 && titleOverlap >= 0.6 && minTitle <= 5) return titleOverlap + 0.5;

  const bodyInter = intersectionSize(a.bodyTokens, b.bodyTokens);
  const union = a.bodyTokens.size + b.bodyTokens.size - bodyInter;
  const jaccard = union ? bodyInter / union : 0;
  if (bodyInter >= 6 && jaccard >= 0.3 && titleInter >= 2) return jaccard;
  return 0;
}

export function prepare(article: Article): Prepared {
  return {
    article,
    titleTokens: new Set(tokenize(article.title)),
    bodyTokens: new Set(tokenize(`${article.title} ${article.teaser}`)),
    time: Date.parse(article.publishedAt),
  };
}

/** Entfernt exakte Duplikate (gleicher Link), bevorzugt Einträge mit Bild. */
export function dedupeByUrl(articles: Article[]): Article[] {
  const byKey = new Map<string, Article>();
  for (const a of articles) {
    const key = urlKey(a.url);
    const existing = byKey.get(key);
    if (!existing) byKey.set(key, a);
    else if (!existing.image && a.image) byKey.set(key, { ...a, region: existing.region ?? a.region });
  }
  return [...byKey.values()];
}

/** Gruppiert ähnliche Artikel zu Clustern. */
export function clusterArticles(articles: Article[]): Article[][] {
  const prepared = articles
    .map(prepare)
    .sort((a, b) => b.time - a.time);
  const clusters: Prepared[][] = [];

  for (const item of prepared) {
    let bestCluster: Prepared[] | undefined;
    let bestScore = 0;
    for (const cluster of clusters) {
      for (const member of cluster) {
        const s = similarity(item, member);
        if (s > bestScore) {
          bestScore = s;
          bestCluster = cluster;
        }
      }
    }
    if (bestCluster) bestCluster.push(item);
    else clusters.push([item]);
  }
  return clusters.map((c) => c.map((p) => p.article));
}

function leadScore(a: Article, weights: Record<string, number>, now: number): number {
  const ageH = (now - Date.parse(a.publishedAt)) / 3.6e6;
  return (
    (a.lang === "de" ? 2.5 : 0) +
    (a.image ? 2 : 0) +
    (weights[a.sourceId] ?? 1) +
    (a.teaser.length > 40 ? 0.5 : 0) -
    Math.min(ageH, 24) * 0.02
  );
}

function majority<T extends string>(values: (T | undefined)[], fallback: T | undefined): T | undefined {
  const counts = new Map<T, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let bestValue = fallback;
  let bestCount = fallback ? (counts.get(fallback) ?? 0) : 0;
  for (const [v, c] of counts) {
    if (c > bestCount) {
      bestCount = c;
      bestValue = v;
    }
  }
  return bestValue;
}

export function buildStory(
  cluster: Article[],
  weights: Record<string, number> = {},
  now = Date.now(),
): Story {
  const sorted = [...cluster].sort((a, b) => leadScore(b, weights, now) - leadScore(a, weights, now));
  const lead = sorted[0];

  const detected = cluster.filter((a) => a.regionDetected);
  const region: RegionId | undefined = lead.regionDetected
    ? lead.region
    : (majority(detected.map((a) => a.region), undefined) ?? lead.region);

  const nonDefaultCategories = cluster.map((a) => a.category).filter((c) => c !== "politik");
  const category: CategoryId =
    majority<CategoryId>(
      nonDefaultCategories.length * 2 > cluster.length ? nonDefaultCategories : cluster.map((a) => a.category),
      lead.category,
    ) ?? lead.category;

  const seenSources = new Set([lead.sourceName]);
  const related = [];
  for (const a of sorted.slice(1)) {
    if (seenSources.has(a.sourceName)) continue;
    seenSources.add(a.sourceName);
    related.push({ title: a.title, url: a.url, sourceName: a.sourceName });
  }
  const coverage = new Set(cluster.map((a) => a.sourceName)).size;
  const newest = cluster.reduce((max, a) => (a.publishedAt > max ? a.publishedAt : max), lead.publishedAt);

  return {
    id: lead.id,
    title: lead.title,
    teaser: lead.teaser,
    url: lead.url,
    image: lead.image,
    publishedAt: lead.publishedAt,
    sourceName: lead.sourceName,
    lang: lead.lang,
    region,
    regionDetected: detected.length > 0,
    category,
    related: related.slice(0, 6),
    coverage,
    score: storyScore({
      coverage,
      newest,
      hasImage: Boolean(lead.image),
      category,
      weight: weights[lead.sourceId] ?? 1,
      now,
    }),
  };
}

const CATEGORY_FACTOR: Record<CategoryId, number> = {
  politik: 1,
  wirtschaft: 0.95,
  tech: 0.85,
  wissenschaft: 0.85,
  sport: 0.65,
  kultur: 0.7,
};

/**
 * Wichtigkeit einer Meldung: je mehr Quellen berichten und je neuer, desto höher.
 * Halbwertszeit ca. 7 Stunden.
 */
export function storyScore(input: {
  coverage: number;
  newest: string;
  hasImage: boolean;
  category: CategoryId;
  weight: number;
  now?: number;
}): number {
  const ageH = Math.max(0, ((input.now ?? Date.now()) - Date.parse(input.newest)) / 3.6e6);
  const coverageBoost = 1 + Math.min(input.coverage - 1, 6) * 0.9;
  const decay = Math.exp(-ageH / 10);
  const image = input.hasImage ? 1.12 : 1;
  return Number((coverageBoost * decay * image * input.weight * CATEGORY_FACTOR[input.category]).toFixed(4));
}
