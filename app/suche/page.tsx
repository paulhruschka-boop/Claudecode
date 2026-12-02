import type { Metadata } from "next";
import { SearchView } from "@/components/views/SearchView";

export const metadata: Metadata = { title: "Suche" };

export default function SearchPage() {
  return <SearchView />;
}
