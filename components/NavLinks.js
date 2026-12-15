"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// [link, label, shorter label for small phones (optional)]
const links = [["/", "Home"], ["/shop", "Shop"], ["/heady-glass", "Heady Glass", "Heady"], ["/about", "About Us"], ["/find-us", "Find Us"]];

// Main menu. Marks the current page for screen readers and for styling.
export default function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="nav">
      {links.map(([href, label, short]) => {
        const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined} aria-label={short ? label : undefined}>
            {short ? <><span className="nav-long">{label}</span><span className="nav-short" aria-hidden="true">{short}</span></> : label}
          </Link>
        );
      })}
    </nav>
  );
}
