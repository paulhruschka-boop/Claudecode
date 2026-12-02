import type { CategoryId, RegionId } from "./types";

export interface RegionMeta {
  id: RegionId;
  label: string;
  /** Akzentfarbe (wird in Tabs, Globus und Badges verwendet) */
  color: string;
  /** Mittelpunkt für die Globus-Rotation [Längengrad, Breitengrad] */
  center: [number, number];
}

export const REGIONS: RegionMeta[] = [
  { id: "europa", label: "Europa", color: "#8B9CFF", center: [4, 51] },
  { id: "oesterreich", label: "Österreich", color: "#FF5468", center: [14.5, 47.6] },
  { id: "amerika", label: "Amerika", color: "#2DD4BF", center: [-85, 20] },
  { id: "asien", label: "Asien", color: "#FBBF24", center: [100, 30] },
  { id: "nahost", label: "Naher Osten", color: "#C084FC", center: [42, 29] },
  { id: "afrika", label: "Afrika", color: "#FB923C", center: [20, 3] },
  { id: "ozeanien", label: "Ozeanien", color: "#38BDF8", center: [150, -25] },
];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<
  RegionId,
  RegionMeta
>;

export interface CategoryMeta {
  id: CategoryId;
  label: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "politik", label: "Politik" },
  { id: "wirtschaft", label: "Wirtschaft" },
  { id: "tech", label: "Tech" },
  { id: "wissenschaft", label: "Wissenschaft" },
  { id: "sport", label: "Sport" },
  { id: "kultur", label: "Kultur" },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  CategoryMeta
>;

export function isRegionId(value: unknown): value is RegionId {
  return typeof value === "string" && value in REGION_BY_ID;
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && value in CATEGORY_BY_ID;
}

/*
 * Stichwortlisten für die Erkennung.
 * Syntax: "wort" = ganzes Wort (Groß/klein egal, Endungen -s/-es/-n/-en erlaubt),
 *         "präfix*" = Wortanfang, "=XY" = exakte Groß-/Kleinschreibung.
 */
export const REGION_KEYWORDS: Record<RegionId, string[]> = {
  oesterreich: [
    "österreich*", "austria*", "wien*", "vienna", "graz*", "linz*", "salzburg*", "innsbruck*",
    "klagenfurt*", "tirol*", "vorarlberg*", "kärnten*", "steiermark*", "steirisch*", "burgenland*",
    "niederösterreich*", "oberösterreich*", "=ÖVP", "=SPÖ", "=FPÖ", "=NEOS", "=ÖBB", "=AMS", "burgtheater*", "staatsoper*", "kickl", "babler", "van der bellen", "nationalrat*", "bundesheer*",
  ],
  europa: [
    "europa*", "europe*", "europäisch*", "=EU", "brüssel*", "brussels", "deutschland*", "germany",
    "german", "deutsche*", "berlin*", "bundestag*", "bundesregierung*", "merz", "frankreich*",
    "france", "french", "französisch*", "paris*", "macron*", "italien*", "italy", "italian*",
    "rom", "rome", "meloni", "spanien*", "spain", "spanish", "madrid", "portugal*", "lissabon",
    "großbritannien*", "britain", "british", "britisch*", "=UK", "england*", "london*", "starmer",
    "schottland", "scotland", "irland*", "ireland", "niederlande*", "netherlands", "dutch",
    "belgien*", "belgium", "schweiz*", "switzerland", "swiss", "polen*", "poland", "polish",
    "polnisch*", "warschau", "warsaw", "ukrain*", "kiew*", "kyiv", "selenskyj*", "zelensky*",
    "russland*", "russia*", "russisch*", "russen", "moskau*", "moscow", "kreml*", "kremlin",
    "putin*", "ungarn*", "hungary", "hungarian", "orban", "orbán", "tschechien*", "czech*",
    "slowakei", "slovakia", "slowenien", "slovenia", "kroatien", "croatia", "serbien*", "serbia*",
    "bosnien*", "bosnia*", "kosovo*", "albanien*", "albania*", "griechenland*", "greece", "greek",
    "athen", "athens", "rumänien*", "romania*", "bulgarien*", "bulgaria*", "moldau", "moldova*",
    "belarus*", "weißrussland", "litauen", "lithuania*", "lettland", "latvia*", "estland",
    "estonia*", "finnland*", "finland", "finnish", "schweden*", "sweden", "swedish", "norwegen*",
    "norway", "norwegian", "dänemark*", "denmark", "danish", "grönland*", "greenland", "iceland*", "türkei*", "turkey", "turkish", "türkisch*", "erdogan*", "erdoğan*", "istanbul",
    "ankara", "zypern", "cyprus", "stockholm", "oslo", "kopenhagen", "copenhagen", "helsinki",
    "amsterdam", "den haag", "the hague", "budapest", "prag", "prague", "bukarest", "bucharest",
    "belgrad", "belgrade", "zagreb", "ljubljana", "bratislava", "vilnius", "riga", "tallinn",
    "dublin", "edinburgh", "barcelona", "mailand", "milan", "venedig", "venice", "bern", "zürich",
    "zurich", "genf", "geneva", "straßburg", "strasbourg", "münchen", "munich", "hamburg",
    "frankfurt", "köln", "cologne", "georgien", "armenien*", "armenia*", "aserbaidschan*",
    "azerbaijan*", "=NATO",
  ],
  amerika: [
    "=USA", "=US", "=U.S.", "vereinigte staaten", "united states", "amerika*", "america*",
    "washington*", "trump*", "weißes haus", "white house", "pentagon", "kongress", "congress",
    "kanada*", "canada*", "carney", "mexiko*", "mexico", "mexican", "brasilien*", "brazil*",
    "lula", "argentinien*", "argentin*", "milei", "chile*", "kolumbien*", "colombia*",
    "venezuela*", "maduro", "peru*", "kuba*", "cuba*", "haiti*", "ecuador*", "bolivien*",
    "bolivia*", "new york", "kalifornien*", "california*", "texas", "florida", "chicago",
    "los angeles", "panama*", "guatemala*", "honduras", "nicaragua*", "paraguay*", "uruguay*",
    "karibik", "caribbean", "latin america", "lateinamerika*",
  ],
  asien: [
    "asien*", "asia*", "china", "chinas", "chinese*", "chinesisch*", "peking*", "beijing",
    "xi jinping", "shanghai", "japan*", "tokio*", "tokyo", "korea*", "südkorea*", "nordkorea*",
    "seoul", "pjöngjang", "pyongyang", "kim jong", "indien*", "india", "indian", "indians", "indisch*", "delhi",
    "modi", "pakistan*", "bangladesch*", "bangladesh*", "afghanistan*", "taliban", "indonesien*",
    "indonesia*", "philippinen*", "philippines", "filipino", "vietnam*", "thailand*", "thai",
    "malaysia*", "singapur*", "singapore*", "myanmar*", "kambodscha*", "cambodia*", "laos",
    "taiwan*", "hongkong*", "hong kong", "sri lanka*", "nepal*", "kasachstan*", "kazakhstan*",
    "usbekistan*", "uzbekistan*", "mongolei", "mongolia*", "bhutan", "kirgisistan",
    "tadschikistan", "turkmenistan",
  ],
  nahost: [
    "nahost*", "naher osten", "nahen osten", "middle east*", "israel*", "gaza*", "westjordanland*",
    "west bank", "hamas", "hisbollah", "hezbollah", "libanon*", "lebanon*", "lebanese", "syrien*",
    "syria*", "syrisch*", "damaskus", "damascus", "irak*", "iraq*", "iran*", "teheran*", "tehran",
    "chamenei", "khamenei", "saudi*", "riad", "riyadh", "jemen*", "yemen*", "huthi*", "houthi*",
    "jordanien*", "katar*", "qatar*", "emirate*", "emirates", "=VAE", "=UAE", "dubai*",
    "abu dhabi", "kuwait*", "oman*", "bahrain*", "palästin*", "palestin*", "netanjahu*",
    "netanyahu*", "jerusalem*", "tel aviv", "ägypten*", "egypt*", "kairo", "cairo",
  ],
  afrika: [
    "afrika*", "africa*", "nigeria*", "kenia*", "kenya*", "südafrika*", "south africa*",
    "äthiopien*", "ethiopia*", "sudan*", "südsudan*", "somalia*", "kongo*", "congo*", "ghana*",
    "senegal*", "mali", "niger", "burkina faso", "tschad*", "chad", "kamerun*", "cameroon*",
    "uganda*", "ruanda*", "rwanda*", "tansania*", "tanzania*", "mosambik*", "mozambique*",
    "simbabwe*", "zimbabwe*", "sambia*", "zambia*", "angola*", "namibia*", "botswana*",
    "madagaskar*", "madagascar*", "libyen*", "libya*", "tunesien*", "tunisia*", "algerien*",
    "algeria*", "marokko*", "morocco*", "elfenbeinküste", "ivory coast", "côte d'ivoire",
    "eritrea*", "malawi*", "sahel*", "nairobi", "lagos", "johannesburg", "kapstadt",
    "cape town", "addis abeba", "addis ababa", "khartum", "khartoum", "darfur",
  ],
  ozeanien: [
    "ozeanien*", "oceania", "australien*", "australia*", "australisch*", "sydney", "melbourne",
    "canberra", "brisbane", "perth", "neuseeland*", "new zealand*", "wellington", "auckland",
    "papua*", "fidschi", "fiji*", "samoa*", "tonga*", "vanuatu", "salomonen", "solomon islands",
    "albanese", "luxon", "māori", "maori",
  ],
};

export const CATEGORY_KEYWORDS: Record<Exclude<CategoryId, "politik">, string[]> = {
  wirtschaft: [
    "wirtschaft*", "econom*", "börse*", "aktie*", "=DAX", "=ATX", "inflation*", "zins*",
    "leitzins*", "zentralbank*", "=EZB", "=ECB", "=Fed", "notenbank*", "konjunktur*",
    "rezession*", "recession", "unternehmen", "konzern*", "zoll", "zölle*", "tarif*", "tariff*",
    "handelsstreit*", "trade", "market*", "stocks", "stock market*", "stock exchange", "shares", "investor*", "banken", "bankensektor*", "central bank*", "arbeitsmarkt*", "arbeitslos*", "unemployment", "insolvenz*", "pleite*", "=GDP",
    "=BIP", "ölpreis*", "oil price*", "gewinn", "gewinne", "gewinnwarnung*", "quartalsgewinn*", "umsatz*", "profit*", "revenue", "steuer", "steuerreform*", "steuersenkung*", "steuererhöhung*", "tax", "taxes", "währung*", "currency", "export", "exports", "exporte", "import", "imports", "importe", "industrie*", "industry", "autobauer*", "carmaker*", "jobs", "lohn", "löhne",
    "gehälter", "kollektivvertrag*", "pension*", "energiepreis*", "strompreis*",
  ],
  tech: [
    "=KI", "=AI", "künstliche intelligenz", "artificial intelligence", "chatbot*", "openai",
    "anthropic", "apple", "google", "microsoft", "nvidia", "amazon", "meta", "tiktok", "chip",
    "chips", "halbleiter*", "semiconductor*", "software*", "cyber*", "hacker*", "hackerangriff*",
    "smartphone*", "iphone*", "android", "internet*", "digital*", "datenschutz*", "startup*", "start-up*", "tech", "technolog*", "roboter*", "robot*",
    "elon musk", "spacex", "quanten*", "quantum", "app", "apps", "social media", "e-auto*",
    "elektroauto*", "electric vehicle*", "akku*", "battery", "batterie*",
  ],
  wissenschaft: [
    "wissenschaft*", "scien*", "forsch*", "research*", "studie", "studien", "study", "studies",
    "klimaforsch*", "klimawandel*", "erderwärmung", "climate change", "climate scien*", "global warming", "=NASA", "=ESA", "raumfahrt*",
    "weltraum*", "space", "mond", "moon", "mars", "astronom*", "planet*", "teleskop*",
    "telescope", "physik*", "physic*", "medizin*", "medic*", "impf*", "vaccin*", "virus",
    "viren", "gesundheit*", "health", "krebs*", "cancer", "archäolog*", "archaeolog*", "dinosaur*",
    "fossil*", "umwelt*", "environment*", "artensterben", "biodiversität", "biodiversity",
    "gletscher*", "glacier*", "erdbeben*", "earthquake*", "vulkan*", "volcan*", "ozean*",
    "ocean*", "genetik*", "gene", "dna", "hirn*", "brain", "pandemie*", "pandemic",
  ],
  sport: [
    "sport*", "fußball*", "football*", "soccer", "bundesliga*", "champions league",
    "europa league", "premier league", "la liga", "serie a", "tennis*", "formel 1", "formel-1",
    "formula 1", "formula one", "=F1", "ski", "skifahr*", "skirenn*", "skispring*", "skiweltcup*", "skiing", "skier", "weltcup*", "world cup", "olympi*", "=WM", "=EM",
    "=ÖFB", "=DFB", "=FIFA", "=UEFA", "=NBA", "=NFL", "=NHL", "trainer", "coach", "match", "halbfinale", "semi-final", "torjäger*", "stürmer*", "goalkeeper",
    "tormann", "weltmeister*", "champion*", "medaille*", "medal*", "cricket", "rugby", "radsport", "tour de france", "marathon", "boxen", "boxing", "eishockey", "hockey", "sk rapid", "rapid wien", "austria wien", "red bull salzburg", "sturm graz", "bayern münchen", "real madrid", "kicker", "matchball", "grand slam",
    "wimbledon", "us open", "australian open", "olympia",
  ],
  kultur: [
    "kultur*", "culture", "cultural", "film*", "kino*", "cinema", "movie*", "musik*", "music*",
    "konzert*", "concert*", "album", "theater*", "theatre", "oper", "opernhaus*", "opera", "operas", "museum*",
    "ausstellung*", "exhibition*", "kunst", "kunstwerk*", "kunsthalle*", "artist*", "künstler*", "buch", "bücher",
    "book", "books", "literatur*", "literature", "autor", "autorin", "author", "authors", "schriftsteller*",
    "festival*", "oscar*", "grammy*", "emmy*", "golden globe*", "netflix", "streaming",
    "schauspieler*", "actor*", "actress*", "sänger*", "singer*", "eurovision",
    "song contest", "salzburger festspiele", "festspiele*", "burgtheater", "staatsoper",
    "philharmoni*", "regisseur*", "hollywood", "bestseller*", "nobelpreis für literatur",
  ],
};

/**
 * Zuordnung der Länder des Globus (Natural Earth / world-atlas, Namen in Englisch) zu Regionen.
 */
export const COUNTRY_REGION: Record<string, RegionId> = (() => {
  const map: Record<string, RegionId> = {};
  const add = (region: RegionId, names: string[]) => names.forEach((n) => (map[n] = region));
  add("oesterreich", ["Austria"]);
  add("europa", [
    "Russia", "Norway", "France", "Sweden", "Belarus", "Ukraine", "Poland", "Hungary", "Moldova",
    "Romania", "Lithuania", "Latvia", "Estonia", "Germany", "Bulgaria", "Greece", "Turkey",
    "Albania", "Croatia", "Switzerland", "Luxembourg", "Belgium", "Netherlands", "Portugal",
    "Spain", "Ireland", "Italy", "Denmark", "United Kingdom", "Iceland", "Slovenia", "Finland",
    "Slovakia", "Czechia", "N. Cyprus", "Cyprus", "Bosnia and Herz.", "Macedonia", "Serbia",
    "Montenegro", "Kosovo", "Armenia", "Azerbaijan", "Georgia",
  ]);
  add("amerika", [
    "Canada", "United States of America", "Argentina", "Chile", "Haiti", "Dominican Rep.",
    "Bahamas", "Falkland Is.", "Greenland", "Mexico", "Uruguay", "Brazil", "Bolivia", "Peru",
    "Colombia", "Panama", "Costa Rica", "Nicaragua", "Honduras", "El Salvador", "Guatemala",
    "Belize", "Venezuela", "Guyana", "Suriname", "Ecuador", "Puerto Rico", "Jamaica", "Cuba",
    "Paraguay", "Trinidad and Tobago",
  ]);
  add("asien", [
    "Kazakhstan", "Uzbekistan", "Indonesia", "Timor-Leste", "Cambodia", "Thailand", "Laos",
    "Myanmar", "Vietnam", "North Korea", "South Korea", "Mongolia", "India", "Bangladesh",
    "Bhutan", "Nepal", "Pakistan", "Afghanistan", "Tajikistan", "Kyrgyzstan", "Turkmenistan",
    "Sri Lanka", "China", "Taiwan", "Philippines", "Malaysia", "Brunei", "Japan",
  ]);
  add("nahost", [
    "Israel", "Lebanon", "Palestine", "Jordan", "United Arab Emirates", "Qatar", "Kuwait", "Iraq",
    "Oman", "Iran", "Syria", "Yemen", "Saudi Arabia", "Egypt",
  ]);
  add("afrika", [
    "Tanzania", "W. Sahara", "Dem. Rep. Congo", "Somalia", "Kenya", "Sudan", "Chad",
    "South Africa", "Lesotho", "Zimbabwe", "Botswana", "Namibia", "Senegal", "Mali",
    "Mauritania", "Benin", "Niger", "Nigeria", "Cameroon", "Togo", "Ghana", "Côte d'Ivoire",
    "Guinea", "Guinea-Bissau", "Liberia", "Sierra Leone", "Burkina Faso", "Central African Rep.",
    "Congo", "Gabon", "Eq. Guinea", "Zambia", "Malawi", "Mozambique", "eSwatini", "Angola",
    "Burundi", "Madagascar", "Gambia", "Tunisia", "Algeria", "Eritrea", "Morocco", "Libya",
    "Ethiopia", "Djibouti", "Somaliland", "Uganda", "Rwanda", "S. Sudan",
  ]);
  add("ozeanien", [
    "Fiji", "Papua New Guinea", "Vanuatu", "New Caledonia", "Solomon Is.", "New Zealand",
    "Australia",
  ]);
  return map;
})();
