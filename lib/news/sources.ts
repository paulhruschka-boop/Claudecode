import type { FeedSource } from "./types";

/**
 * Alle RSS/Atom-Quellen. Fällt eine Quelle aus, läuft die App mit den übrigen weiter.
 * Mit `npm run check:feeds` lässt sich prüfen, welche Feeds aktuell erreichbar sind.
 */
export const SOURCES: FeedSource[] = [
  // ── Österreich ───────────────────────────────────────────────
  { id: "orf", name: "ORF", url: "https://rss.orf.at/news.xml", homepage: "https://orf.at", lang: "de", defaultRegion: "oesterreich", weight: 1.15 },
  { id: "orf-sport", name: "ORF", url: "https://rss.orf.at/sport.xml", homepage: "https://sport.orf.at", lang: "de", defaultRegion: "oesterreich", category: "sport" },
  { id: "orf-science", name: "ORF", url: "https://rss.orf.at/science.xml", homepage: "https://science.orf.at", lang: "de", category: "wissenschaft" },
  { id: "derstandard", name: "Der Standard", url: "https://www.derstandard.at/rss", homepage: "https://www.derstandard.at", lang: "de", defaultRegion: "oesterreich", weight: 1.05 },
  { id: "derstandard-kultur", name: "Der Standard", url: "https://www.derstandard.at/rss/kultur", homepage: "https://www.derstandard.at/kultur", lang: "de", category: "kultur" },

  // ── Europa / Deutschland ─────────────────────────────────────
  { id: "tagesschau", name: "tagesschau", url: "https://www.tagesschau.de/index~rss2.xml", homepage: "https://www.tagesschau.de", lang: "de", defaultRegion: "europa", weight: 1.15 },
  { id: "tagesschau-ausland", name: "tagesschau", url: "https://www.tagesschau.de/ausland/index~rss2.xml", homepage: "https://www.tagesschau.de/ausland", lang: "de", weight: 1.1 },
  { id: "tagesschau-wirtschaft", name: "tagesschau", url: "https://www.tagesschau.de/wirtschaft/index~rss2.xml", homepage: "https://www.tagesschau.de/wirtschaft", lang: "de", defaultRegion: "europa", category: "wirtschaft" },
  { id: "tagesschau-wissen", name: "tagesschau", url: "https://www.tagesschau.de/wissen/index~rss2.xml", homepage: "https://www.tagesschau.de/wissen", lang: "de", category: "wissenschaft" },
  { id: "sportschau", name: "sportschau", url: "https://www.sportschau.de/index~rss2.xml", homepage: "https://www.sportschau.de", lang: "de", defaultRegion: "europa", category: "sport" },
  { id: "dw", name: "DW", url: "https://rss.dw.com/xml/rss-de-all", homepage: "https://www.dw.com/de", lang: "de", weight: 1.05 },
  { id: "bbc-europe", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/europe/rss.xml", homepage: "https://www.bbc.com/news/world/europe", lang: "en", region: "europa" },

  // ── Welt / Amerika ───────────────────────────────────────────
  { id: "bbc-world", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml", homepage: "https://www.bbc.com/news/world", lang: "en", weight: 1.1 },
  { id: "bbc-us-canada", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml", homepage: "https://www.bbc.com/news/world/us_and_canada", lang: "en", region: "amerika" },
  { id: "bbc-latin-america", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/latin_america/rss.xml", homepage: "https://www.bbc.com/news/world/latin_america", lang: "en", region: "amerika" },
  { id: "npr", name: "NPR", url: "https://feeds.npr.org/1001/rss.xml", homepage: "https://www.npr.org", lang: "en", defaultRegion: "amerika" },

  // ── Asien ────────────────────────────────────────────────────
  { id: "nhk-world", name: "NHK World", url: "https://www3.nhk.or.jp/nhkworld/en/news/rss.xml", homepage: "https://www3.nhk.or.jp/nhkworld/", lang: "en", defaultRegion: "asien" },
  { id: "bbc-asia", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml", homepage: "https://www.bbc.com/news/world/asia", lang: "en", region: "asien" },
  { id: "cna", name: "CNA", url: "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml", homepage: "https://www.channelnewsasia.com", lang: "en", defaultRegion: "asien" },

  // ── Naher Osten ──────────────────────────────────────────────
  { id: "aljazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", homepage: "https://www.aljazeera.com", lang: "en", defaultRegion: "nahost", weight: 1.05 },
  { id: "bbc-middle-east", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml", homepage: "https://www.bbc.com/news/world/middle_east", lang: "en", region: "nahost" },

  // ── Afrika ───────────────────────────────────────────────────
  { id: "bbc-africa", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/africa/rss.xml", homepage: "https://www.bbc.com/news/world/africa", lang: "en", region: "afrika" },
  { id: "allafrica", name: "AllAfrica", url: "https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf", homepage: "https://allafrica.com", lang: "en", region: "afrika", weight: 0.9 },

  // ── Ozeanien ─────────────────────────────────────────────────
  { id: "abc-au", name: "ABC News", url: "https://www.abc.net.au/news/feed/51120/rss.xml", homepage: "https://www.abc.net.au/news", lang: "en", defaultRegion: "ozeanien" },
  { id: "rnz", name: "RNZ", url: "https://www.rnz.co.nz/rss/national.xml", homepage: "https://www.rnz.co.nz", lang: "en", region: "ozeanien", weight: 0.95 },
  { id: "bbc-australia", name: "BBC", url: "https://feeds.bbci.co.uk/news/world/australia/rss.xml", homepage: "https://www.bbc.com/news/world/australia", lang: "en", region: "ozeanien" },

  // ── Ressorts ─────────────────────────────────────────────────
  { id: "bbc-business", name: "BBC", url: "https://feeds.bbci.co.uk/news/business/rss.xml", homepage: "https://www.bbc.com/news/business", lang: "en", category: "wirtschaft" },
  { id: "bbc-tech", name: "BBC", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", homepage: "https://www.bbc.com/news/technology", lang: "en", category: "tech" },
  { id: "bbc-science", name: "BBC", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml", homepage: "https://www.bbc.com/news/science_and_environment", lang: "en", category: "wissenschaft" },
  { id: "bbc-culture", name: "BBC", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml", homepage: "https://www.bbc.com/news/entertainment_and_arts", lang: "en", category: "kultur" },
  { id: "bbc-sport", name: "BBC Sport", url: "https://feeds.bbci.co.uk/sport/rss.xml", homepage: "https://www.bbc.com/sport", lang: "en", category: "sport" },
  { id: "heise", name: "heise online", url: "https://www.heise.de/rss/heise-top-atom.xml", homepage: "https://www.heise.de", lang: "de", category: "tech" },
];
