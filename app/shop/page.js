import Link from "next/link";
import site from "../../site.config";
import {
  getCategories, getProducts, getPriceRanges, spellingFix, matchCategories,
  pathTo, withDescendants, priceRange, SORTS, ecwidReady,
} from "../../lib/ecwid";
import ProductGrid from "../../components/ProductGrid";
import PageHero from "../../components/PageHero";
import CategoryNav from "../../components/CategoryNav";
import SearchBox from "../../components/SearchBox";
import RecentlyViewed from "../../components/RecentlyViewed";
import { AUDIENCES, audienceKey } from "../../lib/fragrance-audience";
import { breadcrumbLd, ldJson } from "../../lib/structured";

const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const clip = (text, max = 160) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);
const town = site.city.split(",")[0];
const text = (value) => (typeof value === "string" ? value.slice(0, 100) : "");

// Each category page gets its own title, description and address in search engines, e.g. "Bongs in Edmonton".
// Searches and filtered views (price, sort, Men / Women) are kept out of search results, and point to their
// plain category page as the one to list.
export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const categories = await getCategories();
  const active = pathTo(categories, Number(params.category) || 0).at(-1);
  const filtered = Boolean(params.q || params.sort || params.price || params.for);
  const robots = filtered ? { index: false, follow: true } : undefined;

  if (!active) {
    return {
      title: "Shop",
      description: `Shop glass bongs, dab rigs, grinders, dry herb vaporizers, nicotine vapes and fragrances at ${site.name} in ${town}. Ships across Canada or pick up in store.`,
      alternates: { canonical: "/shop" },
      robots,
    };
  }
  const intro = plain(active.description);
  const count = active.count ? `${active.count} ` : "";
  return {
    title: `${active.name} in ${town}`,
    description: clip(
      intro.length >= 70
        ? intro
        : `Shop ${count}${active.name.toLowerCase()} at ${site.name} in ${site.city}. Ships across Canada or pick up in store.`,
    ),
    alternates: { canonical: `/shop?category=${active.id}` },
    openGraph: active.image ? { images: [active.image] } : undefined,
    robots,
  };
}

export default async function Shop({ searchParams }) {
  const params = await searchParams;
  const q = text(params.q);
  const sort = params.sort in SORTS ? params.sort : "";

  const categories = await getCategories();
  const path = pathTo(categories, Number(params.category) || 0); // empty when no (or an unknown) category
  const active = path.at(-1);
  const categoryIds = active ? withDescendants(categories, active.id) : undefined;
  // Men / Women / Unisex filters, only inside the category marked for them (site.config.js audienceCategory).
  const audienceHome = path.find((c) => c.audienceFilters);
  const audience = audienceHome ? audienceKey(params.for) : "";
  // Price range: a filter offered on category pages (lib/ecwid.js getPriceRanges lists the choices).
  const price = priceRange(params.price)?.key || "";

  const [{ items, total, next, error }, priceRanges] = await Promise.all([
    getProducts({ categoryIds, keyword: q, sort, audience, price }),
    active ? getPriceRanges(categoryIds) : [],
  ]);
  // A search with no results: try the words with typos fixed ("Did you mean …?").
  const suggestion = q && !error && items.length === 0 ? await spellingFix(q) : "";
  // Categories whose names match the search, offered as shortcuts above the results.
  const categoryMatches = q && !active ? matchCategories(categories, suggestion || q, 4) : [];

  // Query string that keeps the current filter, for chip links and for "Load more". Who it is for and the price
  // are only kept while staying in the same category; the search words and sort always stay.
  const query = (categoryId, forWho = audience) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    const same = Boolean(categoryId) && categoryId === active?.id;
    if (forWho && same && audienceHome) qs.set("for", forWho);
    if (price && (same || !categoryId)) qs.set("price", price);
    if (q) qs.set("q", q);
    if (sort) qs.set("sort", sort);
    return qs.toString();
  };
  const href = (categoryId, forWho) => {
    const qs = query(categoryId, forWho);
    return `/shop${qs ? `?${qs}` : ""}`;
  };
  // The same view with the search words dropped (keeps the category and sort), for "Clear search".
  const withoutSearch = (categoryId) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    if (sort) qs.set("sort", sort);
    return `/shop${qs.toString() ? `?${qs}` : ""}`;
  };
  // The current view with different search words (for "Did you mean").
  const searchFor = (words) => {
    const qs = new URLSearchParams(query(active?.id));
    qs.set("q", words);
    return `/shop?${qs}`;
  };
  // The current category and sort without the price filter.
  const withoutPrice = () => {
    const qs = new URLSearchParams(query(active?.id));
    qs.delete("price");
    return `/shop${qs.toString() ? `?${qs}` : ""}`;
  };

  const audienceLabel = AUDIENCES.find((a) => a.key === audience)?.label || "";
  const audienceTitle = audienceLabel ? `${active?.name} for ${audienceLabel === "Unisex" ? "everyone" : audienceLabel.toLowerCase()}` : "";
  const title = active ? audienceTitle || active.name : "Shop";
  const eyebrow = audienceLabel ? active.name : active ? "Shop" : "All products";
  const priceLabel = price ? priceRange(price).label : "";
  // The category's description from Lightspeed, shown under its title on the unfiltered category page.
  const intro = active && !q && !audience && !price ? String(active.description || "").trim() : "";
  const prices = priceRanges.length >= 2 || price ? priceRanges : [];

  return (
    <>
    {active && (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson(breadcrumbLd(
            [{ name: "Shop", href: "/shop" }, ...path.slice(0, -1).map((c) => ({ name: c.name, href: `/shop?category=${c.id}` }))],
            active.name,
            `/shop?category=${active.id}`,
          )),
        }}
      />
    )}
    <PageHero eyebrow={eyebrow} title={title}>
      {/* Category descriptions come from your own Lightspeed admin, so they are trusted content. */}
      {intro && <div className="category-intro" dangerouslySetInnerHTML={{ __html: intro }} />}
      {!error && (
        <p>
          {total} {total === 1 ? "product" : "products"}{q ? ` matching "${q}"` : ""}
          {priceLabel ? ` (${priceLabel})` : ""}
        </p>
      )}
    </PageHero>
    <section className={`wrap section${categories.length ? " shop-layout" : ""}`}>
      <CategoryNav
        categories={categories} path={path} audience={audience}
        total={q || error || price ? undefined : total} counts={!q}
        href={(id, forWho) => href(id, forWho)}
      />

      <div className="shop-main">
        <form action="/shop" className="search" role="search">
          {active && <input type="hidden" name="category" value={active.id} />}
          {audience && <input type="hidden" name="for" value={audience} />}
          <div className="field grow">
            <label htmlFor="q">Search</label>
            {/* Suggestions while typing; underneath it is a normal search field (components/SearchBox.js). */}
            <SearchBox
              key={q} id="q" name="q" defaultValue={q}
              placeholder={audienceHome ? "Try a name, or “Sauvage”" : "Search products"}
            />
          </div>
          {prices.length > 0 && (
            <div className="field">
              <label htmlFor="price">Price</label>
              <select id="price" name="price" defaultValue={price}>
                <option value="">Any price</option>
                {prices.map((r) => <option key={r.key} value={r.key}>{r.label} ({r.count})</option>)}
              </select>
            </div>
          )}
          <div className="field">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" name="sort" defaultValue={sort}>
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <button className="btn" type="submit">Apply</button>
        </form>

        {(q || price) && (
          // A search or price filter stays on while customers click around, so it is shown plainly, each with a
          // one-click clear.
          <div className="search-tag" role="status">
            <span>
              {q ? <>Searching for <strong>&ldquo;{q}&rdquo;</strong></> : <>Showing</>}
              {priceLabel ? <> <strong>{priceLabel}</strong></> : null}
              {active ? <> in {active.name}</> : null}
            </span>
            <span className="search-tag-actions">
              {q && (
                <Link className="search-tag-clear" href={withoutSearch(active?.id)} aria-label={`Clear the search for ${q}`}>
                  <span aria-hidden="true">&times;</span> Clear search
                </Link>
              )}
              {price && (
                <Link className="search-tag-clear" href={withoutPrice()} aria-label="Clear the price filter">
                  <span aria-hidden="true">&times;</span> Clear price
                </Link>
              )}
            </span>
          </div>
        )}

        {categoryMatches.length > 0 && (
          <nav className="search-cats" aria-label="Matching categories">
            <span className="search-cats-label">Categories</span>
            {categoryMatches.map((c) => (
              <Link key={c.id} className="search-cat" href={`/shop?category=${c.id}`}>
                {c.name}{c.count ? <small>{c.count}</small> : null}
              </Link>
            ))}
          </nav>
        )}

        {!ecwidReady ? (
          <div className="notice">
            <p>The shop is not connected to Lightspeed yet. Set the store ID and public token to show products.</p>
          </div>
        ) : error ? (
          <div className="notice" role="alert">
            <h2>We could not load the shop</h2>
            <p>Our product catalog is not responding right now. Please try again in a moment, or call the store at {site.phone}.</p>
            <a className="btn small" href={href(active?.id)}>Try again</a>
          </div>
        ) : items.length === 0 ? (
          <div className="notice">
            {q && active ? (
              <p>Nothing matches &ldquo;{q}&rdquo; in {active.name}{priceLabel ? ` (${priceLabel})` : ""}.</p>
            ) : q ? (
              <p>Nothing matches &ldquo;{q}&rdquo;{priceLabel ? ` (${priceLabel})` : ""}. Try fewer or different words.</p>
            ) : price ? (
              <p>Nothing in {active?.name || "the shop"} is {priceLabel.toLowerCase()} right now.</p>
            ) : (
              <p>No products here right now.</p>
            )}
            {suggestion && (
              <p className="did-you-mean">
                Did you mean <Link href={searchFor(suggestion)}><strong>{suggestion}</strong></Link>?
              </p>
            )}
            <div className="notice-actions">
              {q && active && <Link className="btn small" href={`/shop?q=${encodeURIComponent(q)}${sort ? `&sort=${sort}` : ""}`}>Search all categories</Link>}
              {q && <Link className="btn small ghost" href={withoutSearch(active?.id)}>{active ? `Show all ${active.name}` : "Clear search"}</Link>}
              {!q && price && <Link className="btn small ghost" href={withoutPrice()}>Clear price filter</Link>}
              {!q && !price && <Link className="btn small ghost" href="/shop">See all products</Link>}
            </div>
          </div>
        ) : (
          // The key resets the grid's "Load more" state whenever the filter changes.
          <ProductGrid key={query(active?.id)} initial={items} total={total} next={next} query={query(active?.id)} />
        )}

        {/* Products this visitor looked at recently (kept in their own browser), for getting back to them. */}
        <RecentlyViewed limit={4} />
      </div>
    </section>
    </>
  );
}
