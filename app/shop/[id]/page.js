import Link from "next/link";
import { notFound } from "next/navigation";
import site from "../../../site.config";
import { getProduct, getRelated, getCategories, getHeadyTrail, pathTo, productImages, productPhotos, inStockOnly } from "../../../lib/ecwid";
import ProductBuy from "../../../components/ProductBuy";
import ProductCard from "../../../components/ProductCard";
import Gallery from "../../../components/Gallery";
import Icon from "../../../components/Icon";
import Title from "../../../components/Title";
import TrustStrip from "../../../components/TrustStrip";
import { tel } from "../../../components/Sections";
import { colourSetup } from "../../../lib/colours";
import { inspiredBy } from "../../../lib/inspired-by";

const plain = (html) => (html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);

export async function generateMetadata({ params }) {
  const { id } = await params;
  const p = await getProduct(id);
  if (!p) return { title: "Product not found", robots: { index: false } }; // missing or hidden: keep it out of search results
  const images = productImages(p);
  const description = plain(p.description) || `Buy ${p.name} at ${site.name}.`;
  // A fragrance's title also names what it is inspired by, so it can be found by that name in search engines.
  const inspired = inspiredBy(p.description);
  const title = inspired ? `${p.name} (Inspired by ${inspired})` : p.name;
  return {
    title,
    description,
    alternates: { canonical: `/shop/${id}` },
    // A product with a photo is shared with that photo; one without falls back to the site's share picture.
    openGraph: { title, description, type: "website", images: images.length ? images.slice(0, 1) : ["/opengraph-image.jpg"] },
  };
}

export default async function Product({ params }) {
  const { id } = await params;
  const p = await getProduct(id);
  if (!p) notFound();

  const [related, categories, headyTrail] = await Promise.all([getRelated(p), getCategories(), getHeadyTrail(p)]);
  // Heady pieces are not in the main shop, so their breadcrumb leads back to the Heady Glass page and artist.
  const trail = headyTrail
    ? headyTrail
    : pathTo(categories, p.defaultCategoryId || p.categoryIds?.[0] || 0).map((c) => ({ name: c.name, href: `/shop?category=${c.id}` }));
  const images = productImages(p);
  const inspired = inspiredBy(p.description);
  const price = p.defaultDisplayedPrice ?? p.price ?? 0;

  // Only what the buying panel needs is sent to the browser. Sold-out variations are left out (lib/ecwid.js inStockOnly).
  const { options, combinations } = inStockOnly(
    (p.options || []).map((o) => ({
      type: o.type,
      name: o.name,
      required: Boolean(o.required),
      defaultChoice: o.defaultChoice,
      choices: (o.choices || []).map((c) => ({ text: c.text, priceModifier: c.priceModifier || 0, priceModifierType: c.priceModifierType })),
    })),
    (p.combinations || []).map((c) => ({
      options: (c.options || []).map((o) => ({ name: o.name, value: o.value })),
      inStock: c.inStock,
      price: c.defaultDisplayedPrice ?? c.price,
    })),
  );
  const buy = {
    id: p.id,
    name: p.name,
    inStock: p.inStock !== false,
    price,
    priceFormatted: p.defaultDisplayedPriceFormatted || "",
    options,
    combinations,
    // Colour swatches or a "colours vary" note for single-SKU products that come in several colours (lib/colours.js).
    colours: colourSetup(p.sku),
  };

  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    image: images,
    description: plain(p.description),
    offers: {
      "@type": "Offer",
      url: `${site.url}/shop/${p.id}`,
      price,
      priceCurrency: site.currency,
      availability: p.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
    },
  };

  return (
    <div className="wrap section product">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="crumbs">
        {!headyTrail && <Link href="/shop">Shop</Link>}
        {trail.map((c) => (
          <Link key={c.href} href={c.href}>{c.name}</Link>
        ))}
        <span aria-current="page">{p.name}</span>
      </nav>

      <div className="detail">
        <Gallery photos={productPhotos(p)} alt={p.name} />
        <div>
          {trail.length > 0 && <p className="eyebrow">{trail.at(-1).name}</p>}
          {/* Product names can be long, so they use the plain heading style, not the 3D lettering. */}
          <Title text={p.name} chrome={false} />
          {/* The well-known fragrance this one is inspired by, read from its description (lib/inspired-by.js). */}
          {inspired && <p className="inspired-by">Inspired by <strong>{inspired}</strong></p>}
          <ProductBuy product={buy} currency={site.currency} />
          <TrustStrip />
          <ul className="assure">
            <li><Icon name="pin" /><span>Also in store at {site.address}</span></li>
            <li><Icon name="phone" /><span>Questions? Call <a href={tel}>{site.phone}</a></span></li>
          </ul>
          {/* Description HTML comes from your own Lightspeed admin, so it is trusted content. */}
          {p.description && (
            <section className="desc" aria-labelledby="details-title">
              <h2 id="details-title">Details</h2>
              <div dangerouslySetInnerHTML={{ __html: p.description }} />
            </section>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="related" aria-labelledby="related-title">
          <div className="section-head">
            <p className="eyebrow">More to see</p>
            <h2 id="related-title">You may also like</h2>
          </div>
          <div className="grid">
            {related.map((r) => <ProductCard key={r.id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
