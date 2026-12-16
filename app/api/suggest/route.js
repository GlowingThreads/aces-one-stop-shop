// Search suggestions while typing (components/SearchBox.js): up to 6 products and 4 categories for what has been
// typed so far. When nothing matches, the words are checked for typos and the corrected search is tried instead,
// and returned as `fixed` so the box can say what it searched for.
import { getCategories, getProducts, matchCategories, spellingFix } from "../../../lib/ecwid";

export async function GET(request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 100);
  if (q.length < 2) return Response.json({ q, fixed: "", categories: [], products: [] });

  const categories = await getCategories();
  let products = (await getProducts({ keyword: q, limit: 6 })).items;
  let fixed = "";
  if (!products.length) {
    fixed = await spellingFix(q);
    if (fixed) products = (await getProducts({ keyword: fixed, limit: 6 })).items;
  }
  const found = matchCategories(categories, fixed || q).map((c) => ({ id: c.id, name: c.name, count: c.count ?? null }));
  return Response.json(
    {
      q,
      fixed,
      categories: found,
      products: products.map((p) => ({ id: p.id, name: p.name, price: p.price, image: p.image, inspiredBy: p.inspiredBy })),
    },
    // Cached in the shopper's own browser only. A shared (CDN) cache must not be used: Netlify's cache key
    // ignores most query parameters for Next.js routes, so every search would get the first search's answer.
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}
