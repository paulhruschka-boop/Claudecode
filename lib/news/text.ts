const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", sbquo: "‚", ldquo: "“",
  rdquo: "”", bdquo: "„", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü",
  szlig: "ß", eacute: "é", egrave: "è", ecirc: "ê", aacute: "á", agrave: "à", acirc: "â",
  iacute: "í", oacute: "ó", uacute: "ú", ccedil: "ç", ntilde: "ñ", Eacute: "É", euro: "€",
  copy: "©", reg: "®", trade: "™", deg: "°", middot: "·", bull: "•", shy: "", zwnj: "",
  thinsp: " ", ensp: " ", emsp: " ", times: "×", minus: "−", frac12: "½",
};

export function decodeEntities(input: string): string {
  return input.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]*);/gi, (match, entity: string) => {
    if (entity[0] === "#") {
      const code =
        entity[1] === "x" || entity[1] === "X"
          ? parseInt(entity.slice(2), 16)
          : parseInt(entity.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    return NAMED_ENTITIES[entity] ?? match;
  });
}

/** Entfernt HTML-Tags, dekodiert Entities und normalisiert Leerraum. */
export function cleanText(input: unknown): string {
  if (input == null) return "";
  let text = typeof input === "string" ? input : String(input);
  // Inhalte entfernen, die nie Teaser-Text sind
  text = text.replace(/<(script|style|figure|figcaption|iframe)[\s\S]*?<\/\1>/gi, " ");
  text = text.replace(/<br\s*\/?>/gi, " ").replace(/<\/p>/gi, " ");
  text = text.replace(/<[^>]+>/g, " ");
  // Manche Feeds kodieren HTML doppelt (&lt;p&gt;…)
  text = decodeEntities(text);
  if (/<[a-z][^>]*>/i.test(text)) text = text.replace(/<[^>]+>/g, " ");
  return text.replace(/\s+/g, " ").trim();
}

/** Kürzt Text an einer Wortgrenze und hängt "…" an. */
export function truncate(text: string, max = 240): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const endsOnWord = /\s/.test(text[max]);
  const base = endsOnWord ? cut : lastSpace > max * 0.5 ? cut.slice(0, lastSpace) : cut;
  return base.replace(/[\s,;:–—-]+$/, "") + "…";
}

const STOPWORDS = new Set(
  (
    // Deutsch
    "der die das den dem des ein eine einer eines einem einen und oder aber auch als am an auf aus bei bis da dass " +
    "durch für gegen hat haben ist im in mit nach nicht noch nun nur ob ohne seit sich sie sind so über um unter " +
    "vom von vor war wie wird werden wurde zu zum zur er es ihr ihre sein seine wir man mehr neue neuer neues " +
    "jetzt heute gestern morgen soll sollen will wollen kann können muss müssen nach dieser diese dieses was wer " +
    "warum wo laut sagt sagen zwei drei erste ersten vier fünf mal viele immer schon sehr ab beim bleibt gibt " +
    "nachrichten news live ticker liveblog überblick video audio interview kommentar analyse " +
    // Englisch
    "the a an and or but of to in on at for from with by as is are was were be been has have had it its this " +
    "that these those he she they we you his her their our not no new after over into out up down about more " +
    "says said say will would could should may might can than then there here who what when where why how " +
    "two three first year years day days week time amid against under after before just also how live watch"
  ).split(/\s+/),
);

const UMLAUTS: Record<string, string> = { ä: "a", ö: "o", ü: "u", ß: "ss", é: "e", è: "e", á: "a", ó: "o", í: "i", ñ: "n", ç: "c" };

/**
 * Kleines Wörterbuch Deutsch → Englisch für häufige Nachrichtenbegriffe,
 * damit gleiche Themen auch sprachübergreifend zusammengefasst werden.
 */
const SYNONYMS: Record<string, string> = {
  kairo: "cairo", waffenruhe: "ceasefire", feuerpause: "ceasefire", waffenstillstand: "ceasefire",
  gipfel: "summit", gipfeltreffen: "summit", verhandlungen: "talks", gesprache: "talks",
  wahl: "election", wahlen: "elections", prasident: "president", prasidentin: "president",
  regierung: "government", krieg: "war", angriff: "attack", angriffe: "attacks", erdbeben: "earthquake",
  uberschwemmungen: "floods", hochwasser: "floods", zentralbank: "central", leitzins: "rates",
  zinsen: "rates", deutschland: "germany", frankreich: "france", russland: "russia", indien: "india",
  brasilien: "brazil", agypten: "egypt", turkei: "turkey", spanien: "spain", italien: "italy",
  grossbritannien: "britain", polen: "poland", ungarn: "hungary", griechenland: "greece",
  syrien: "syria", libanon: "lebanon", jemen: "yemen", irak: "iraq", sudafrika: "africa",
  australien: "australia", neuseeland: "zealand", kanada: "canada", mexiko: "mexico",
  argentinien: "argentina", kolumbien: "colombia", nordkorea: "korea", sudkorea: "korea",
  peking: "beijing", tokio: "tokyo", moskau: "moscow", kiew: "kyiv", brussel: "brussels",
  wien: "vienna", rom: "rome", warschau: "warsaw", selenskyj: "zelensky", netanjahu: "netanyahu",
  usa: "us", eu: "eu", nato: "nato", uno: "un", vereinte: "un", tote: "killed", getotet: "killed",
  todesopfer: "killed", verletzte: "injured", flugzeug: "plane", absturz: "crash", zug: "train",
  klimaziel: "climate", klimakonferenz: "climate", klima: "climate", sanktionen: "sanctions",
  zolle: "tariffs", zoll: "tariffs", inflation: "inflation", rucktritt: "resigns",
  festgenommen: "arrested", festnahme: "arrested", gericht: "court", urteil: "ruling",
  proteste: "protests", demonstranten: "protesters", fluchtlinge: "refugees", migranten: "migrants",
};

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[äöüßéèáóíñç]/g, (c) => UMLAUTS[c] ?? c);
}

/**
 * Zerlegt einen Text in vergleichbare Tokens: Kleinschreibung, Umlaute vereinfacht,
 * Stoppwörter entfernt, lange Wörter auf einen Stamm von 6 Zeichen gekürzt
 * (so matchen "Regierung" und "Regierungen").
 */
export function tokenize(text: string): string[] {
  const words = normalizeWord(text).match(/[\p{L}\p{N}]+/gu) ?? [];
  const tokens: string[] = [];
  for (const w of words) {
    if (STOPWORDS.has(w)) continue;
    if (/^\d+$/.test(w)) {
      if (w.length >= 2) tokens.push(w);
      continue;
    }
    const mapped = SYNONYMS[w] ?? w;
    if (mapped.length < 2 || (mapped.length < 3 && mapped === w)) continue;
    tokens.push(mapped.length > 6 ? mapped.slice(0, 6) : mapped);
  }
  return tokens;
}

export function isStopword(word: string): boolean {
  return STOPWORDS.has(normalizeWord(word));
}

/** Einfache, stabile Hash-Funktion (FNV-1a) für IDs. */
export function hashString(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Entfernt Tracking-Parameter und Fragmente, damit gleiche Links gleich aussehen. */
export function normalizeUrl(raw: string): string {
  try {
    const url = new URL(raw.trim());
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|at_|xtor|ns_|wt_|ref|cmp|ito|fbclid|gclid|ocid)/i.test(key)) {
        url.searchParams.delete(key);
      }
    }
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) url.pathname = url.pathname.slice(0, -1);
    return url.toString();
  } catch {
    return raw.trim();
  }
}

/** Vergleichsschlüssel für Links (ohne Protokoll und www). */
export function urlKey(raw: string): string {
  return normalizeUrl(raw)
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .toLowerCase();
}
