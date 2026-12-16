import Link from "next/link";
import site from "../../site.config";
import { getCategories, getProducts, getScents, pathTo, withDescendants, SORTS, ecwidReady } from "../../lib/ecwid";
import ProductGrid from "../../components/ProductGrid";
import PageHero from "../../components/PageHero";
import CategoryNav from "../../components/CategoryNav";
import ScentPicker from "../../components/ScentPicker";
import { AUDIENCES, audienceKey } from "../../lib/fragrance-audience";

export async function generateMetadata({ searchParams }) {
  const { q, scent } = await searchParams;
  return {
    title: "Shop",
    description: "Shop glass pipes, bongs, dab rigs, grinders, rolling papers, vapes and disposable vapes.",
    alternates: { canonical: "/shop" },
    robots: q || scent ? { index: false } : undefined,
  };
}

export default async function Shop({ searchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const sort = params.sort in SORTS ? params.sort : "";

  const categories = await getCategories();
  const path = pathTo(categories, Number(params.category) || 0); // empty when no (or an unknown) category
  const active = path.at(-1);
  // Men / Women / Unisex filters and "Find your scent", only inside the category marked for them
  // (site.config.js audienceCategory).
  const audienceHome = path.find((c) => c.audienceFilters);
  const audience = audienceHome ? audienceKey(params.for) : "";
  const scent = audienceHome && typeof params.scent === "string" ? params.scent.slice(0, 100) : "";
  const [{ items, total, next, error }, scents] = await Promise.all([
    getProducts({
      categoryIds: active ? withDescendants(categories, active.id) : undefined,
      keyword: q,
      sort,
      audience,
      scent,
    }),
    audienceHome ? getScents() : [],
  ]);

  // Query string that keeps the current filter, for chip links and for "Load more".
  // `forWho` and `scentName` are only kept while staying inside the category that has those filters.
  const query = (categoryId, forWho = audience, scentName = scent) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    const inFilters = audienceHome && categoryId === active?.id;
    if (forWho && inFilters) qs.set("for", forWho);
    if (scentName && inFilters) qs.set("scent", scentName);
    if (q) qs.set("q", q);
    if (sort) qs.set("sort", sort);
    return qs.toString();
  };
  const href = (categoryId, forWho, scentName) => {
    const qs = query(categoryId, forWho, scentName);
    return `/shop${qs ? `?${qs}` : ""}`;
  };
  // The same filter with the search words dropped (keeps the category and sort), for "Clear search".
  const withoutSearch = (categoryId) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    if (sort) qs.set("sort", sort);
    return `/shop${qs.toString() ? `?${qs}` : ""}`;
  };

  const audienceLabel = AUDIENCES.find((a) => a.key === audience)?.label || "";
  const audienceTitle = audienceLabel ? `${active?.name} for ${audienceLabel === "Unisex" ? "everyone" : audienceLabel.toLowerCase()}` : "";
  const title = scent ? `Inspired by ${scent}` : active ? audienceTitle || active.name : "Shop";
  const eyebrow = scent || audienceLabel ? active.name : active ? "Shop" : "All products";

  return (
    <>
    <PageHero eyebrow={eyebrow} title={title}>
      {!error && <p>{total} {total === 1 ? "product" : "products"}{q ? ` matching "${q}"` : ""}{scent && audienceLabel ? ` for ${audienceLabel.toLowerCase()}` : ""}</p>}
    </PageHero>
    <section className={`wrap section${categories.length ? " shop-layout" : ""}`}>
      <CategoryNav categories={categories} path={path} audience={audience} total={q || error || scent ? undefined : total} counts={!q} href={(id, forWho) => href(id, forWho, forWho ? scent : "")} />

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
            <input
              id="q" type="search" name="q" defaultValue={q}
              placeholder={audienceHome ? "Try a name, or \u201cSauvage\u201d" : "Search products"}
            />
          </div>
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

        {(q || scent) && (
          // A search or scent stays on while customers click around, so it is shown plainly with a one-click clear.
          <div className="search-tag" role="status">
            <span>
              {q ? <>Searching for <strong>&ldquo;{q}&rdquo;</strong></> : <>Showing scents inspired by <strong>{scent}</strong></>}
              {q && scent ? <> inspired by <strong>{scent}</strong></> : null}
              {active && !scent ? <> in {active.name}</> : null}
            </span>
            <Link
              className="search-tag-clear"
              href={scent ? href(active.id, audience, "") : withoutSearch(active?.id)}
              aria-label={scent ? `Show all scents, not only ones inspired by ${scent}` : `Clear the search for ${q}`}
            >
              <span aria-hidden="true">&times;</span> {scent ? "All scents" : "Clear search"}
            </Link>
          </div>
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
              <p>Nothing matches &ldquo;{q}&rdquo; in {active.name}{scent ? ` inspired by ${scent}` : ""}.</p>
            ) : q ? (
              <p>Nothing matches &ldquo;{q}&rdquo;. Try fewer or different words.</p>
            ) : scent ? (
              <p>No scents inspired by {scent}{audienceLabel ? ` for ${audienceLabel.toLowerCase()}` : ""} right now.</p>
            ) : (
              <p>No products here right now.</p>
            )}
            <div className="notice-actions">
              {q && active && <Link className="btn small" href={`/shop?q=${encodeURIComponent(q)}${sort ? `&sort=${sort}` : ""}`}>Search all categories</Link>}
              {q && <Link className="btn small ghost" href={withoutSearch(active?.id)}>{active ? `Show all ${active.name}` : "Clear search"}</Link>}
              {!q && scent && <Link className="btn small ghost" href={href(active.id, "", "")}>See all scents</Link>}
              {!q && !scent && <Link className="btn small ghost" href="/shop">See all products</Link>}
            </div>
          </div>
        ) : (
          // The key resets the grid's "Load more" state whenever the filter changes.
          <ProductGrid key={query(active?.id)} initial={items} total={total} next={next} query={query(active?.id)} />
        )}
      </div>
    </section>
    </>
  );
}
