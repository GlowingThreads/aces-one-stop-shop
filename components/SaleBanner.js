import Link from "next/link";
import site from "../site.config";
import Icon from "./Icon";

// The seasonal sale banner at the top of the home page: red gift wrap with a gold ribbon and bow, a string of
// Christmas lights and falling snow. The words and the on/off switch are in site.config.js (saleBanner);
// the look is in globals.css under "Sale banner". Everything except the words and button is decoration.

// One droop of the light string. Enough copies are drawn to cover a very wide screen; the rest is cut off.
const SWAGS = 18;
const BULBS = [
  { x: 24, y: 17, tilt: 14, color: "gold" },
  { x: 62, y: 26, tilt: 6, color: "green" },
  { x: 100, y: 27, tilt: -4, color: "white" },
  { x: 138, y: 18, tilt: -13, color: "red" },
];

// Snowflakes: position across, size, fall time and head start. Fixed numbers, so the server and browser agree.
const FLAKES = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  size: `${3 + ((i * 7) % 5)}px`,
  time: `${9 + ((i * 5) % 8)}s`,
  delay: `${-((i * 11) % 17)}s`,
}));

function Bow() {
  return (
    <svg className="sale-bow" viewBox="0 0 240 190" aria-hidden="true">
      <defs>
        <linearGradient id="bow-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0b8" /><stop offset="0.45" stopColor="#f0bd4c" /><stop offset="1" stopColor="#a86a12" />
        </linearGradient>
        <linearGradient id="bow-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a4640f" /><stop offset="1" stopColor="#5f3505" />
        </linearGradient>
      </defs>
      {/* tails, loops, the shaded inside of each loop, then the knot */}
      <path fill="url(#bow-light)" d="M108 88 62 178l26-9 14 19 26-92zM132 88l46 90-26-9-14 19-26-92z" />
      <path fill="url(#bow-light)" d="M118 82C92 22 30 0 13 26-4 54 32 106 118 92zM122 82c26-60 88-82 105-56 17 28-19 80-105 66z" />
      <path fill="url(#bow-dark)" d="M106 80C84 46 44 28 34 42c-9 14 18 40 72 38zM134 80c22-34 62-52 72-38 9 14-18 40-72 38z" />
      <rect x="99" y="64" width="42" height="40" rx="13" fill="url(#bow-light)" stroke="#8a5510" strokeWidth="1.5" />
    </svg>
  );
}

export default function SaleBanner() {
  const sale = site.saleBanner;
  if (!sale?.show) return null;
  return (
    <section className="sale" aria-label={sale.label}>
      <div className="sale-snow" aria-hidden="true">
        {FLAKES.map((f, i) => (
          <i key={i} style={{ left: f.left, width: f.size, height: f.size, animationDuration: f.time, animationDelay: f.delay }} />
        ))}
      </div>
      <div className="sale-lights" aria-hidden="true">
        {Array.from({ length: SWAGS }, (_, s) => (
          <svg key={s} viewBox="0 0 160 56" width="160" height="56">
            <path d="M0 3Q80 46 160 3" fill="none" stroke="#06150e" strokeWidth="2.5" />
            {BULBS.map((b) => (
              <g key={b.color} className={`bulb ${b.color}`} transform={`translate(${b.x} ${b.y}) rotate(${b.tilt})`}>
                <rect x="-3.5" y="-3" width="7" height="7" rx="1.5" fill="#06150e" />
                <path d="M-5 4h10c3 7 0 14-5 19-5-5-8-12-5-19z" />
              </g>
            ))}
          </svg>
        ))}
      </div>
      <div className="wrap sale-inner">
        <div className="sale-copy">
          <p className="sale-label">{sale.label}</p>
          <p className="sale-headline">{sale.headline}</p>
          <p className="sale-text">{sale.text}</p>
          {sale.where && <p className="sale-where"><Icon name="pin" />{sale.where}</p>}
          <Link className="btn sale-btn" href={sale.href}>{sale.button}</Link>
        </div>
        <div className="sale-gift" aria-hidden="true"><Bow /></div>
      </div>
    </section>
  );
}
