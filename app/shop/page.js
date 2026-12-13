import Link from "next/link";
import site from "../../site.config";
import { getCategories, getProducts, childrenOf, pathTo, withDescendants, SORTS, ecwidReady } from "../../lib/ecwid";
import ProductGrid from "../../components/ProductGrid";
import PageHero from "../../components/PageHero";
import ChipScroll from "../../components/ChipScroll";
import { AUDIENCES, audienceKey } from "../../lib/fragrance-audience";

export async function generateMetadata({ searchParams }) {
  const { q } = await searchParams;
  return {
    title: "Shop",
    description: "Shop glass pipes, bongs, dab rigs, grinders, rolling papers, vapes and disposable vapes.",
    alternates: { canonical: "/shop" },
    robots: q ? { index: false } : undefined,
  };
}

export default async function Shop({ searchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const sort = params.sort in SORTS ? params.sort : "";

  const categories = await getCategories();
  const path = pathTo(categories, Number(params.category) || 0); // empty when no (or an unknown) category
  const active = path.at(-1);
  // Men / Women / Unisex filters, only inside the category marked for them (site.config.js audienceCategory).
  const audienceHome = path.find((c) => c.audienceFilters);
  const audience = audienceHome ? audienceKey(params.for) : "";
  const { items, total, next, error } = await getProducts({
    categoryIds: active ? withDescendants(categories, active.id) : undefined,
    keyword: q,
    sort,
    audience,
  });

  // Query string that keeps the current filter, for chip links and for "Load more".
  // `forWho` is only kept while staying inside the category that has the Men / Women / Unisex filters.
  const query = (categoryId, forWho = audience) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    if (forWho && audienceHome && categoryId === active?.id) qs.set("for", forWho);
    if (q) qs.set("q", q);
    if (sort) qs.set("sort", sort);
    return qs.toString();
  };
  const href = (categoryId, forWho) => `/shop${query(categoryId, forWho) ? `?${query(categoryId, forWho)}` : ""}`;
  // The same filter with the search words dropped (keeps the category and sort), for "Clear search".
  const withoutSearch = (categoryId) => {
    const qs = new URLSearchParams();
    if (categoryId) qs.set("category", categoryId);
    if (sort) qs.set("sort", sort);
    return `/shop${qs.toString() ? `?${qs}` : ""}`;
  };

  // One row of top-level chips, then one row of subcategories for each level of the chosen path.
  const rows = [{ parent: null, list: childrenOf(categories, 0) }];
  for (const c of path) {
    const list = childrenOf(categories, c.id);
    if (list.length) rows.push({ parent: c, list });
  }
  const audienceLabel = AUDIENCES.find((a) => a.key === audience)?.label || "";

  return (
    <>
    <PageHero eyebrow={active ? (audienceLabel ? active.name : "Shop") : "All products"} title={active ? (audienceLabel ? `${active.name} for ${audienceLabel === "Unisex" ? "everyone" : audienceLabel.toLowerCase()}` : active.name) : "Shop"}>
      {!error && <p>{total} {total === 1 ? "product" : "products"}{q ? ` matching "${q}"` : ""}</p>}
    </PageHero>
    <section className="wrap section">

      <form action="/shop" className="search" role="search">
        {active && <input type="hidden" name="category" value={active.id} />}
        <div className="field grow">
          <label htmlFor="q">Search</label>
          <input id="q" type="search" name="q" defaultValue={q} placeholder="Search products" />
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

      {q && (
        // A search stays on while customers click through categories, so it is shown plainly with a one-click clear.
        <div className="search-tag" role="status">
          <span>
            Searching for <strong>&ldquo;{q}&rdquo;</strong>
            {active ? <> in {active.name}</> : null}
          </span>
          <Link className="search-tag-clear" href={withoutSearch(active?.id)} aria-label={`Clear the search for ${q}`}>
            <span aria-hidden="true">&times;</span> Clear search
          </Link>
        </div>
      )}

      {rows[0].list.length > 0 && (
        <nav aria-label="Product categories" className="chip-rows">
          {rows.map(({ parent, list }) => {
            const allOn = active?.id === parent?.id;
            return (
              <div className={parent ? "chip-row sub" : "chip-row"} key={parent?.id || 0}>
                <span className="chip-label">
                  {parent ? (
                    <>
                      <span className="chip-label-in">In</span> {parent.name}
                    </>
                  ) : (
                    "Categories"
                  )}
                </span>
                <div className="chips">
                  <Link href={href(parent?.id)} className={allOn ? "chip on" : "chip"} aria-current={allOn ? "true" : undefined}>
                    {parent ? "All" : "All products"}
                  </Link>
                  {list.map((c) => {
                    const on = path.some((p) => p.id === c.id);
                    const opens = on && childrenOf(categories, c.id).length > 0; // its subcategories show below
                    return (
                      <Link
                        key={c.id}
                        href={href(c.id)}
                        className={`chip${on ? " on" : ""}${opens ? " opens" : ""}`}
                        aria-current={on ? "true" : undefined}
                      >
                        {c.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {audienceHome && active?.id === audienceHome.id && (
            // Men / Women / Unisex: filters built on this site, styled like a subcategory row.
            <div className="chip-row sub">
              <span className="chip-label">
                <span className="chip-label-in">In</span> {audienceHome.name}
              </span>
              <div className="chips">
                <Link href={href(active.id, "")} className={!audience ? "chip on" : "chip"} aria-current={!audience ? "true" : undefined}>
                  All
                </Link>
                {AUDIENCES.map((a) => (
                  <Link
                    key={a.key}
                    href={href(active.id, a.key)}
                    className={audience === a.key ? "chip on" : "chip"}
                    aria-current={audience === a.key ? "true" : undefined}
                  >
                    {a.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <ChipScroll watch={`${active?.id || 0}-${audience}`} />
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
            <p>Nothing matches &ldquo;{q}&rdquo; in {active.name}.</p>
          ) : q ? (
            <p>Nothing matches &ldquo;{q}&rdquo;. Try fewer or different words.</p>
          ) : (
            <p>No products here right now.</p>
          )}
          <div className="notice-actions">
            {q && active && <Link className="btn small" href={`/shop?q=${encodeURIComponent(q)}${sort ? `&sort=${sort}` : ""}`}>Search all categories</Link>}
            {q && <Link className="btn small ghost" href={withoutSearch(active?.id)}>{active ? `Show all ${active.name}` : "Clear search"}</Link>}
            {!q && <Link className="btn small ghost" href="/shop">See all products</Link>}
          </div>
        </div>
      ) : (
        // The key resets the grid's "Load more" state whenever the filter changes.
        <ProductGrid key={query(active?.id)} initial={items} total={total} next={next} query={query(active?.id)} />
      )}
    </section>
    </>
  );
}
