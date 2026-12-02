import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WorldPulse – Die Welt heute",
    short_name: "WorldPulse",
    description: "Die wichtigsten Nachrichten aus aller Welt – mit täglichem Quiz.",
    lang: "de",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#060709",
    theme_color: "#060709",
    categories: ["news"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Regionen", url: "/regionen", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Suche", url: "/suche", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Gemerkt", url: "/gemerkt", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
