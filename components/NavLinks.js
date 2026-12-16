"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// The site's main pages: [link, label]. Shared by this menu (wide screens) and components/MobileMenu.js (phones).
export const NAV = [["/", "Home"], ["/shop", "Shop"], ["/heady-glass", "Heady Glass"], ["/about", "About Us"], ["/find-us", "Find Us"]];

// Whether a menu link is the page being shown (the home link only on the home page itself).
export const isCurrent = (pathname, href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

// Main menu on wide screens. Marks the current page for screen readers and for styling.
// On phones it is hidden and the menu button opens the same links in a panel (components/MobileMenu.js).
export default function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="nav">
      {NAV.map(([href, label]) => (
        <Link key={href} href={href} aria-current={isCurrent(pathname, href) ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
