import Link from "next/link";
import site from "../../site.config";
import {
  getCategories, getProducts, getScents, getFacets, spellingFix, matchCategories,
  pathTo, withDescendants, priceRange, SORTS, ecwidReady,
} from "../../lib/ecwid";
import ProductGrid from "../../components/ProductGrid";
import PageHero from "../../components/PageHero";
import CategoryNav from "../../components/CategoryNav";
import ScentPicker from "../../components/ScentPicker";
import SearchBox from "../../components/SearchBox";
import RecentlyViewed from "../../components/RecentlyViewed";
import { AUDIENCES, audienceKey } from "../../lib/fragrance-audience";
import { breadcrumbLd, ldJson } from "../../lib/structured";

const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const clip = (text, max = 160) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…`);
const town = site.city.split(",")[0];
const text = (value) => (typeof value === "string" ? value.slice(0, 100) : "");

// Each category page gets its own title, description and address in search engines, e.g. "Bongs in Edmonton".
// Searches and filtered views (scent, brand, price, sort, Men / Women) are kept out of search results, and point
// to their plain category page as the one to list.
export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const categories = await getCategories();
  const active = pathTo(categories, Number(params.category) || 0).at(-1);
  const filtered = Boolean(params.q || params.scent || params.sort || params.brand || params.price || params.for);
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
  // Men / Women / Unisex filters and "Find your scent", only inside the category marked for them
  // (site.config.js audienceCategory).
  const audienceHome = path.find((c) => c.audienceFilters);
  const audience = audienceHome ? audienceKey(params.for) : "";
  const scent = audienceHome ? text(params.scent) : "";
  // Brand and price range: filters offered on category pages (lib/ecwid.js getFacets lists the choices).
  const brand = active ? text(params.brand) : "";
  const price = priceRange(params.price)?.key || "";

  const [{ items, total, next, error }, scents, facets] = await Promise.all([
    getProducts({ categoryIds, keyword: q, sort, audience, scent, brand, price }),
    audienceHome ? getScents() : [],
    active ? getFacets(categoryIds) : { brands: [], prices: [] },
  ]);
  // A search with no results: try the words with typos fixed ("Did you mean …?").
  const suggestion = q && !error && items.length === 0 ? await spellingFix(q) : "";
  // Categories whose names match the search, offered as shortcuts above the results.
  const categoryMatches = q && !active ? matchCategories(categories, suggestion || q, 4) : [];

  // Query string that keeps the current filter, for chip links and for "Load more". Who it is for, scent, brand
  // and price are only kept while staying in the same category; the search words and sort always stay.
  const query = (categoryId, forWho = audience, scentName = scent) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    const same = Boolean(categoryId) && categoryId === active?.id;
    if (forWho && same && audienceHome) qs.set("for", forWho);
    if (scentName && same && audienceHome) qs.set("scent", scentName);
    if (brand && same) qs.set("brand", brand);
    if (price && (same || !categoryId)) qs.set("price", price);
    if (q) qs.set("q", q);
    if (sort) qs.set("sort", sort);
    return qs.toString();
  };
  const href = (categoryId, forWho, scentName) => {
    const qs = query(categoryId, forWho, scentName);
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
  // The current category and sort without the brand and price filters.
  const withoutFilters = () => {
    const qs = new URLSearchParams(query(active?.id));
    qs.delete("brand");
    qs.delete("price");
    return `/shop${qs.toString() ? `?${qs}` : ""}`;
  };

  const audienceLabel = AUDIENCES.find((a) => a.key === audience)?.label || "";
  const audienceTitle = audienceLabel ? `${active?.name} for ${audienceLabel === "Unisex" ? "everyone" : audienceLabel.toLowerCase()}` : "";
  const title = scent ? `Inspired by ${scent}` : active ? audienceTitle || active.name : "Shop";
  const eyebrow = scent || audienceLabel ? active.name : active ? "Shop" : "All products";
  const priceLabel = price ? priceRange(price).label : "";
  const filterNote = [brand, priceLabel].filter(Boolean).join(", ");
  // The category's description from Lightspeed, shown under its title on the unfiltered category page.
  const intro = active && !q && !scent && !audience && !filterNote ? String(active.description || "").trim() : "";

  // Brand choices: the ones in this category, plus the current one if it has since run out.
  const brands = facets.brands.length >= 2 || brand
    ? [...facets.brands, ...(brand && !facets.brands.some((b) => b.name === brand) ? [{ name: brand, count: 0 }] : [])]
    : [];
  const prices = facets.prices.length >= 2 || price ? facets.prices : [];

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
          {scent && audienceLabel ? ` for ${audienceLabel.toLowerCase()}` : ""}
          {filterNote ? ` (${filterNote})` : ""}
        </p>
      )}
    </PageHero>
    <section className={`wrap section${categories.length ? " shop-layout" : ""}`}>
      <CategoryNav
        categories={categories} path={path} audience={audience}
        total={q || error || scent || filterNote ? undefined : total} counts={!q}
        href={(id, forWho) => href(id, forWho, forWho ? scent : "")}
      />

      <div className="shop-main">
        {audienceHome && (
          <ScentPicker
            scents={scents}
            current={scent}
            href={(name) => href(active.id, audience, name)}
            hidden={{ category: active.id, for: audience, sort }}
          />
        )}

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
          {brands.length > 0 && (
            <div className="field">
              <label htmlFor="brand">Brand</label>
              <select id="brand" name="brand" defaultValue={brand}>
                <option value="">All brands</option>
                {brands.map((b) => (
                  <option key={b.name} value={b.name}>{b.name}{b.count ? ` (${b.count})` : ""}</option>
                ))}
              </select>
            </div>
          )}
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

        {(q || scent || filterNote) && (
          // Searches and filters stay on while customers click around, so they are shown plainly, each with a
          // one-click clear.
          <div className="search-tag" role="status">
            <span>
              {q ? <>Searching for <strong>&ldquo;{q}&rdquo;</strong></> : scent ? <>Showing scents inspired by <strong>{scent}</strong></> : <>Showing</>}
              {q && scent ? <> inspired by <strong>{scent}</strong></> : null}
              {filterNote ? <> <strong>{filterNote}</strong></> : null}
              {active && !scent ? <> in {active.name}</> : null}
            </span>
            <span className="search-tag-actions">
              {q && (
                <Link className="search-tag-clear" href={withoutSearch(active?.id)} aria-label={`Clear the search for ${q}`}>
                  <span aria-hidden="true">&times;</span> Clear search
                </Link>
              )}
              {!q && scent && (
                <Link className="search-tag-clear" href={href(active.id, audience, "")} aria-label={`Show all scents, not only ones inspired by ${scent}`}>
                  <span aria-hidden="true">&times;</span> All scents
                </Link>
              )}
              {filterNote && (
                <Link className="search-tag-clear" href={withoutFilters()} aria-label="Clear the brand and price filters">
                  <span aria-hidden="true">&times;</span> Clear filters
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
              <p>Nothing matches &ldquo;{q}&rdquo; in {active.name}{scent ? ` inspired by ${scent}` : ""}{filterNote ? ` (${filterNote})` : ""}.</p>
            ) : q ? (
              <p>Nothing matches &ldquo;{q}&rdquo;{filterNote ? ` (${filterNote})` : ""}. Try fewer or different words.</p>
            ) : scent ? (
              <p>No scents inspired by {scent}{audienceLabel ? ` for ${audienceLabel.toLowerCase()}` : ""} right now.</p>
            ) : filterNote ? (
              <p>Nothing in {active?.name || "the shop"} matches {filterNote} right now.</p>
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
              {!q && scent && <Link className="btn small ghost" href={href(active.id, "", "")}>See all scents</Link>}
              {!q && !scent && filterNote && <Link className="btn small ghost" href={withoutFilters()}>Clear filters</Link>}
              {!q && !scent && !filterNote && <Link className="btn small ghost" href="/shop">See all products</Link>}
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
