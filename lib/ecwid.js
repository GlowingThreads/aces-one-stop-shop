// Server-side access to the Lightspeed eCom (Ecwid) REST API.
// Only the PUBLIC (read-only) token is used, and it is sent in a header so it never appears in URLs or logs.
import site from "../site.config";
import { isHiddenCategoryName, isHiddenProduct } from "./hidden";
import { audienceOf } from "./fragrance-audience";
import flavourPhotos from "./flavour-photos";
import { inspiredBy } from "./inspired-by";

export const ecwidReady = Boolean(site.storeId && site.publicToken);
export const PAGE_SIZE = 48; // products per "Load more" step
const MAX_LIMIT = 100; // Ecwid's maximum page size

// Which products the site lists: enabled ones, and only those in stock unless site.config.js turns that off
// (hideOutOfStock). A product counts as sold out when it, or every one of its variations, has no stock left;
// it reappears by itself once Lightspeed shows stock again.
const LISTED = site.hideOutOfStock === false ? { enabled: "true" } : { enabled: "true", inStock: "true" };

export const SORTS = {
  "": "Featured",
  ADDED_TIME_DESC: "Newest",
  PRICE_ASC: "Price, low to high",
  PRICE_DESC: "Price, high to low",
  NAME_ASC: "Name, A to Z",
};

async function call(path, params = {}) {
  const qs = new URLSearchParams(params);
  const res = await fetch(`https://app.ecwid.com/api/v3/${site.storeId}${path}?${qs}`, {
    headers: { Authorization: `Bearer ${site.publicToken}` },
    next: { revalidate: 300 }, // cache for 5 minutes
  });
  if (!res.ok) {
    const error = new Error(`Ecwid ${res.status}`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

// Reads every page of a list. The first page tells how many there are; the rest are fetched together.
async function callAll(path, params = {}) {
  const first = await call(path, { ...params, limit: String(MAX_LIMIT), offset: "0" });
  const items = [...(first.items || [])];
  const offsets = [];
  for (let offset = items.length; offset < Math.min(first.total || 0, MAX_LIMIT * 60); offset += MAX_LIMIT) offsets.push(offset);
  const pages = await Promise.all(offsets.map((offset) => call(path, { ...params, limit: String(MAX_LIMIT), offset: String(offset) })));
  for (const page of pages) items.push(...(page.items || []));
  return items;
}

// Keeps the result of `load` for a few minutes within one server, so a page that asks for the same list
// several times (header, footer, shop) only works it out once. Ecwid's responses are cached separately.
function remember(load, ms = 60_000) {
  let value, until = 0;
  return () => {
    if (Date.now() > until) { value = load(); until = Date.now() + ms; value.catch(() => { until = 0; }); }
    return value;
  };
}

/* ---------- Categories ---------- */

// Category names compared loosely: case, spaces, apostrophes (straight or curly) and punctuation are ignored.
const looseName = (name) => String(name || "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
const LABELS = new Map(Object.entries(site.categoryLabels || {}).map(([from, to]) => [looseName(from), to]));
const labelFor = (name) => LABELS.get(looseName(name)) || name;

// Every enabled category, split into the ones shown on the site and the IDs of the hidden ones
// (a category named in site.config.js hiddenCategories, plus all of its subcategories).
const loadCategoryData = remember(async () => {
  const all = (await callAll("/categories"))
    .filter((c) => c.enabled !== false)
    .sort((a, b) => (a.orderBy || 0) - (b.orderBy || 0))
    .map((c) => ({ id: c.id, parentId: c.parentId || 0, name: c.name, image: c.thumbnailUrl || "", description: c.description || "" }));
  const hidden = all.filter((c) => isHiddenCategoryName(c.name)).map((c) => c.id);
  const hiddenIds = new Set(hidden.flatMap((id) => withDescendants(all, id)));
  // The Heady Glass category (site.config.js headyCategory) and its artist subcategories. Their products are
  // kept off the main shop and listed only on the Heady Glass page.
  const headyRootId = site.headyCategory ? all.find((c) => looseName(c.name) === looseName(site.headyCategory))?.id || null : null;
  const headyIds = new Set(headyRootId ? withDescendants(all, headyRootId) : []);
  const heady = all.filter((c) => headyIds.has(c.id) && !hiddenIds.has(c.id)).map((c) => ({ ...c, name: labelFor(c.name) }));
  // Everything the main shop leaves out: hidden categories plus the heady ones.
  const shopHiddenIds = new Set([...hiddenIds, ...headyIds]);
  // The category given Men / Women / Unisex filters (site.config.js audienceCategory), found by its real name.
  const audienceCategoryId = all.find((c) => looseName(c.name) === looseName(site.audienceCategory))?.id || null;
  // Display names (site.config.js categoryLabels) are applied after the hidden check, which uses real names.
  const visible = all
    .filter((c) => !shopHiddenIds.has(c.id))
    .map((c) => ({ ...c, realName: c.name, name: labelFor(c.name), audienceFilters: c.id === audienceCategoryId || undefined }));
  return { visible, hiddenIds, shopHiddenIds, headyRootId, headyIds, heady };
});

async function getCategoryData() {
  if (!ecwidReady) return { visible: [], hiddenIds: new Set() };
  try {
    return await loadCategoryData();
  } catch {
    return { visible: [], hiddenIds: new Set() }; // the shop still works without its category menu
  }
}

// Category IDs the main shop leaves out (hidden categories and the Heady Glass ones), for filtering products.
// Unlike getCategoryData this does not fall back to "none" when Lightspeed cannot be reached: it fails, so a
// hidden product is never shown by accident.
async function getHiddenCategoryIds() {
  return (await loadCategoryData()).shopHiddenIds;
}

// Flat list of the categories shown on the site. Each has { id, parentId, name }; top-level ones have parentId 0.
// A category is also left off when none of its products can be shown (counting its subcategories), so an
// empty category, or one whose products are all hidden, never appears as a tile, filter or footer link.
export async function getCategories() {
  const { visible } = await getCategoryData();
  try {
    const index = await loadCatalogIndex();
    const withProducts = new Set();
    for (const p of index) if (!p.hidden) for (const id of p.categoryIds) withProducts.add(id);
    // A parent stays if any of its subcategories has products.
    const keep = new Set();
    for (const c of visible) if (withProducts.has(c.id)) for (const a of pathTo(visible, c.id)) keep.add(a.id);
    const shown = visible.filter((c) => keep.has(c.id));
    // How many products each category shows, counting its subcategories (a product filed twice counts once).
    const productsIn = new Map(shown.map((c) => [c.id, new Set()]));
    for (const p of index) {
      if (p.hidden) continue;
      for (const id of p.categoryIds) for (const a of pathTo(shown, id)) productsIn.get(a.id)?.add(p.id);
    }
    return shown.map((c) => ({ ...c, count: productsIn.get(c.id).size }));
  } catch {
    return visible; // product list unavailable right now: show the categories rather than none
  }
}

// Every enabled product's ID, name and categories, with the ones the site hides marked. Used to count
// exactly how many products a list will show, and for the sitemap. Rebuilt every few minutes.
const loadCatalogIndex = remember(async () => {
  const hiddenIds = await getHiddenCategoryIds();
  const items = await callAll("/products", { ...LISTED, responseFields: "total,count,items(id,name,price,defaultDisplayedPrice,categoryIds,defaultCategoryId,attributes,created,createTimestamp)" });
  return items.map((p) => ({
    id: p.id,
    name: p.name || "",
    created: createdAt(p),
    categoryIds: p.categoryIds || [],
    headyPiece: isHeadyPiece(p), // a heady piece by Brand or artist name (heady categories aside)
    hidden: shopHides(p, hiddenIds), // hidden from the main shop (heady pieces included)
  }));
}, 5 * 60_000);

export const childrenOf = (categories, parentId) => categories.filter((c) => c.parentId === parentId);

// Top-level categories sorted into the shop's departments (site.config.js categoryGroups), in the order given
// there. Names match the Lightspeed name or this site's display name, loosely. A top-level category that no
// group names (e.g. one added in Lightspeed later) lands in a final "More" group, so it is never lost.
// Groups left with no categories are dropped. Returns [{ name, categories: [...] }].
export function groupCategories(categories) {
  const top = childrenOf(categories, 0);
  const used = new Set();
  const groups = (site.categoryGroups || []).map((g) => {
    const list = [];
    for (const wanted of g.categories || []) {
      const c = top.find((t) => !used.has(t.id) && [t.name, t.realName].some((n) => looseName(n) === looseName(wanted)));
      if (c) { used.add(c.id); list.push(c); }
    }
    return { name: g.name, categories: list };
  });
  const rest = top.filter((c) => !used.has(c.id));
  if (rest.length) groups.push({ name: groups.length ? "More" : "Categories", categories: rest });
  return groups.filter((g) => g.categories.length);
}

// The chosen category followed by all of its subcategories, at any depth.
export function withDescendants(categories, id) {
  const ids = [id];
  for (let i = 0; i < ids.length; i++) ids.push(...childrenOf(categories, ids[i]).map((c) => c.id));
  return ids;
}

// Path from the top-level category down to the chosen one, e.g. [Vapes, Disposable Vapes].
export function pathTo(categories, id) {
  const path = [];
  let current = categories.find((c) => c.id === id);
  while (current && path.length < 10) {
    path.unshift(current);
    current = categories.find((c) => c.id === current.parentId);
  }
  return path;
}

/* ---------- Products ---------- */

// When a product was added to Lightspeed, in milliseconds (0 when unknown).
function createdAt(p) {
  if (p.createTimestamp) return Number(p.createTimestamp) * 1000;
  const t = Date.parse(String(p.created || "").replace(/ \+0000$/, "Z").replace(" ", "T"));
  return Number.isFinite(t) ? t : 0;
}

const money = (n) => new Intl.NumberFormat("en-CA", { style: "currency", currency: site.currency || "CAD" }).format(n);

// A fragrance's bottle size, e.g. "100ml", from its name ("Royal Diadem 100ml") or its description
// ("Format: Eau de Parfum, 50ml"). "" when there is none.
function sizeOf(p) {
  const find = (text) => String(text || "").replace(/<[^>]*>/g, " ").match(/\b(\d{1,4}(?:\.\d+)?)\s?ml\b/i);
  const m = find(p.name) || find(p.description);
  return m ? `${m[1]}ml` : "";
}

// The second photo of a product, shown when the pointer rests on its card (photos are only fetched then).
function secondPhoto(p) {
  const fromMedia = p.media?.images?.[1];
  if (fromMedia) return fromMedia.image400pxUrl || fromMedia.image800pxUrl || fromMedia.imageOriginalUrl || "";
  const fromGallery = p.galleryImages?.[0];
  return fromGallery ? fromGallery.hdThumbnailUrl || fromGallery.thumbnailUrl || fromGallery.url || "" : "";
}

// Only the fields a product card needs, so little data is sent to the browser.
function toCard(p) {
  const inspired = inspiredBy(p.description);
  const audience = audienceOf(p);
  const fragrance = Boolean(inspired || audience);
  const price = Number(p.defaultDisplayedPrice ?? p.price) || 0;
  const compare = Number(p.defaultDisplayedCompareToPrice ?? p.compareToPrice) || 0;
  return {
    id: p.id,
    name: p.name,
    // The fragrance a cologne or perfume is inspired by, e.g. "Lattafa Khamrah" (lib/inspired-by.js), or "".
    inspiredBy: inspired,
    // Fragrances only: who it is for ("men", "women", "unisex" or "") and the bottle size ("100ml" or "").
    audience: fragrance ? audience : "",
    size: fragrance ? sizeOf(p) : "",
    price: p.defaultDisplayedPriceFormatted || "",
    // A "Compare to" price set in Lightspeed that is higher than the price: the card shows it crossed out.
    wasPrice: compare > price ? p.defaultDisplayedCompareToPriceFormatted || money(compare) : "",
    // Already sized by Ecwid, never cropped. A product with no photo in Lightspeed uses its first choice photo, if any.
    // With no product photo, an in-stock variation's photo, then a choice photo (lib/flavour-photos), if any.
    image: p.hdThumbnailUrl || p.thumbnailUrl || p.imageUrl || variationPhotos(p)[0]?.thumb || choicePhotos(p)[0]?.src || "",
    image2: secondPhoto(p),
    isNew: false, // set by markNew below
    inStock: p.inStock !== false,
    hasOptions: (p.options || []).length > 0,
  };
}

// A product's card fields, for pages that have the full product (e.g. to remember it in "Recently viewed").
export const cardFor = (p) => toCard(p);

// The products that get a "New" tag: the most recently added ones (site.config.js newProducts: how many,
// and how recent), so a big import of old stock does not tag the whole catalog.
const loadNewIds = remember(async () => {
  const { count = 12, days = 30 } = site.newProducts || {};
  const since = Date.now() - days * 86_400_000;
  const index = (await loadCatalogIndex()).filter((p) => !p.hidden && p.created >= since);
  return new Set(index.sort((a, b) => b.created - a.created).slice(0, count).map((p) => p.id));
}, 5 * 60_000);

// Sets isNew on product cards. The tag is optional, so a failure leaves the cards as they are.
async function markNew(cards) {
  if (site.newProducts === false || !cards.length) return cards;
  try {
    const ids = await loadNewIds();
    for (const c of cards) c.isNew = ids.has(c.id);
  } catch {}
  return cards;
}

// How many products a list leaves out because they are hidden, so the count shown on the page is exact.
async function hiddenInList({ categoryIds, keyword }, params, total) {
  const index = await loadCatalogIndex();
  if (keyword || params.priceFrom) {
    // A search can match on more than the name, and a price range is filtered by Ecwid, so look at what the
    // request itself returns.
    if (total <= 1500) {
      const matches = await callAll("/products", { ...params, responseFields: "total,count,items(id)" });
      const hidden = new Set(index.filter((p) => p.hidden).map((p) => p.id));
      return matches.filter((p) => hidden.has(p.id)).length;
    }
    const word = String(keyword || "").toLowerCase();
    return index.filter((p) => p.hidden && p.name.toLowerCase().includes(word)).length; // close estimate for huge lists
  }
  if (categoryIds?.length) {
    const wanted = new Set(categoryIds);
    return index.filter((p) => p.hidden && p.categoryIds.some((c) => wanted.has(c))).length;
  }
  return index.filter((p) => p.hidden).length;
}

// Returns { items, total, next, error }.
//   items  the products for this page, with hidden products already left out
//   total  how many products the whole list shows
//   next   where the following page starts (pass it back as `offset`); null when there is nothing more
//   error  true when Ecwid could not be reached, so pages can tell "the API failed" from "nothing matched"
// Because hidden products are skipped, a page may need more than one request to Ecwid to fill up.
// `audience` ("men", "women" or "unisex", see lib/fragrance-audience.js) keeps only the products for it. It is
// only used inside the fragrance category, which is small, so the whole list is read and filtered here.
// Price ranges offered as a filter on category pages. `key` is what goes in the address (?price=25-50).
export const PRICE_RANGES = [
  { key: "under-25", label: "Under $25", from: 0, to: 24.99 },
  { key: "25-50", label: "$25 to $50", from: 25, to: 49.99 },
  { key: "50-100", label: "$50 to $100", from: 50, to: 99.99 },
  { key: "100-250", label: "$100 to $250", from: 100, to: 249.99 },
  { key: "250-plus", label: "$250 and up", from: 250, to: null },
];
export const priceRange = (key) => PRICE_RANGES.find((r) => r.key === key) || null;

// `price` is a PRICE_RANGES key.
export async function getProducts({ categoryIds, keyword, sort, audience = "", price = "", offset = 0, limit = PAGE_SIZE } = {}) {
  if (!ecwidReady) return { items: [], total: 0, next: null, error: false }; // store not connected yet
  try {
    const hiddenIds = await getHiddenCategoryIds();
    const params = { ...LISTED };
    // `categories` takes a comma-separated list, so a parent category also shows its subcategories' products.
    if (categoryIds?.length) params.categories = categoryIds.join(",");
    if (keyword) params.keyword = keyword;
    if (sort && sort in SORTS) params.sortBy = sort;
    // Price ranges are filtered by Ecwid itself.
    const range = priceRange(price);
    if (range) {
      params.priceFrom = String(range.from);
      if (range.to != null) params.priceTo = String(range.to);
    }

    if (audience) {
      const matching = (await callAll("/products", params)).filter(
        (p) =>
          !shopHides(p, hiddenIds) &&
          audienceOf(p) === audience,
      );
      const items = await markNew(matching.slice(offset, offset + limit).map(toCard));
      const end = offset + items.length;
      return { items, total: matching.length, next: end < matching.length ? end : null, error: false };
    }

    const items = [];
    let at = offset, apiTotal = Infinity, next = null;
    for (let request = 0; request < 12 && at < apiTotal && next === null; request++) {
      const data = await call("/products", { ...params, offset: String(at), limit: String(MAX_LIMIT) });
      apiTotal = data.total || 0;
      const page = data.items || [];
      if (!page.length) break;
      for (let i = 0; i < page.length; i++) {
        if (shopHides(page[i], hiddenIds)) continue;
        items.push(toCard(page[i]));
        if (items.length === limit) { next = at + i + 1; break; }
      }
      if (next === null) at += page.length;
    }
    if (next === null && at < apiTotal) next = at; // stopped early on a very hidden-heavy list: carry on next time

    await markNew(items);
    const total = Math.max(items.length, apiTotal - (await hiddenInList({ categoryIds, keyword }, params, apiTotal)));
    // If everything that is left is hidden, there is no next page.
    if (next !== null && offset === 0 && items.length >= total) next = null;
    return { items, total, next: next !== null && next < apiTotal ? next : null, error: false };
  } catch {
    return { items: [], total: 0, next: null, error: true };
  }
}

// Every product ID the site shows, for the sitemap.
export async function getAllProductIds() {
  if (!ecwidReady) return [];
  try {
    return (await loadCatalogIndex()).filter((p) => !p.hidden).map((p) => p.id);
  } catch {
    return [];
  }
}

// Returns the product, or null when it does not exist. Other failures throw and are caught by app/shop/error.js.
export async function getProduct(id) {
  if (!/^\d+$/.test(String(id))) return null;
  if (!ecwidReady) return null;
  try {
    const p = await call(`/products/${id}`);
    if (p.enabled === false) return null;
    // A sold-out product is left out of the shop's lists (see LISTED above), but its own page stays up and
    // says it is sold out, with a "tell me when it is back" form, so links and search results still work.
    const { hiddenIds, shopHiddenIds, headyIds } = await loadCategoryData();
    // A heady piece has a page once it has a photo (pieces wait off the site until they are photographed).
    if (isHeady(p, headyIds)) return !isHiddenProduct(p, hiddenIds) && hasPhoto(p) ? p : null;
    // A hidden product's page behaves as if it did not exist.
    return shopHides(p, shopHiddenIds) ? null : p;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

// Related products: the ones picked in the Lightspeed admin first, then others from the same category.
export async function getRelated(p, limit = 4) {
  if (!ecwidReady) return [];
  try {
    // A heady piece suggests other heady pieces, by the same artist first, never main-shop products.
    const { headyIds } = await loadCategoryData();
    if (isHeady(p, headyIds)) {
      const { artists } = await getHeady();
      const mine = artists.find((a) => a.pieces.some((x) => x.id === p.id));
      const pool = [...(mine?.pieces || []), ...artists.filter((a) => a !== mine).flatMap((a) => a.pieces)];
      return pool.filter((x) => x.id !== p.id).slice(0, limit);
    }
    const hiddenIds = await getHiddenCategoryIds();
    const found = [];
    const add = (items) => {
      for (const item of items || []) {
        if (shopHides(item, hiddenIds)) continue;
        if (item.id !== p.id && !found.some((f) => f.id === item.id) && found.length < limit) found.push(toCard(item));
      }
    };
    const picked = p.relatedProducts?.productIds || [];
    if (picked.length) {
      add((await call("/products", { ...LISTED, productId: picked.slice(0, 20).join(",") })).items);
    }
    const related = p.relatedProducts?.relatedCategory;
    const categoryId = (related?.enabled && related.categoryId) || p.defaultCategoryId || p.categoryIds?.[0];
    if (found.length < limit && categoryId) {
      add((await call("/products", { ...LISTED, categories: String(categoryId), limit: "20" })).items);
    }
    return await markNew(found);
  } catch {
    return []; // related products are optional
  }
}

// Leaves sold-out variations off a product page. A variation ("combination" in Ecwid) that is out of stock
// is dropped, and so is any pick-one choice (size, colour, flavour...) that is no longer part of an in-stock
// variation, so customers only see what they can actually buy. Each option keeps its full list of choices
// as `allChoices`, because the photo gallery matches photos to choices by their original order.
// Products without variations, and products where every variation is sold out (the page then says
// "Out of stock" as before), are returned unchanged.
const PICK_ONE = ["SELECT", "RADIO", "SIZE"];
export function inStockOnly(options, combinations) {
  const keepAll = options.map((o) => ({ ...o, allChoices: o.choices.map((c) => c.text) }));
  if (!combinations.length) return { options: keepAll, combinations };
  const available = combinations.filter((c) => c.inStock !== false);
  if (!available.length) return { options: keepAll, combinations };

  const shown = keepAll.map((o) => {
    // Only choices that variations are built from can be judged; others (add-ons with a price modifier) stay.
    const inVariations = new Set(combinations.flatMap((c) => c.options.filter((x) => x.name === o.name).map((x) => x.value)));
    if (!PICK_ONE.includes(o.type) || !inVariations.size) return o;
    const sellable = new Set(available.flatMap((c) => c.options.filter((x) => x.name === o.name).map((x) => x.value)));
    const choices = o.choices.filter((c) => !inVariations.has(c.text) || sellable.has(c.text));
    // Keep the default choice when it is still on sale; otherwise start on the first choice left.
    const wasDefault = o.choices[o.defaultChoice]?.text;
    const at = choices.findIndex((c) => c.text === wasDefault);
    return { ...o, choices, defaultChoice: at >= 0 ? at : 0 };
  });
  return { options: shown, combinations: available };
}

// Photos hosted on this site for each option choice (see lib/flavour-photos.js), in the order of the choices.
// Looked up by product ID first, then by exact product name.
function choicePhotos(p) {
  const byChoice = flavourPhotos[p.id] || flavourPhotos[p.name];
  if (!byChoice) return [];
  const choices = (p.options || []).flatMap((o) => (o.choices || []).map((c) => c.text));
  return choices.filter((choice) => byChoice[choice]).map((choice) => ({ src: byChoice[choice], label: choice }));
}

// The product's photos with their labels (the alt text set in Lightspeed), e.g. a flavour name.
// The product page uses the labels to show the right photo when a customer picks a flavour.
// Choice photos hosted on this site are added after Lightspeed's, except for choices Lightspeed already has a photo for.
// Photos attached to a product's variations (each colour or design in Lightspeed can have its own picture), for
// in-stock variations only, so a sold variation's picture is never shown. Labelled with the variation's choices,
// e.g. "Rick Lab Coat and UV". Used only when the product has no photo of its own (see productPhotos).
function variationPhotos(p) {
  const seen = new Set();
  const photos = [];
  for (const c of p.combinations || []) {
    if (c.inStock === false) continue;
    const src = c.imageUrl || c.originalImageUrl || c.hdThumbnailUrl || c.thumbnailUrl || "";
    if (!src || seen.has(src)) continue;
    seen.add(src);
    photos.push({ src, thumb: c.hdThumbnailUrl || c.thumbnailUrl || src, label: (c.options || []).map((o) => o.value).filter(Boolean).join(", ") });
  }
  return photos;
}
const ownPhoto = (p) => Boolean(p.imageUrl || p.thumbnailUrl || p.media?.images?.length);

export function productPhotos(p) {
  const photos = (p.media?.images || [])
    .map((i) => ({
      src: i.image800pxUrl || i.imageOriginalUrl,
      label: (typeof i.alt === "string" ? i.alt : i.alt?.main) || "",
    }))
    .filter((photo) => photo.src);
  if (!photos.length && p.imageUrl) photos.push({ src: p.imageUrl, label: "" });
  // No photo of its own: the in-stock variations' photos instead (a piece photographed only on its variation).
  if (!photos.length) photos.push(...variationPhotos(p).map(({ src, label }) => ({ src, label })));
  const labelled = new Set(photos.map((photo) => photo.label.trim().toLowerCase()).filter(Boolean));
  photos.push(...choicePhotos(p).filter((photo) => !labelled.has(photo.label.toLowerCase())));
  return photos;
}

// Photo addresses for search engines and link previews, which need full URLs.
export function productImages(p) {
  const absolute = (src) => (src.startsWith("/") ? `${site.url}${src}` : src);
  return productPhotos(p).map((photo) => absolute(photo.src));
}

/* ---------- Filters and search help ---------- */

// The price-range filter choices for a category: [{ key, label, count }], only ranges that have products in it.
// Empty when it cannot be worked out. (There is no brand filter: most products have no Brand set in Lightspeed.)
export async function getPriceRanges(categoryIds) {
  if (!ecwidReady || !categoryIds?.length) return [];
  try {
    const hiddenIds = await getHiddenCategoryIds();
    const products = (await callAll("/products", { ...LISTED, categories: categoryIds.join(",") })).filter((p) => !shopHides(p, hiddenIds));
    return PRICE_RANGES.map((r) => ({
      key: r.key,
      label: r.label,
      count: products.filter((p) => priceOf(p) >= r.from && (r.to == null || priceOf(p) <= r.to)).length,
    })).filter((r) => r.count > 0);
  } catch {
    return []; // the filter is optional
  }
}

// How many single-letter edits turn one word into another (Levenshtein distance), giving up above `max`.
function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

const wordsOf = (text) => String(text || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length >= 3);

// Every word used in the shown products' names and the categories' names, with how often it appears.
const loadVocabulary = remember(async () => {
  const counts = new Map();
  const add = (text) => { for (const w of wordsOf(text)) counts.set(w, (counts.get(w) || 0) + 1); };
  for (const p of await loadCatalogIndex()) if (!p.hidden) add(p.name);
  for (const c of (await loadCategoryData()).visible) add(c.name);
  // The well-known scents fragrances are inspired by ("Lattafa Khamrah"), since search finds those too.
  for (const s of await getScents()) add(s.name);
  return counts;
}, 5 * 60_000);

// A corrected search for a misspelt one ("grnder" -> "grinder"), or "" when every word is already known or no
// close match is found. Words of 3 or 4 letters may be one letter off, longer words two.
export async function spellingFix(query) {
  if (!ecwidReady || !query) return "";
  try {
    const vocab = await loadVocabulary();
    let changed = false;
    const fixed = String(query).split(/\s+/).map((word) => {
      const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (w.length < 3 || vocab.has(w) || /\d/.test(w)) return word;
      // The start of a real word ("grind" for "grinder") is not a typo.
      for (const known of vocab.keys()) if (known.startsWith(w)) return word;
      const max = w.length <= 4 ? 1 : 2;
      let best = null, bestDistance = max + 1, bestCount = 0;
      for (const [candidate, count] of vocab) {
        const d = editDistance(w, candidate, max);
        if (d < bestDistance || (d === bestDistance && count > bestCount)) { best = candidate; bestDistance = d; bestCount = count; }
      }
      if (!best || bestDistance > max) return word;
      changed = true;
      return best;
    });
    return changed ? fixed.join(" ") : "";
  } catch {
    return "";
  }
}

// Categories whose name matches a search, allowing for a small typo ("bong" finds Bongs, "grnders" finds Grinders).
export function matchCategories(categories, query, limit = 4) {
  const words = wordsOf(query);
  if (!words.length) return [];
  const score = (c) => {
    const name = looseName(c.name);
    const nameWords = wordsOf(c.name);
    let total = 0;
    for (const w of words) {
      if (name.includes(w)) total += 3;
      else if (nameWords.some((n) => editDistance(w, n, 2) <= (w.length <= 4 ? 1 : 2) || editDistance(w, n.replace(/s$/, ""), 1) <= 1)) total += 2;
    }
    return total;
  };
  return categories
    .map((c) => ({ c, s: score(c) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || (b.c.count || 0) - (a.c.count || 0))
    .slice(0, limit)
    .map((x) => x.c);
}

/* ---------- Fragrances ---------- */

// Every in-stock fragrance the shop shows, as full Ecwid products, with the ID of the fragrance category
// (site.config.js audienceCategory). Empty when there is no such category.
async function loadFragrances() {
  const { visible, shopHiddenIds } = await loadCategoryData();
  const home = visible.find((c) => c.audienceFilters);
  if (!home) return { categoryId: null, products: [] };
  const ids = withDescendants(visible, home.id);
  const products = (await callAll("/products", { ...LISTED, categories: ids.join(",") })).filter((p) => !shopHides(p, shopHiddenIds));
  return { categoryId: home.id, products };
}

// The fragrances the shop's scents are inspired by, used as search words for typo correction:
// [{ name: "Dior Sauvage", count: 4 }], most imitated first, then A to Z.
export async function getScents() {
  if (!ecwidReady) return [];
  try {
    const counts = new Map();
    for (const p of (await loadFragrances()).products) {
      const name = inspiredBy(p.description);
      if (name) counts.set(name, (counts.get(name) || 0) + 1);
    }
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  } catch {
    return []; // the picker is optional
  }
}

// The home page's fragrance row: { categoryId, items }. Products listed by ID in site.config.js homeFragrances
// come first, in that order. The rest are picked automatically: one bottle per well-known scent (the 100ml one
// when there is one), starting with the scents the shop has the most versions of.
export async function getHomeFragrances(limit = 8) {
  if (!ecwidReady) return { categoryId: null, items: [] };
  try {
    const { categoryId, products } = await loadFragrances();
    const picked = [];
    const add = (p) => { if (p && !picked.includes(p) && picked.length < limit) picked.push(p); };
    for (const id of site.homeFragrances || []) add(products.find((p) => p.id === Number(id)));

    const byScent = new Map();
    for (const p of products) {
      const scent = inspiredBy(p.description);
      if (!scent || !hasPhoto(p)) continue;
      if (!byScent.has(scent)) byScent.set(scent, []);
      byScent.get(scent).push(p);
    }
    const scents = [...byScent.values()].sort((a, b) => b.length - a.length);
    const usedScents = new Set(picked.map((p) => inspiredBy(p.description)));
    for (const list of scents) {
      if (usedScents.has(inspiredBy(list[0].description))) continue;
      add(list.find((p) => sizeOf(p) === "100ml") || list[0]);
    }
    return { categoryId, items: await markNew(picked.map(toCard)) };
  } catch {
    return { categoryId: null, items: [] }; // the row is optional
  }
}

/* ---------- Heady Glass ---------- */
// Handmade pieces are shown only on the Heady Glass page, never in the main shop. A product is a heady piece when
//   - it is filed in the Lightspeed category named in site.config.js headyCategory (or one of its subcategories), or
//   - it costs at least headyMinPrice AND either its Brand is one of site.config.js headyBrands (e.g. "Heady") or
//     its name or Brand names one of the glass artists in site.config.js headyArtists (e.g. "Joe Peters Pink Glass").
//     Cheaper items stay in the main shop as they are now (pendants, terp pearls, grinders).
// Pieces are grouped by artist: by artist subcategory under Heady Glass when there is one, then by the artist found
// in the name or Brand, otherwise by the product's name (e.g. "Great White Glass").
// A piece appears only once it has a photo in Lightspeed, so pieces can be switched on before they are
// photographed and show up one by one.

const HEADY_BRANDS = new Set((site.headyBrands || []).map(looseName));
const brandOf = (p) => (p.attributes || []).find((a) => a.type === "BRAND" || looseName(a.name) === "brand")?.value || "";
const HEADY_MIN = Number(site.headyMinPrice) || 0;
const priceOf = (p) => Number(p.defaultDisplayedPrice ?? p.price) || 0;
// Text compared as whole words: lowercase letters and digits, everything else a single space, with a space at
// each end ("Joe Peters' Pink-Glass" -> " joe peters pink glass "), so "mook" never matches inside "smook".
const spaced = (text) => ` ${String(text || "").normalize("NFKD").toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
const HEADY_ARTISTS = (site.headyArtists || [])
  .map((a) => ({ name: a.name, match: [a.name, ...(a.match || [])].map(spaced).filter((m) => m.trim()) }))
  .filter((a) => a.name && a.match.length);
// The artist a product belongs to, from its name or its Brand (first artist in the list wins), or null.
function artistOf(p) {
  const name = spaced(p.name);
  const brand = spaced(brandOf(p));
  return HEADY_ARTISTS.find((a) => a.match.some((m) => name.includes(m) || brand === m)) || null;
}
// A heady piece found by Brand or artist name (not counting the heady categories), priced at headyMinPrice or more.
const isHeadyPiece = (p) =>
  priceOf(p) >= HEADY_MIN && ((HEADY_BRANDS.size > 0 && HEADY_BRANDS.has(looseName(brandOf(p)))) || Boolean(artistOf(p)));
// A photo of its own, or one on an in-stock variation (some pieces are photographed on their variation in Lightspeed).
const hasPhoto = (p) => ownPhoto(p) || variationPhotos(p).length > 0;
const inCategories = (p, ids) => ids.size > 0 && ((p.categoryIds || []).some((c) => ids.has(c)) || ids.has(p.defaultCategoryId));
const isHeady = (p, headyIds) => inCategories(p, headyIds) || isHeadyPiece(p);
// Whether the main shop leaves a product out: the usual hidden rules (with the heady categories counted as
// hidden by getHiddenCategoryIds), plus heady pieces recognised by their Brand or artist and price.
function shopHides(p, shopHiddenIds) {
  return isHiddenProduct(p, shopHiddenIds) || isHeadyPiece(p);
}
// A group name from a product name: trimmed, stray punctuation removed ("Great White Glass`" -> "Great White Glass").
const groupName = (name) => String(name || "").replace(/[`'"’]+$/g, "").replace(/\s+/g, " ").trim() || "More pieces";
// The group a piece outside the artist subcategories is listed under: its artist when known, else its own name.
const pieceGroup = (p) => artistOf(p)?.name || groupName(p.name);
// The web address part of an artist's own page, from their name: "Joe Peters" -> "joe-peters" (/heady-glass/joe-peters).
export const artistSlug = (name) =>
  String(name || "").normalize("NFKD").toLowerCase().replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "artist";

// Every heady piece in stock and not hidden by the usual rules, as full Ecwid products. Kept for a minute, as the
// Heady Glass pages, a piece's breadcrumb and its "more pieces" row all read it.
const loadHeadyProducts = remember(async () => {
  const { hiddenIds, headyIds } = await loadCategoryData();
  const byCategory = headyIds.size ? await callAll("/products", { ...LISTED, categories: [...headyIds].join(",") }) : [];
  const known = new Set(byCategory.map((p) => p.id));
  // Pieces found by Brand or artist name (no Heady Glass category yet), through the catalog index, then read in full.
  const brandIds = (await loadCatalogIndex()).filter((p) => p.headyPiece && !known.has(p.id)).map((p) => p.id);
  const byBrand = [];
  for (let i = 0; i < brandIds.length; i += MAX_LIMIT) {
    byBrand.push(...((await call("/products", { ...LISTED, productId: brandIds.slice(i, i + MAX_LIMIT).join(","), limit: String(MAX_LIMIT) })).items || []));
  }
  return [...byCategory, ...byBrand]
    .filter((p) => !isHiddenProduct(p, hiddenIds))
    .sort((a, b) => String(b.created || "").localeCompare(String(a.created || ""))); // newest first
});

// Returns { found, intro, artists, waiting, error }.
//   found    whether the page has anything to work from (a Heady Glass category or any Brand or artist piece)
//   intro    the Heady Glass category's description from Lightspeed (HTML), if any
//   artists  [{ key, slug, name, image, cover, description, isArtist, pieces, waiting }]: artist subcategories first,
//            in the order set in Lightspeed, then groups by artist name (or product name), A to Z. `slug` is the
//            artist's page address (/heady-glass/<slug>); `image` is the artist subcategory's own photo, if any;
//            `cover` is the photo for the artist's tile (that photo, else their newest piece's). `pieces` are product
//            cards (photographed pieces only); `waiting` counts in-stock pieces still without a photo.
//   waiting  every in-stock piece still waiting for its photo
export async function getHeady() {
  const empty = { found: false, intro: "", artists: [], waiting: 0, error: false };
  if (!ecwidReady) return empty;
  try {
    const { headyRootId, heady } = await loadCategoryData();
    const products = await loadHeadyProducts();
    if (!headyRootId && !products.length) return empty;

    const claimed = new Set();
    const slugs = new Set();
    // Each artist's page address, kept unique ("smith", then "smith-2") in case two names reduce to the same one.
    const uniqueSlug = (name) => {
      const base = artistSlug(name);
      let slug = base;
      for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
      slugs.add(slug);
      return slug;
    };
    const group = (key, name, list, extra = {}) => {
      const pieces = list.filter(hasPhoto).map(toCard);
      const image = extra.image || "";
      return {
        key,
        slug: uniqueSlug(name),
        name,
        description: "",
        isArtist: false,
        ...extra,
        image,
        cover: image || pieces[0]?.image || "",
        pieces,
        waiting: list.filter((p) => !hasPhoto(p)).length,
      };
    };

    // 1. Artist subcategories (any deeper subcategories count toward their artist)
    const fromCategories = headyRootId
      ? childrenOf(heady, headyRootId).map((a) => {
          const ids = new Set(withDescendants(heady, a.id));
          const theirs = products.filter((p) => !claimed.has(p.id) && (p.categoryIds || []).some((c) => ids.has(c)));
          theirs.forEach((p) => claimed.add(p.id));
          return group(`c${a.id}`, a.name, theirs, { image: a.image, description: a.description, isArtist: true });
        })
      : [];

    // 2. Everything else, grouped by the artist in its name or Brand, or else by its own name
    const byName = new Map();
    for (const p of products) {
      if (claimed.has(p.id)) continue;
      const name = pieceGroup(p);
      const k = looseName(name);
      if (!byName.has(k)) byName.set(k, { name, list: [] });
      byName.get(k).list.push(p);
    }
    const fromNames = [...byName.entries()]
      .map(([k, g]) => group(`n-${k}`, g.name, g.list))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      found: true,
      intro: heady.find((c) => c.id === headyRootId)?.description || "",
      artists: [...fromCategories, ...fromNames],
      waiting: products.filter((p) => !hasPhoto(p)).length,
      error: false,
    };
  } catch {
    return { ...empty, found: true, error: true };
  }
}

// One artist's page: { artist, error }. `artist` is the entry from getHeady (see above) whose slug matches, or null
// when there is no such artist, or when the artist has nothing to show (no photographed pieces and no Lightspeed
// subcategory of their own), so a page is never shown empty.
export async function getHeadyArtist(slug) {
  const { artists, error } = await getHeady();
  const artist = artists.find((a) => a.slug === slug) || null;
  return { artist: artist && (artist.pieces.length || artist.isArtist) ? artist : null, error };
}

// Breadcrumb for a heady piece's page: [{ name, href }] for Heady Glass and its artist's page, or null for other products.
export async function getHeadyTrail(p) {
  if (!ecwidReady) return null;
  try {
    const { headyIds } = await loadCategoryData();
    if (!isHeady(p, headyIds)) return null;
    const trail = [{ name: "Heady Glass", href: "/heady-glass" }];
    // The artist whose page lists this piece (product pages exist only for photographed pieces, so it is listed).
    const { artists } = await getHeady();
    const artist = artists.find((a) => a.pieces.some((x) => x.id === p.id));
    if (artist) trail.push({ name: artist.name, href: `/heady-glass/${artist.slug}` });
    return trail;
  } catch {
    return null;
  }
}
