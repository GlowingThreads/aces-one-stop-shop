"use client";

import { useEffect } from "react";

// On phones the category rows scroll sideways. This brings the chosen chip in each row into view,
// so a category far along the row (e.g. "Glass Accessories") is not hidden off the edge after the page loads.
// Only the row itself scrolls; the page does not move.
export default function ChipScroll({ watch }) {
  useEffect(() => {
    document.querySelectorAll(".chip-rows .chips").forEach((row) => {
      if (row.scrollWidth <= row.clientWidth) return; // the row fits, nothing to do
      const on = row.querySelector(".chip.on");
      if (!on) return;
      const target = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
      row.scrollLeft = Math.max(0, target);
    });
  }, [watch]);
  return null;
}
