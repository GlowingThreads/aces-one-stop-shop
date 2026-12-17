import site from "../site.config";
import { getAllProductIds, getHeady, getCategories } from "../lib/ecwid";

// Rebuilt at most once an hour from the live catalog (not frozen at build time), so it never lists hidden products.
export const revalidate = 3600;

export default async function sitemap() {
  const pages = ["", "/shop", "/heady-glass", "/about", "/find-us", "/policies"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly",
  }));
  const [shopIds, heady, categories] = await Promise.all([getAllProductIds(), getHeady(), getCategories()]);
  // Every category page shown in the shop (getCategories already leaves out hidden and empty ones). The address
  // matches the category page's canonical link (app/shop/page.js), so search engines see one address per page.
  const categoryPages = categories.map((c) => ({ url: `${site.url}/shop?category=${c.id}`, changeFrequency: "daily" }));
  // Heady pieces are kept out of the main shop list, so they are added here (photographed pieces only).
  const ids = [...shopIds, ...heady.artists.flatMap((a) => a.pieces.map((p) => p.id))];
  // Each heady artist's own page, for the artists the Heady Glass page shows a tile for.
  const artistPages = heady.artists
    .filter((a) => a.pieces.length || a.isArtist)
    .map((a) => ({ url: `${site.url}/heady-glass/${a.slug}`, changeFrequency: "daily" }));
  return [
    ...pages,
    ...categoryPages,
    ...artistPages,
    ...ids.map((id) => ({ url: `${site.url}/shop/${id}`, changeFrequency: "daily" })),
  ];
}
