import type { Metadata } from "next";
import { BookmarksView } from "@/components/views/BookmarksView";

export const metadata: Metadata = { title: "Gemerkt" };

export default function BookmarksPage() {
  return <BookmarksView />;
}
