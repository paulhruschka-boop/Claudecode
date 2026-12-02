import { getNews } from "@/lib/news/get-news";

/** Aggregierte Meldungen aller Quellen (serverseitig ca. 30 Minuten gecacht). */
export async function GET() {
  const payload = await getNews();
  return Response.json(payload);
}
