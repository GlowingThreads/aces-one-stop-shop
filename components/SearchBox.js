"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// The shop's search field, with suggestions while typing: matching categories and up to 6 products, from
// app/api/suggest. It is a normal form field underneath, so pressing Enter (or the form's Apply button) still
// runs the full search, and it works without JavaScript.
//
// Keyboard: Down and Up move through the suggestions, Enter opens the highlighted one, Escape closes the list.
export default function SearchBox({ id = "q", name = "q", defaultValue = "", placeholder = "Search products" }) {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [data, setData] = useState(null); // { q, fixed, categories, products }
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);

  // Ask for suggestions a moment after typing stops. Older answers that arrive late are ignored.
  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) { setData(null); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) { setData(d); setActive(-1); } })
        .catch(() => {});
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [value]);

  // Close when clicking anywhere else.
  useEffect(() => {
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);

  const options = data
    ? [
        ...data.categories.map((c) => ({ key: `c${c.id}`, href: `/shop?category=${c.id}`, kind: "category", c })),
        ...data.products.map((p) => ({ key: `p${p.id}`, href: `/shop/${p.id}`, kind: "product", p })),
      ]
    : [];
  const showing = open && value.trim().length >= 2 && data && data.q === value.trim();

  const onKey = (e) => {
    if (!showing || !options.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % options.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i <= 0 ? options.length - 1 : i - 1)); }
    else if (e.key === "Escape") { setOpen(false); setActive(-1); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); setOpen(false); router.push(options[active].href); }
  };

  return (
    <div className="searchbox" ref={box}>
      <input
        id={id} type="search" name={name} value={value} placeholder={placeholder} autoComplete="off"
        role="combobox" aria-expanded={Boolean(showing)} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={showing && active >= 0 ? `${listId}-${options[active].key}` : undefined}
        onChange={(e) => { setValue(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKey}
      />
      {showing && (
        <div className="suggest" id={listId} role="listbox" aria-label="Suggestions">
          {data.fixed && <p className="suggest-note">Showing results for <strong>{data.fixed}</strong></p>}
          {options.length === 0 && <p className="suggest-note">No quick matches. Press Enter to search everything.</p>}
          {options.map((o, i) => (
            <a
              key={o.key} id={`${listId}-${o.key}`} href={o.href} role="option" aria-selected={i === active}
              className={`suggest-item ${o.kind}${i === active ? " on" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={(e) => { e.preventDefault(); setOpen(false); router.push(o.href); }}
            >
              {o.kind === "category" ? (
                <>
                  <span className="suggest-kind">Category</span>
                  <span className="suggest-name">{o.c.name}</span>
                  {o.c.count != null && <span className="suggest-meta">{o.c.count}</span>}
                </>
              ) : (
                <>
                  {o.p.image ? <img src={o.p.image} alt="" width="44" height="44" loading="lazy" /> : <span className="suggest-ph" />}
                  <span className="suggest-name">
                    {o.p.name}
                    {o.p.inspiredBy && <small>Inspired by {o.p.inspiredBy}</small>}
                  </span>
                  <span className="suggest-meta">{o.p.price}</span>
                </>
              )}
            </a>
          ))}
          <button type="submit" className="suggest-all">
            Search everything for &ldquo;{data.fixed || value.trim()}&rdquo;
          </button>
        </div>
      )}
    </div>
  );
}
