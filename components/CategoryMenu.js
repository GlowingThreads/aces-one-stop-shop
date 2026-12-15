"use client";

import { useEffect, useRef, useState } from "react";

// The shell of the shop's category menu. On wide screens the list is always shown as a sidebar and the
// toggle button is hidden. On phones the list folds away behind a full-width button that names the current
// category; it closes again after a category is picked (`watch` changes) or when Escape is pressed.
export default function CategoryMenu({ current, watch, children }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);

  useEffect(() => setOpen(false), [watch]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <aside className={`cat-nav${open ? " open" : ""}`} aria-label="Product categories">
      <button
        ref={button}
        type="button"
        className="cat-toggle"
        aria-expanded={open}
        aria-controls="cat-list"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="cat-toggle-k">Category</span>
        <span className="cat-toggle-v">{current}</span>
        <span className="cat-toggle-icon" aria-hidden="true" />
      </button>
      <div id="cat-list" className="cat-list">
        {children}
      </div>
    </aside>
  );
}
