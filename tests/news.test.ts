import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { aggregateNews } from "@/lib/news/aggregate";
import { detectCategory, detectRegion } from "@/lib/news/classify";
import { demoNews } from "@/lib/news/demo";
import { fetchFeedText } from "@/lib/news/fetch-feed";
import { parseFeed } from "@/lib/news/parse";
import { SOURCES } from "@/lib/news/sources";
import { cleanText, normalizeUrl, tokenize, truncate } from "@/lib/news/text";
import type { FeedSource } from "@/lib/news/types";

const fixture = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
const source = (over: Partial<FeedSource> = {}): FeedSource => ({
  id: "test",
  name: "Test",
  url: "https://example.org/feed",
  homepage: "https://example.org",
  lang: "de",
  ...over,
});

describe("parseFeed", () => {
  it("liest RSS 2.0 mit media:thumbnail und vergrößert BBC-Bilder", () => {
    const items = parseFeed(fixture("rss-media.xml"));
    expect(items).toHaveLength(2); // Eintrag ohne Titel wird verworfen
    expect(items[0].title).toBe("Leaders meet in Brussels for climate talks");
    expect(items[0].teaser).toBe("Talks are expected to last & continue into the night.");
    expect(items[0].image).toBe("https://ichef.bbci.co.uk/ace/standard/800/cpsprodpb/abc/live/photo.jpg");
    expect(items[0].publishedAt).toBe("2026-12-01T10:15:00.000Z");
    expect(items[1].image).toBeUndefined();
    expect(items[1].publishedAt).toBe("2026-12-01T08:00:00.000Z");
  });

  it("findet Bilder in content:encoded und bereinigt doppelt kodiertes HTML", () => {
    const items = parseFeed(fixture("rss-content-encoded.xml"));
    expect(items[0].image).toBe("https://images.tagesschau.de/image/1234/AAABk/16x9-960/bundestag.jpg");
    expect(items[0].teaser).toMatch(/^Der Bundestag hat den Haushalt verabschiedet\./);
    expect(items[1].title).toBe("Doppelt kodiert & mit Tags");
    expect(items[1].teaser).toBe('Text mit fett und "Zitat"');
  });

  it("liest RDF (RSS 1.0) mit dc:date und dc:subject", () => {
    const items = parseFeed(fixture("rdf.xml"));
    expect(items).toHaveLength(2);
    expect(items[0].publishedAt).toBe("2026-12-01T11:00:00.000Z");
    expect(items[1].categories).toContain("Sport");
  });

  it("liest Atom und nimmt den alternate-Link", () => {
    const [item] = parseFeed(fixture("atom.xml"));
    expect(item.url).toBe("https://www.example-tech.de/news/chip-1.html?wt_mc=rss.red.ho.ho.atom.beitrag.beitrag");
    expect(item.teaser).toBe("Der Hersteller verspricht deutlich mehr Leistung.");
    expect(item.image).toBe("https://www.example-tech.de/img/chip.jpg");
  });

  it("wirft bei Nicht-Feeds", () => {
    expect(() => parseFeed("<html><body>Fehler</body></html>")).toThrow();
  });
});

describe("fetchFeedText", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("dekodiert ISO-8859-1 anhand der XML-Deklaration", async () => {
    const bytes = readFileSync(new URL("./fixtures/latin1.xml", import.meta.url));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(bytes, { headers: { "content-type": "application/xml" } })));
    const xml = await fetchFeedText(source());
    expect(parseFeed(xml)[0].title).toBe("Grüße aus Österreich");
  });

  it("meldet HTTP-Fehler", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 503 })));
    await expect(fetchFeedText(source())).rejects.toThrow("HTTP 503");
  });
});

describe("Textfunktionen", () => {
  it("entfernt Tracking-Parameter", () => {
    expect(normalizeUrl("https://x.org/a/?utm_source=rss&id=3#top")).toBe("https://x.org/a?id=3");
  });
  it("kürzt an Wortgrenzen", () => {
    expect(truncate("Das ist ein ziemlich langer Satz für den Test", 20)).toBe("Das ist ein ziemlich…");
    expect(truncate("Das ist ein ziemlich langer Satz", 24)).toBe("Das ist ein ziemlich…");
  });
  it("bereinigt HTML", () => {
    expect(cleanText("<p>Hallo&nbsp;<b>Welt</b></p>")).toBe("Hallo Welt");
  });
  it("tokenisiert mit Stamm und ohne Stoppwörter", () => {
    expect(tokenize("Die Regierungen beschließen das Budget")).toEqual(["regier", "beschl", "budget"]);
  });
});

describe("Klassifizierung", () => {
  it("erkennt Österreich in jeder Quelle", () => {
    expect(detectRegion("Vienna hosts energy summit", "", source({ lang: "en", region: "europa" })).region).toBe("oesterreich");
    expect(detectRegion("Kickl fordert Neuwahl", "", source()).region).toBe("oesterreich");
  });
  it("wählt die Region mit den meisten Treffern", () => {
    const r = detectRegion("US-Präsident Trump empfängt Selenskyj in Washington", "", source());
    expect(r).toEqual({ region: "amerika", detected: true });
  });
  it("nutzt die Standardregion, wenn nichts erkannt wird", () => {
    expect(detectRegion("Neue Regeln für Mieter", "", source({ defaultRegion: "oesterreich" }))).toEqual({
      region: "oesterreich",
      detected: false,
    });
  });
  it("verwechselt keine Wortteile", () => {
    expect(detectRegion("Woman in Stockholm wins award", "", source({ lang: "en" })).region).toBe("europa");
    expect(detectCategory("Neuer Kunststoff aus Algen", "", [], source())).not.toBe("kultur");
    expect(detectCategory("Unrest in the West Bank", "", [], source())).toBe("politik");
    expect(detectCategory("Police in Stockholm investigate", "", [], source())).toBe("politik");
  });
  it("erkennt Ressorts", () => {
    expect(detectCategory("EZB senkt den Leitzins", "", [], source())).toBe("wirtschaft");
    expect(detectCategory("Champions League: Spitzenspiel endet remis", "", [], source())).toBe("sport");
    expect(detectCategory("Neue KI-Modelle vorgestellt", "", [], source())).toBe("tech");
    expect(detectCategory("Rapid gewinnt Derby", "", ["Sport"], source())).toBe("sport");
    expect(detectCategory("Irgendwas", "", [], source({ category: "kultur" }))).toBe("kultur");
  });
});

describe("aggregateNews", () => {
  const now = Date.parse("2026-12-01T14:00:00Z");

  it("läuft weiter, wenn Quellen ausfallen", async () => {
    const sources = [source({ id: "ok", name: "OK" }), source({ id: "down", name: "Down" })];
    const payload = await aggregateNews({
      sources,
      now,
      fetcher: async (s) => {
        if (s.id === "down") throw new Error("ECONNREFUSED");
        return fixture("rss-content-encoded.xml").replace(/2026/g, "2026");
      },
    });
    expect(payload.stories.length).toBeGreaterThan(0);
    expect(payload.sources.find((s) => s.id === "down")).toMatchObject({ ok: false, error: "ECONNREFUSED" });
    expect(payload.sources.find((s) => s.id === "ok")).toMatchObject({ ok: true });
  });

  it("liefert eine leere Liste, wenn alles ausfällt", async () => {
    const payload = await aggregateNews({
      sources: [source()],
      now,
      fetcher: async () => {
        throw new Error("offline");
      },
    });
    expect(payload.stories).toEqual([]);
    expect(payload.sources[0].ok).toBe(false);
  });

  it("fasst gleiche Themen aus mehreren Quellen zusammen", async () => {
    const payload = await demoNews(now);
    const titles = payload.stories.map((s) => s.title);
    // EU-Gipfel: tagesschau, DW und ORF berichten → ein Thema (deutscher Titel bevorzugt)
    const eu = payload.stories.find((s) => /Klimaziel/.test(s.title) && s.lang === "de")!;
    expect(eu.coverage).toBeGreaterThanOrEqual(3);
    expect(titles.filter((t) => /Klimaziel/.test(t))).toHaveLength(1);
    // Bank of Japan: NHK + BBC
    const boj = payload.stories.find((s) => /Bank of Japan/.test(s.title))!;
    expect(boj.coverage).toBe(2);
    expect(boj.region).toBe("asien");
    // Budget: ORF + Standard
    const budget = payload.stories.find((s) => /Budget/.test(s.title))!;
    expect(budget.coverage).toBe(2);
    expect(budget.region).toBe("oesterreich");
    // Unterschiedliche Themen bleiben getrennt (zwei verschiedene Zinsentscheide)
    expect(payload.stories.some((s) => /European Central Bank/.test(s.title))).toBe(true);
    expect(boj.related.map((r) => r.title).join(" ")).not.toMatch(/European/);
    expect(payload.stories.length).toBeGreaterThan(25);
  });

  it("sortiert breit berichtete, aktuelle Themen nach oben", async () => {
    const payload = await demoNews(now);
    expect(payload.stories[0].coverage).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < payload.stories.length; i++) {
      expect(payload.stories[i - 1].score).toBeGreaterThanOrEqual(payload.stories[i].score);
    }
  });

  it("hat eindeutige Quellen-IDs", () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length);
  });
});
