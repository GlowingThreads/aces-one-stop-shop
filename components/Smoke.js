"use client";
import { useEffect, useRef } from "react";

// Smoke behind the hero: a short, silent, looping video. The clip is smoke on black, and CSS blends the black
// away so only the smoke shows. The still poster (public/smoke-poster.jpg) shows first and stays when the video
// is skipped.
//
// To keep the first visit fast, the video is only fetched once the page has finished loading and the browser
// is idle, and it is skipped entirely for visitors who ask for reduced motion or to save data, and on slow
// connections. Phones get a smaller copy (public/smoke-small.mp4, 640px wide) than larger screens
// (public/smoke.mp4, 960px wide); the smoke is soft, so the difference cannot be seen.
export default function Smoke() {
  const video = useRef(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const net = navigator.connection;
    if (net?.saveData || /(^|-)2g$|^3g$/.test(net?.effectiveType || "")) return;

    let cancelled = false, idle = 0;
    const start = () => {
      if (cancelled) return;
      v.src = window.matchMedia("(max-width: 760px)").matches ? "/smoke-small.mp4" : "/smoke.mp4";
      v.muted = true; // browsers only allow autoplay for muted video
      v.play().catch(() => {}); // if the browser still refuses, the poster stays visible
    };
    const whenIdle = () => {
      idle = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", whenIdle);
      if (window.cancelIdleCallback) cancelIdleCallback(idle);
      clearTimeout(idle);
    };
  }, []);

  return (
    <div className="smoke" aria-hidden="true">
      <video ref={video} muted loop playsInline preload="none" poster="/smoke-poster.jpg" tabIndex={-1} />
    </div>
  );
}
