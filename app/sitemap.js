import site from "../site.config";
import { getAllProductIds, getHeady } from "../lib/ecwid";

// Rebuilt at most once an hour from the live catalog (not frozen at build time), so it never lists hidden products.
export const revalidate = 3600;

export default async function sitemap() {
  const pages = ["", "/shop", "/heady-glass", "/about", "/find-us"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly",
  }));
  const [shopIds, heady] = await Promise.all([getAllProductIds(), getHeady()]);
  // Heady pieces are kept out of the main shop list, so they are added here (photographed pieces only).
  const ids = [...shopIds, ...heady.artists.flatMap((a) => a.pieces.map((p) => p.id))];
  return [...pages, ...ids.map((id) => ({ url: `${site.url}/shop/${id}`, changeFrequency: "daily" }))];
}
