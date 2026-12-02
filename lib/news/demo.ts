/**
 * Demo-Modus (WORLDPULSE_DEMO=1): erfundene Beispielmeldungen, die durch dieselbe Pipeline laufen
 * wie echte Feeds (Parser → Klassifizierung → Duplikat-Erkennung → Ranking).
 * Gedacht für Entwicklung ohne Internet und für Tests – in der App deutlich als „Demo-Daten“ markiert.
 */
import { aggregateNews } from "./aggregate";
import { SOURCES } from "./sources";
import type { FeedSource, NewsPayload } from "./types";

interface DemoItem {
  source: string;
  title: string;
  teaser: string;
  hoursAgo: number;
  category?: string;
}

const ITEMS: DemoItem[] = [
  // EU-Gipfel (mehrere Quellen → ein Thema)
  { source: "tagesschau", title: "EU-Gipfel in Brüssel ringt um Klimaziel für 2040", teaser: "Die Staats- und Regierungschefs der EU verhandeln über ein verbindliches Klimaziel. Mehrere Länder fordern Ausnahmen für die Industrie.", hoursAgo: 1.2 },
  { source: "dw", title: "Klimaziel 2040: EU-Gipfel in Brüssel ringt um Kompromiss", teaser: "Beim Treffen in Brüssel zeichnet sich ein zähes Ringen ab. Ein Kompromiss gilt als möglich, aber nicht sicher.", hoursAgo: 1.6 },
  { source: "orf", title: "EU-Gipfel: Ringen um Klimaziel 2040 in Brüssel", teaser: "Auch Österreichs Regierung pocht auf Flexibilität bei der Umsetzung.", hoursAgo: 2.1 },
  { source: "bbc-europe", title: "EU leaders debate 2040 climate target at Brussels summit", teaser: "Leaders are split over how fast emissions should fall and who should pay for the transition.", hoursAgo: 1.4 },
  // Österreich
  { source: "orf", title: "Nationalrat beschließt Budget für 2027", teaser: "Nach einer langen Debatte hat der Nationalrat das Budget beschlossen. Die Opposition kritisiert den Sparkurs.", hoursAgo: 3 },
  { source: "derstandard", title: "Budget 2027: Nationalrat beschließt Sparpaket", teaser: "Die Regierung verteidigt die Maßnahmen als notwendig, Gewerkschaften kündigen Widerstand an.", hoursAgo: 3.4 },
  { source: "orf", title: "Wien: Neue U-Bahn-Linie U5 nimmt Testbetrieb auf", teaser: "Die ersten Züge fahren ohne Fahrgäste durch die neuen Stationen. Der reguläre Betrieb soll im Frühjahr starten.", hoursAgo: 5 },
  { source: "orf-sport", title: "Ski-Weltcup: Österreicherin gewinnt Riesentorlauf in Sölden", teaser: "Mit einer starken Leistung im zweiten Durchgang holte sie den Sieg vor der Schweizer Konkurrenz.", hoursAgo: 6 },
  { source: "derstandard-kultur", title: "Burgtheater zeigt umjubelte Neuinszenierung von Schnitzler", teaser: "Das Publikum feierte das Ensemble mit minutenlangem Applaus.", hoursAgo: 9 },
  // Amerika
  { source: "bbc-us-canada", title: "US Senate passes bill to expand rural broadband", teaser: "The legislation would fund new internet connections in remote communities across the country.", hoursAgo: 2.5 },
  { source: "npr", title: "Senate passes rural broadband expansion bill", teaser: "Supporters say it will bring faster internet to millions of households.", hoursAgo: 2.9 },
  { source: "tagesschau-ausland", title: "Brasilien stellt neues Schutzprogramm für den Amazonas vor", teaser: "Die Regierung will die Abholzung bis 2030 stoppen und setzt dabei auf Satellitenüberwachung.", hoursAgo: 4 },
  { source: "bbc-latin-america", title: "Mexico City opens largest urban park in decades", teaser: "The new green space covers a former industrial area in the east of the capital.", hoursAgo: 11 },
  // Asien
  { source: "nhk-world", title: "Bank of Japan keeps interest rates unchanged", teaser: "The central bank said it would continue to watch wage growth and inflation closely.", hoursAgo: 1.8 },
  { source: "bbc-asia", title: "Bank of Japan holds interest rates steady", teaser: "Markets had expected the decision after weaker economic data.", hoursAgo: 2.2 },
  { source: "cna", title: "Singapore unveils plan for driverless public buses", teaser: "Trials will begin on several routes next year.", hoursAgo: 7 },
  { source: "dw", title: "Indien startet erfolgreich Mondmission", teaser: "Die Raumfahrtbehörde meldet einen planmäßigen Start. Die Sonde soll in drei Wochen den Mond erreichen.", hoursAgo: 8 },
  // Naher Osten
  { source: "aljazeera", title: "Gaza ceasefire talks resume in Cairo", teaser: "Negotiators from several countries are meeting to discuss humanitarian access and a lasting truce.", hoursAgo: 0.8 },
  { source: "bbc-middle-east", title: "Ceasefire talks on Gaza resume in Cairo", teaser: "Mediators say the coming days will be decisive.", hoursAgo: 1.1 },
  { source: "tagesschau-ausland", title: "Gaza: Verhandlungen über Waffenruhe in Kairo fortgesetzt", teaser: "Vermittler sprechen von vorsichtigen Fortschritten bei den humanitären Fragen.", hoursAgo: 1.3 },
  { source: "aljazeera", title: "Saudi Arabia announces major solar energy project", teaser: "The plant is expected to supply power to more than a million homes.", hoursAgo: 10 },
  // Afrika
  { source: "bbc-africa", title: "Kenya launches nationwide tree-planting drive", teaser: "The government aims to plant hundreds of millions of trees to restore forests.", hoursAgo: 4.5 },
  { source: "allafrica", title: "Nigeria: Lagos opens new light rail line", teaser: "Commuters welcomed the service, which is expected to ease traffic congestion.", hoursAgo: 6.5 },
  { source: "dw", title: "Südafrika: Stromversorgung stabilisiert sich", teaser: "Erstmals seit Monaten gab es keine geplanten Abschaltungen.", hoursAgo: 12 },
  // Ozeanien
  { source: "abc-au", title: "Australia records hottest spring on record", teaser: "The Bureau of Meteorology says temperatures were well above average across the country.", hoursAgo: 3.8 },
  { source: "rnz", title: "New Zealand to ban single-use plastic cups", teaser: "The ban will take effect from mid-next year.", hoursAgo: 9.5 },
  // Wirtschaft / Tech / Wissenschaft / Sport / Kultur
  { source: "tagesschau-wirtschaft", title: "EZB senkt Leitzins erneut", teaser: "Die Europäische Zentralbank reagiert auf die sinkende Inflation im Euroraum.", hoursAgo: 2.7 },
  { source: "bbc-business", title: "European Central Bank cuts interest rates again", teaser: "The ECB said inflation was moving towards its target.", hoursAgo: 2.4 },
  { source: "heise", title: "KI-Verordnung: EU veröffentlicht Leitlinien für Chatbots", teaser: "Anbieter müssen künftig offenlegen, wenn Nutzer mit einer KI sprechen.", hoursAgo: 3.2 },
  { source: "bbc-tech", title: "Smartphone makers agree on common repair standard", teaser: "The agreement should make it easier and cheaper to replace batteries and screens.", hoursAgo: 7.5 },
  { source: "tagesschau-wissen", title: "Forschende entdecken neue Tiefsee-Art im Pazifik", teaser: "Die Expedition brachte mehrere bislang unbekannte Lebewesen an die Oberfläche.", hoursAgo: 5.5 },
  { source: "bbc-science", title: "Telescope captures sharpest image yet of distant galaxy", teaser: "Astronomers say the image reveals star formation in unprecedented detail.", hoursAgo: 13 },
  { source: "orf-science", title: "Studie: Gletscher in den Alpen schmelzen schneller als erwartet", teaser: "Forschende fordern mehr Tempo beim Klimaschutz.", hoursAgo: 15 },
  { source: "sportschau", title: "Champions League: Bayern München gewinnt Spitzenspiel", teaser: "Ein spätes Tor entschied die Partie.", hoursAgo: 10.5 },
  { source: "bbc-sport", title: "Tennis: Teenager reaches first Grand Slam final", teaser: "The 18-year-old won in straight sets.", hoursAgo: 14 },
  { source: "bbc-culture", title: "Film festival opens with record number of premieres", teaser: "Organisers say more than 200 films will be shown this year.", hoursAgo: 16 },
  { source: "dw", title: "Museum in Berlin zeigt große Ausstellung zur Bauhaus-Moderne", teaser: "Die Schau versammelt mehr als 300 Werke aus aller Welt.", hoursAgo: 18 },
  { source: "derstandard", title: "Inflation in Österreich sinkt auf 2,1 Prozent", teaser: "Vor allem günstigere Energiepreise dämpfen die Teuerung.", hoursAgo: 4.2 },
  { source: "tagesschau", title: "Bundestag debattiert über Rentenreform", teaser: "Die Koalition will das Rentenniveau stabilisieren, die Opposition warnt vor Kosten.", hoursAgo: 5.2 },
  { source: "bbc-world", title: "UN climate conference agrees new fund for vulnerable nations", teaser: "Delegates reached a deal after overnight negotiations.", hoursAgo: 6.8 },
];

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function rss(items: DemoItem[], now: number, slug: string): string {
  const body = items
    .map((it, i) => {
      const date = new Date(now - it.hoursAgo * 3.6e6).toUTCString();
      return `<item><title>${esc(it.title)}</title><link>https://demo.worldpulse.invalid/${slug}/${i}</link><description>${esc(it.teaser)}</description><pubDate>${date}</pubDate><guid>https://demo.worldpulse.invalid/${slug}/${i}</guid></item>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Demo</title>${body}</channel></rss>`;
}

function rdf(items: DemoItem[], now: number, slug: string): string {
  const body = items
    .map((it, i) => {
      const date = new Date(now - it.hoursAgo * 3.6e6).toISOString();
      return `<item rdf:about="https://demo.worldpulse.invalid/${slug}/${i}"><title>${esc(it.title)}</title><link>https://demo.worldpulse.invalid/${slug}/${i}</link><description>${esc(it.teaser)}</description><dc:date>${date}</dc:date></item>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>Demo</title></channel>${body}</rdf:RDF>`;
}

function atom(items: DemoItem[], now: number, slug: string): string {
  const body = items
    .map((it, i) => {
      const date = new Date(now - it.hoursAgo * 3.6e6).toISOString();
      return `<entry><title type="text">${esc(it.title)}</title><link rel="alternate" type="text/html" href="https://demo.worldpulse.invalid/${slug}/${i}"/><summary type="html">${esc(it.teaser)}</summary><updated>${date}</updated><id>urn:demo:${slug}:${i}</id></entry>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Demo</title>${body}</feed>`;
}

const FORMAT: Record<string, typeof rss> = { orf: rdf, "orf-sport": rdf, "orf-science": rdf, allafrica: rdf, heise: atom };

export function demoFeedFor(source: FeedSource, now: number): string {
  const items = ITEMS.filter((it) => it.source === source.id);
  if (!items.length) throw new Error("Im Demo-Modus nicht enthalten");
  return (FORMAT[source.id] ?? rss)(items, now, source.id);
}

const DEMO_IMAGES = 8;

export async function demoNews(now = Date.now()): Promise<NewsPayload> {
  const usedSources = SOURCES.filter((s) => ITEMS.some((it) => it.source === s.id));
  const payload = await aggregateNews({
    sources: usedSources,
    fetcher: async (s) => demoFeedFor(s, now),
    now,
  });
  // Abstrakte Platzhalter-Grafiken für etwa zwei Drittel der Meldungen
  payload.stories = payload.stories.map((story, i) =>
    i % 3 === 2 ? story : { ...story, image: `/demo/${(i % DEMO_IMAGES) + 1}.svg` },
  );
  return { ...payload, demo: true };
}
