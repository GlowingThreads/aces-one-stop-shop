// JSON endpoint used by the shop's "Load more" button.
// It runs on the server, so the Ecwid token never reaches the browser.
// `offset` is the `next` value from the previous page (hidden products mean it is not simply a count).
import { getCategories, getProducts, withDescendants, priceRange, SORTS } from "../../../lib/ecwid";
import { audienceKey } from "../../../lib/fragrance-audience";

export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const category = Number(params.get("category")) || 0;
  const sort = params.get("sort") || "";
  const offset = Math.max(0, Math.floor(Number(params.get("offset")) || 0));

  const categories = await getCategories();
  const categoryIds = category ? withDescendants(categories, category) : undefined;
  // Men / Women / Unisex only apply inside the category marked for them (site.config.js audienceCategory).
  const inAudienceCategory = categoryIds?.length && categories.some((c) => c.audienceFilters && withDescendants(categories, c.id).includes(category));
  const result = await getProducts({
    categoryIds,
    keyword: (params.get("q") || "").slice(0, 100),
    sort: sort in SORTS ? sort : "",
    audience: inAudienceCategory ? audienceKey(params.get("for")) : "",
    // "Find your scent": only the fragrances inspired by this scent (lib/inspired-by.js).
    scent: inAudienceCategory ? (params.get("scent") || "").slice(0, 100) : "",
    // Brand and price-range filters, offered on category pages.
    brand: categoryIds?.length ? (params.get("brand") || "").slice(0, 100) : "",
    price: priceRange(params.get("price"))?.key || "",
    offset,
  });
  return Response.json(result, { status: result.error ? 502 : 200 });
}
