import type { Metadata } from "next";
import { RegionsView } from "@/components/views/RegionsView";

export const metadata: Metadata = { title: "Regionen" };

export default function RegionsPage() {
  return <RegionsView />;
}
