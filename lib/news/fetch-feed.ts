import type { FeedSource } from "./types";

const MAX_BYTES = 5 * 1024 * 1024;

const HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; WorldPulse/1.0; RSS reader)",
  Accept: "application/rss+xml, application/atom+xml, application/rdf+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5",
  "Accept-Language": "de-AT,de;q=0.9,en;q=0.8",
};

function detectCharset(contentType: string | null, bytes: Uint8Array): string {
  const fromHeader = contentType ? /charset\s*=\s*"?([\w-]+)/i.exec(contentType)?.[1] : undefined;
  if (fromHeader) return fromHeader;
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 300));
  return /encoding\s*=\s*["']([\w-]+)["']/i.exec(head)?.[1] ?? "utf-8";
}

function decode(bytes: Uint8Array, charset: string): string {
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(charset.toLowerCase());
  } catch {
    decoder = new TextDecoder("utf-8");
  }
  return decoder.decode(bytes).replace(/^﻿/, "");
}

/** Lädt einen Feed als Text. Wirft bei Timeout, HTTP-Fehler oder zu großer Antwort. */
export async function fetchFeedText(source: FeedSource, timeoutMs = 8000): Promise<string> {
  const res = await fetch(source.url, {
    headers: HEADERS,
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = new Uint8Array(await res.arrayBuffer());
  if (buffer.byteLength > MAX_BYTES) throw new Error("Antwort zu groß");
  if (buffer.byteLength === 0) throw new Error("Leere Antwort");
  return decode(buffer, detectCharset(res.headers.get("content-type"), buffer));
}

export function describeError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") return "Zeitüberschreitung";
    const cause = (error as Error & { cause?: { code?: string } }).cause;
    if (cause?.code) return `${error.message} (${cause.code})`;
    return error.message;
  }
  return String(error);
}
