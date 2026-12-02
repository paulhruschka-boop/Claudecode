import type { Metadata } from "next";
import { CategoriesView } from "@/components/views/CategoriesView";

export const metadata: Metadata = { title: "Kategorien" };

export default function CategoriesPage() {
  return <CategoriesView />;
}
