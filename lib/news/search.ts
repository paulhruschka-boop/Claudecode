import { CATEGORY_BY_ID, REGION_BY_ID } from "./taxonomy";
import { isStopword } from "./text";
import type { Story } from "./types";

export function foldText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/ü/g, "u")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function searchTerms(query: string): string[] {
  return foldText(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length >= 2);
}

/** Volltextsuche über Schlagzeile, Teaser, Quelle, Region, Ressort und verwandte Meldungen. Alle Begriffe müssen vorkommen. */
export function searchStories(stories: Story[], query: string): Story[] {
  const terms = searchTerms(query);
  if (!terms.length) return [];
  const results: { story: Story; score: number }[] = [];
  for (const story of stories) {
    const title = foldText(story.title);
    const teaser = foldText(story.teaser);
    const extra = foldText(
      [
        story.sourceName,
        story.region ? REGION_BY_ID[story.region].label : "",
        CATEGORY_BY_ID[story.category].label,
        ...story.related.map((r) => `${r.title} ${r.sourceName}`),
      ].join(" "),
    );
    let score = 0;
    let matchedAll = true;
    for (const term of terms) {
      if (title.includes(term)) score += 3;
      else if (teaser.includes(term)) score += 1.5;
      else if (extra.includes(term)) score += 1;
      else {
        matchedAll = false;
        break;
      }
    }
    if (matchedAll) results.push({ story, score: score + story.score * 0.5 });
  }
  return results.sort((a, b) => b.score - a.score).map((r) => r.story);
}

const GENERIC = new Set(
  "prozent jahr jahre jahren menschen millionen milliarden euro dollar woche wochen tage tagen monate people says after first year years world news million billion report government neue neuer neues".split(
    " ",
  ),
);

/** Begriffe, die heute in mehreren Schlagzeilen vorkommen. */
export function trendingTerms(stories: Story[], limit = 8): string[] {
  const df = new Map<string, { word: string; count: number; firstRank: number }>();
  stories.slice(0, 120).forEach((story, rank) => {
    const seen = new Set<string>();
    for (const raw of story.title.split(/\s+/)) {
      const word = raw.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
      if (word.length < 4 || !/^\p{Lu}/u.test(word) || /\d/.test(word)) continue;
      const key = foldText(word).replace(/s$/, "");
      if (seen.has(key) || isStopword(word) || GENERIC.has(foldText(word))) continue;
      seen.add(key);
      const entry = df.get(key);
      if (entry) entry.count++;
      else df.set(key, { word, count: 1, firstRank: rank });
    }
  });
  return [...df.values()]
    .filter((e) => e.count >= 2)
    .sort((a, b) => b.count - a.count || a.firstRank - b.firstRank)
    .slice(0, limit)
    .map((e) => e.word);
}
