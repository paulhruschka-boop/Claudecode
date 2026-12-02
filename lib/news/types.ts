export type RegionId =
  | "europa"
  | "oesterreich"
  | "amerika"
  | "asien"
  | "nahost"
  | "afrika"
  | "ozeanien";

export type CategoryId =
  | "politik"
  | "wirtschaft"
  | "tech"
  | "wissenschaft"
  | "sport"
  | "kultur";

export type Lang = "de" | "en";

export interface FeedSource {
  /** Eindeutige ID des Feeds, z. B. "bbc-asia" */
  id: string;
  /** Anzeigename der Quelle (mehrere Feeds können denselben Namen haben) */
  name: string;
  url: string;
  homepage: string;
  lang: Lang;
  /** Feste Region – jede Meldung dieses Feeds gehört dorthin (Österreich-Erkennung hat Vorrang). */
  region?: RegionId;
  /** Region, wenn im Text kein Land erkannt wird. */
  defaultRegion?: RegionId;
  /** Feste Kategorie – sonst wird per Stichwort klassifiziert. */
  category?: CategoryId;
  /** Gewichtung für das Ranking (≈ 0.8 – 1.2) */
  weight?: number;
}

/** Ein einzelner, geparster Feed-Eintrag (vor der Klassifizierung). */
export interface RawItem {
  title: string;
  teaser: string;
  url: string;
  image?: string;
  publishedAt?: string;
  categories: string[];
}

export interface Article {
  id: string;
  title: string;
  teaser: string;
  url: string;
  image?: string;
  publishedAt: string;
  sourceId: string;
  sourceName: string;
  lang: Lang;
  region?: RegionId;
  /** true, wenn die Region aus dem Text erkannt (und nicht nur vom Feed übernommen) wurde */
  regionDetected: boolean;
  category: CategoryId;
}

export interface RelatedLink {
  title: string;
  url: string;
  sourceName: string;
}

/** Eine Meldung (Cluster aus einem oder mehreren Artikeln zum selben Thema). */
export interface Story {
  id: string;
  title: string;
  teaser: string;
  url: string;
  image?: string;
  publishedAt: string;
  sourceName: string;
  lang: Lang;
  region?: RegionId;
  regionDetected: boolean;
  category: CategoryId;
  /** weitere Quellen zum selben Thema */
  related: RelatedLink[];
  /** Anzahl unterschiedlicher Quellen */
  coverage: number;
  score: number;
}

export interface SourceStatus {
  id: string;
  name: string;
  ok: boolean;
  count: number;
  ms: number;
  error?: string;
}

export interface NewsPayload {
  generatedAt: string;
  stories: Story[];
  sources: SourceStatus[];
  demo?: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  url?: string;
  sourceName?: string;
  headline?: string;
}

export interface Quiz {
  date: string;
  generatedBy: "claude" | "fallback";
  questions: QuizQuestion[];
}
