import { searchTerms } from "@/lib/news/search";

function termPattern(term: string): string {
  return term
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/ss/g, "(?:ss|ß)")
    .replace(/a/g, "[aäáà]")
    .replace(/o/g, "[oöóò]")
    .replace(/u/g, "[uüúù]")
    .replace(/e/g, "[eéè]");
}

/** Hebt Suchbegriffe im Text hervor (Umlaute und Groß-/Kleinschreibung egal). */
export function Highlight({ text, query }: { text: string; query?: string }) {
  const terms = query ? searchTerms(query) : [];
  if (!terms.length) return <>{text}</>;
  const re = new RegExp(`(${terms.map(termPattern).join("|")})`, "giu");
  const parts = text.split(re);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="rounded-sm bg-accent/25 text-inherit">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
