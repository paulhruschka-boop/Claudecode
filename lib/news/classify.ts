import { CATEGORY_KEYWORDS, REGION_KEYWORDS } from "./taxonomy";
import type { CategoryId, FeedSource, RegionId } from "./types";

interface Matcher {
  insensitive?: RegExp;
  sensitive?: RegExp;
}

const BOUNDARY_BEFORE = "(?<![\\p{L}\\p{N}])";
const BOUNDARY_AFTER = "(?![\\p{L}\\p{N}])";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildPattern(keywords: string[]): string | null {
  const words: string[] = [];
  const prefixes: string[] = [];
  for (const k of keywords) {
    if (k.endsWith("*")) prefixes.push(escapeRegExp(k.slice(0, -1)).replace(/\s+/g, "\\s+"));
    else words.push(escapeRegExp(k).replace(/\s+/g, "\\s+"));
  }
  const alternatives: string[] = [];
  if (words.length) alternatives.push(`(?:${words.join("|")})(?:s|es|n|en)?${BOUNDARY_AFTER}`);
  if (prefixes.length) alternatives.push(`(?:${prefixes.join("|")})`);
  if (!alternatives.length) return null;
  return `${BOUNDARY_BEFORE}(?:${alternatives.join("|")})`;
}

/** Baut aus einer Stichwortliste (siehe taxonomy.ts) zwei RegExps: mit und ohne Groß-/Kleinschreibung. */
export function buildMatcher(keywords: string[]): Matcher {
  const sensitive = keywords.filter((k) => k.startsWith("=")).map((k) => k.slice(1));
  const insensitive = keywords.filter((k) => !k.startsWith("="));
  const ci = buildPattern(insensitive);
  const cs = buildPattern(sensitive);
  return {
    insensitive: ci ? new RegExp(ci, "giu") : undefined,
    sensitive: cs ? new RegExp(cs, "gu") : undefined,
  };
}

export function countMatches(matcher: Matcher, text: string): number {
  let count = 0;
  if (matcher.insensitive) count += text.match(matcher.insensitive)?.length ?? 0;
  if (matcher.sensitive) count += text.match(matcher.sensitive)?.length ?? 0;
  return count;
}

const REGION_MATCHERS = Object.entries(REGION_KEYWORDS).map(
  ([id, keywords]) => [id as RegionId, buildMatcher(keywords)] as const,
);
const CATEGORY_MATCHERS = Object.entries(CATEGORY_KEYWORDS).map(
  ([id, keywords]) => [id as Exclude<CategoryId, "politik">, buildMatcher(keywords)] as const,
);

function scoreText<T extends string>(
  matchers: ReadonlyArray<readonly [T, Matcher]>,
  title: string,
  teaser: string,
): Map<T, number> {
  const scores = new Map<T, number>();
  for (const [id, matcher] of matchers) {
    const score = countMatches(matcher, title) * 3 + countMatches(matcher, teaser);
    if (score > 0) scores.set(id, score);
  }
  return scores;
}

function best<T>(scores: Map<T, number>, minimum: number): T | undefined {
  let bestId: T | undefined;
  let bestScore = 0;
  for (const [id, score] of scores) {
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestScore >= minimum ? bestId : undefined;
}

export interface RegionResult {
  region?: RegionId;
  detected: boolean;
}

export function detectRegion(title: string, teaser: string, source: FeedSource): RegionResult {
  const scores = scoreText(REGION_MATCHERS, title, teaser);
  const austria = scores.get("oesterreich") ?? 0;

  // Meldungen über Österreich landen immer in "Österreich" – egal aus welcher Quelle.
  if (austria >= 3) return { region: "oesterreich", detected: true };

  if (source.region) return { region: source.region, detected: false };

  // Österreichische Quellen: nur dann umsortieren, wenn ein anderes Land in der Schlagzeile steht.
  const detected = best(scores, source.defaultRegion ? 3 : 1);
  if (detected) return { region: detected, detected: true };
  if (austria > 0) return { region: "oesterreich", detected: true };
  return { region: source.defaultRegion, detected: false };
}

export function detectCategory(
  title: string,
  teaser: string,
  feedCategories: string[],
  source: FeedSource,
): CategoryId {
  if (source.category) return source.category;
  const scores = scoreText(CATEGORY_MATCHERS, title, teaser);
  // Kategorien aus dem Feed selbst (z. B. <category>Sport</category>) zählen stark.
  const feedCats = feedCategories.join(" ");
  if (feedCats) {
    for (const [id, matcher] of CATEGORY_MATCHERS) {
      const hits = countMatches(matcher, feedCats);
      if (hits) scores.set(id, (scores.get(id) ?? 0) + hits * 4);
    }
  }
  return best(scores, 3) ?? "politik";
}
