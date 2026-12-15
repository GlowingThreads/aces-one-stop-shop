import Link from "next/link";
import CategoryMenu from "./CategoryMenu";
import { childrenOf, groupCategories } from "../lib/ecwid";
import { AUDIENCES } from "../lib/fragrance-audience";

// The shop's category menu: "All products", then the categories sorted under department headings
// (site.config.js categoryGroups) with their product counts. The chosen category's subcategories open
// beneath it, level by level, and the category with Men / Women / Unisex filters shows those the same way.
//
// `counts` turns the per-category product counts off (they count the whole catalog, so are hidden during a search).
// `href(categoryId, forWho)` builds a shop link that keeps the current search and sort.
export default function CategoryNav({ categories, path, audience, total, counts = true, href }) {
  const active = path.at(-1);
  const groups = groupCategories(categories);
  if (!groups.length) return null;

  const audienceLabel = AUDIENCES.find((a) => a.key === audience)?.label;
  const current = active ? (audienceLabel ? `${active.name}: ${audienceLabel}` : active.name) : "All products";

  const item = (c, depth) => {
    const inPath = path.some((p) => p.id === c.id);
    const isActive = active?.id === c.id;
    const kids = inPath ? childrenOf(categories, c.id) : [];
    const filters = inPath && c.audienceFilters;
    const here = isActive && !audience; // the link for this exact view
    return (
      <li key={c.id}>
        <Link
          href={href(c.id, "")}
          className={`cat-link${inPath ? " in" : ""}${here ? " on" : ""}${(kids.length || filters) && inPath ? " open" : ""}`}
          aria-current={here ? "page" : undefined}
        >
          <span className="cat-name">{c.name}</span>
          {counts && typeof c.count === "number" && <span className="cat-count">{c.count}</span>}
        </Link>
        {(kids.length > 0 || filters) && (
          <ul className="cat-sub" data-depth={depth + 1}>
            {filters &&
              AUDIENCES.map((a) => {
                const on = isActive && audience === a.key;
                return (
                  <li key={a.key}>
                    <Link href={href(c.id, a.key)} className={`cat-link${on ? " on" : ""}`} aria-current={on ? "page" : undefined}>
                      <span className="cat-name">{a.label}</span>
                    </Link>
                  </li>
                );
              })}
            {kids.map((k) => item(k, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <CategoryMenu current={current} watch={`${active?.id || 0}-${audience}`}>
      <Link href={href(0, "")} className={`cat-link cat-all${active ? "" : " on"}`} aria-current={active ? undefined : "page"}>
        <span className="cat-name">All products</span>
        {typeof total === "number" && !active && <span className="cat-count">{total}</span>}
      </Link>
      {groups.map((g) => (
        <div className="cat-group" key={g.name}>
          <p className="cat-group-title">{g.name}</p>
          <ul>{g.categories.map((c) => item(c, 0))}</ul>
        </div>
      ))}
    </CategoryMenu>
  );
}
