// Structured data for search engines (schema.org JSON-LD): the store's details for Google Search and Maps,
// and breadcrumbs for product pages. Everything comes from site.config.js.
import site from "../site.config";

// "8927E 82 Avenue, Edmonton, AB T6C 0Z2" -> the parts search engines ask for.
function postalAddress(address) {
  const m = String(address || "").match(/^(.*?),\s*([^,]+),\s*([A-Z]{2})\s+([A-Z]\d[A-Z]\s?\d[A-Z]\d)$/i);
  if (!m) return address;
  return {
    "@type": "PostalAddress",
    streetAddress: m[1].trim(),
    addressLocality: m[2].trim(),
    addressRegion: m[3].toUpperCase(),
    postalCode: m[4].toUpperCase(),
    addressCountry: "CA",
  };
}

// The store: name, address, phone, hours and links. Shown on the home page and Find Us.
export function storeLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${site.url}/#store`,
    name: site.name,
    url: site.url,
    image: `${site.url}/opengraph-image.jpg`,
    logo: `${site.url}/spade-logo.webp`,
    telephone: site.phone,
    email: site.email || undefined,
    address: postalAddress(site.address),
    openingHours: site.hoursForSearch || undefined,
    priceRange: "$$",
    currenciesAccepted: site.currency,
    hasMap: site.googleUrl || undefined,
    sameAs: [site.googleUrl].filter(Boolean),
  };
}

// Breadcrumbs, e.g. Shop > Bongs > this product. `trail` is [{ name, href }], `current` is the page's own name.
export function breadcrumbLd(trail, current, currentHref) {
  const items = [...trail, { name: current, href: currentHref }];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${site.url}${item.href}`,
    })),
  };
}

// JSON for a <script type="application/ld+json">, safe to put inside the page.
export const ldJson = (data) => JSON.stringify(data).replace(/</g, "\\u003c");
