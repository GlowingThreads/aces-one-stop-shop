import Link from "next/link";
import AddToCart from "./AddToCart";
import { AUDIENCES } from "../lib/fragrance-audience";

const audienceLabel = (key) => AUDIENCES.find((a) => a.key === key)?.label || "";

// One product tile. Used by the shop grid, the home page rows and "You may also like".
//
// The photo sits in a light "studio" frame so white-background product shots and colourful lifestyle photos
// look like one set (see .card-media in globals.css). When the product has a second photo it fades in while
// the pointer rests on the card; it is a CSS background, so it is only downloaded on hover.
export default function ProductCard({ product: p }) {
  const chips = [audienceLabel(p.audience), p.size].filter(Boolean);
  const media = ["card-media", p.image ? "has-photo" : "", p.image2 ? "has-second" : ""].filter(Boolean).join(" ");
  return (
    <article className="card">
      <Link href={`/shop/${p.id}`} className="card-link">
        <div className={media} style={p.image2 ? { "--photo2": `url("${p.image2}")` } : undefined}>
          {p.image ? <img src={p.image} alt="" loading="lazy" width="400" height="400" /> : <div className="ph" />}
          <span className="card-tags">
            {!p.inStock && <span className="tag">Out of stock</span>}
            {p.inStock && p.wasPrice && <span className="tag sale">Sale</span>}
            {p.inStock && p.isNew && <span className="tag new">New</span>}
          </span>
        </div>
        {/* A fragrance also names the scent it is inspired by, so shoppers can spot one they know. */}
        <h3>
          {p.name}
          {p.inspiredBy && <span className="inspired">Inspired by {p.inspiredBy}</span>}
        </h3>
        {chips.length > 0 && (
          <p className="card-chips">
            {chips.map((c) => <span key={c}>{c}</span>)}
          </p>
        )}
      </Link>
      <p className="price">
        {p.wasPrice && <><s className="was" aria-label={`Was ${p.wasPrice}`}>{p.wasPrice}</s>{" "}</>}
        <span aria-label={p.wasPrice ? `Now ${p.price}` : undefined}>{p.price}</span>
      </p>
      {p.hasOptions && p.inStock ? (
        // Products with sizes, colours and so on must be configured on their own page.
        <Link href={`/shop/${p.id}`} className="btn small ghost" aria-label={`Choose options for ${p.name}`}>
          Choose options
        </Link>
      ) : (
        <AddToCart id={p.id} name={p.name} disabled={!p.inStock} />
      )}
    </article>
  );
}

export function SkeletonCard() {
  return (
    <div className="card skeleton" aria-hidden="true">
      <div className="ph" />
      <div className="sk-line" />
      <div className="sk-line short" />
    </div>
  );
}
