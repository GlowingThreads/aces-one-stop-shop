"use client";
import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";

// "Recently viewed": the last products a visitor opened, kept in their own browser (localStorage), never sent
// anywhere. Product pages add themselves with `record` (a product card, see lib/ecwid.js cardFor). The row shows
// up to `limit` products, leaving out `exclude` (the product being looked at), and stays hidden until there is
// something to show.
const KEY = "aces-recently-viewed";
const KEEP = 12;

function read() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list.filter((p) => p && p.id && p.name) : [];
  } catch {
    return [];
  }
}

export default function RecentlyViewed({ record, exclude, limit = 4, title = "Recently viewed" }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let list = read();
    if (record?.id) {
      // Saved with "in stock" on, so a product seen while sold out does not stay marked sold out here.
      list = [{ ...record, isNew: false, inStock: true }, ...list.filter((p) => p.id !== record.id)].slice(0, KEEP);
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {}
    }
    setItems(list.filter((p) => p.id !== exclude).slice(0, limit));
  }, [record?.id, exclude, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return null;
  return (
    <section className="related recent" aria-labelledby="recent-title">
      <div className="section-head">
        <p className="eyebrow">Pick up where you left off</p>
        <h2 id="recent-title">{title}</h2>
      </div>
      <div className="grid four">
        {items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
}
