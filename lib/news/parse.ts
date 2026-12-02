import { XMLParser } from "fast-xml-parser";
import type { RawItem } from "./types";
import { cleanText, decodeEntities, truncate } from "./text";

const ARRAY_TAGS = new Set([
  "item",
  "entry",
  "link",
  "category",
  "dc:subject",
  "media:content",
  "media:thumbnail",
  "media:group",
  "enclosure",
]);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  removeNSPrefix: false,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  cdataPropName: false,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => ARRAY_TAGS.has(name),
});

type Node = Record<string, unknown>;

function asArray<T = unknown>(value: unknown): T[] {
  if (value == null) return [];
  return (Array.isArray(value) ? value : [value]) as T[];
}

function text(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return text(value[0]);
  if (typeof value === "object") {
    const node = value as Node;
    if ("#text" in node) return text(node["#text"]);
  }
  return "";
}

function attr(value: unknown, name: string): string | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const v = (value as Node)[`@_${name}`];
    if (typeof v === "string" && v.trim()) return v.trim();
    if (typeof v === "number") return String(v);
  }
  return undefined;
}

const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i;

function absolutize(url: string | undefined, base: string): string | undefined {
  if (!url) return undefined;
  const cleaned = decodeEntities(url.trim());
  if (!cleaned || cleaned.startsWith("data:")) return undefined;
  try {
    return new URL(cleaned, base).toString();
  } catch {
    return undefined;
  }
}

/** Ersetzt kleine Vorschaubilder bekannter Anbieter durch größere Varianten. */
export function upgradeImage(url: string): string {
  // BBC: https://ichef.bbci.co.uk/ace/standard/240/… oder /news/240/…
  if (/ichef\.bbci\.co\.uk/.test(url)) {
    return url.replace(/\/(standard|news|ace\/standard|ace\/ws)\/\d{2,4}\//, "/$1/800/");
  }
  // tagesschau: …/16x9-640/… oder …/1x1-144/…
  if (/images\.tagesschau\.de/.test(url)) {
    return url.replace(/\/(16x9|1x1|4x3)-\d{2,4}\//, "/16x9-960/");
  }
  return url;
}

interface ImageCandidate {
  url: string;
  width: number;
}

function mediaCandidates(node: Node, base: string): ImageCandidate[] {
  const out: ImageCandidate[] = [];
  const groups = asArray<Node>(node["media:group"]);
  const contents = [
    ...asArray<Node>(node["media:content"]),
    ...groups.flatMap((g) => asArray<Node>(g["media:content"])),
  ];
  for (const c of contents) {
    const url = absolutize(attr(c, "url"), base);
    if (!url) continue;
    const medium = attr(c, "medium");
    const type = attr(c, "type");
    const looksLikeImage =
      medium === "image" || type?.startsWith("image/") || (!medium && !type && IMAGE_EXT.test(url));
    if (!looksLikeImage && !(medium == null && type == null)) continue;
    if (medium === "video" || type?.startsWith("video/") || type?.startsWith("audio/")) continue;
    out.push({ url, width: Number(attr(c, "width") ?? 0) || 0 });
  }
  const thumbs = [
    ...asArray<Node>(node["media:thumbnail"]),
    ...groups.flatMap((g) => asArray<Node>(g["media:thumbnail"])),
  ];
  for (const t of thumbs) {
    const url = absolutize(attr(t, "url"), base);
    if (url) out.push({ url, width: Number(attr(t, "width") ?? 0) || 1 });
  }
  for (const e of asArray<Node>(node["enclosure"])) {
    const url = absolutize(attr(e, "url"), base);
    const type = attr(e, "type");
    if (url && (type?.startsWith("image/") || (!type && IMAGE_EXT.test(url)))) {
      out.push({ url, width: Number(attr(e, "width") ?? 0) || 0 });
    }
  }
  const itunes = attr(node["itunes:image"], "href");
  if (itunes) {
    const url = absolutize(itunes, base);
    if (url) out.push({ url, width: 0 });
  }
  const image = node["image"];
  if (image) {
    const url = absolutize(typeof image === "string" ? image : text((image as Node)["url"]), base);
    if (url) out.push({ url, width: 0 });
  }
  return out;
}

function imageFromHtml(html: string, base: string): string | undefined {
  const match =
    /<img[^>]+(?:data-src|src)\s*=\s*["']([^"']+)["']/i.exec(html) ??
    /<img[^>]+(?:data-src|src)\s*=\s*([^\s>]+)/i.exec(html);
  if (!match) return undefined;
  const url = absolutize(match[1], base);
  // Tracking-Pixel und Icons ignorieren
  if (!url || /(pixel|tracking|spacer|1x1|feedburner|doubleclick|counter)/i.test(url)) return undefined;
  return url;
}

function pickImage(node: Node, html: string, base: string): string | undefined {
  const candidates = mediaCandidates(node, base);
  if (candidates.length) {
    candidates.sort((a, b) => b.width - a.width);
    return upgradeImage(candidates[0].url);
  }
  const fromHtml = imageFromHtml(html, base);
  return fromHtml ? upgradeImage(fromHtml) : undefined;
}

function parseDate(value: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  let ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) {
    // z. B. "Mon, 01 Dec 2026 10:00:00 MEZ" – unbekannte Zeitzonen-Kürzel ersetzen
    ms = Date.parse(trimmed.replace(/\s(MEZ|MESZ|CET|CEST)$/i, (m) => (/S/i.test(m.slice(-2, -1)) ? " +0200" : " +0100")));
  }
  return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
}

function categoriesOf(node: Node): string[] {
  return [...asArray(node["category"]), ...asArray(node["dc:subject"])]
    .map((c) => (typeof c === "object" && c ? attr(c, "term") ?? attr(c, "label") ?? text(c) : text(c)))
    .map((c) => cleanText(c))
    .filter(Boolean);
}

function atomLink(node: Node): string {
  const links = asArray<unknown>(node["link"]);
  let fallback = "";
  for (const l of links) {
    if (typeof l === "string") {
      if (!fallback) fallback = l;
      continue;
    }
    const href = attr(l, "href");
    if (!href) continue;
    const rel = attr(l, "rel");
    if (!rel || rel === "alternate") return href;
    if (!fallback) fallback = href;
  }
  return fallback;
}

function parseEntry(node: Node, kind: "rss" | "atom", feedBase: string): RawItem | null {
  const title = cleanText(text(node["title"]));
  let link = "";
  if (kind === "atom") {
    link = atomLink(node);
  } else {
    link =
      text(node["feedburner:origLink"]) ||
      asArray<unknown>(node["link"]).map(text).find((l) => l.trim()) ||
      atomLink(node);
    const guid = node["guid"];
    if (!link && guid && attr(guid, "isPermaLink") !== "false" && /^https?:/i.test(text(guid))) {
      link = text(guid);
    }
  }
  const url = absolutize(link, feedBase);
  if (!title || !url) return null;

  const description =
    kind === "atom"
      ? text(node["summary"]) || text(node["content"])
      : text(node["description"]) || text(node["content:encoded"]) || text(node["media:description"]);
  const fullHtml = [
    text(node["description"]),
    text(node["content:encoded"]),
    text(node["content"]),
    text(node["summary"]),
  ].join(" ");

  let teaser = cleanText(description);
  if (teaser === title) teaser = "";
  // Manche Feeds hängen "weiterlesen" o. Ä. an
  teaser = teaser.replace(/\s*(mehr|weiterlesen|read more|continue reading|\[…\]|\[\.\.\.\])\s*(»|›|>)?\s*$/i, "");

  const dateRaw =
    text(node["pubDate"]) ||
    text(node["dc:date"]) ||
    text(node["published"]) ||
    text(node["updated"]) ||
    text(node["a10:updated"]);

  return {
    title: truncate(title, 220),
    teaser: truncate(teaser, 260),
    url,
    image: pickImage(node, fullHtml, url),
    publishedAt: parseDate(dateRaw),
    categories: categoriesOf(node),
  };
}

/**
 * Parst RSS 2.0, RSS 1.0 (RDF) und Atom. Wirft einen Fehler, wenn das Dokument kein Feed ist.
 */
export function parseFeed(xml: string, feedUrl = "https://example.invalid/"): RawItem[] {
  const doc = parser.parse(xml) as Node;
  let entries: Node[] = [];
  let kind: "rss" | "atom" = "rss";

  const rss = doc["rss"] as Node | undefined;
  const rdf = doc["rdf:RDF"] as Node | undefined;
  const feed = doc["feed"] as Node | undefined;

  if (rss) {
    const channel = asArray<Node>(rss["channel"])[0];
    entries = asArray<Node>(channel?.["item"]);
  } else if (rdf) {
    entries = asArray<Node>(rdf["item"]);
    if (!entries.length) entries = asArray<Node>(asArray<Node>(rdf["channel"])[0]?.["item"]);
  } else if (feed) {
    kind = "atom";
    entries = asArray<Node>(feed["entry"]);
  } else {
    throw new Error("Kein RSS-, RDF- oder Atom-Feed");
  }

  const items: RawItem[] = [];
  for (const entry of entries) {
    const item = parseEntry(entry, kind, feedUrl);
    if (item) items.push(item);
  }
  return items;
}
