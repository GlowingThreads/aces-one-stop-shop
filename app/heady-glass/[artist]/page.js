import Link from "next/link";
import { notFound } from "next/navigation";
import site from "../../../site.config";
import { getHeadyArtist } from "../../../lib/ecwid";
import PageHero from "../../../components/PageHero";
import ProductCard from "../../../components/ProductCard";
import { tel } from "../../../components/Sections";
import { breadcrumbLd, ldJson } from "../../../lib/structured";

// Built on each visit, like the Heady Glass page, so newly photographed pieces appear without a redeploy.
export const dynamic = "force-dynamic";

// Plain text from an artist's Lightspeed description (HTML), for search engines and link previews.
const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }) {
  const { artist: slug } = await params;
  const { artist, error } = await getHeadyArtist(slug);
  if (error) return { title: "Heady Glass", robots: { index: false } };
  if (!artist) return { title: "Artist not found", robots: { index: false } };
  const bio = plain(artist.description);
  const description = (bio || `Handmade heady glass by ${artist.name} at ${site.name} in ${site.city}. One-of-a-kind pieces, in store and online.`).slice(0, 160);
  const title = `${artist.name} | Heady Glass`;
  return {
    title,
    description,
    alternates: { canonical: `/heady-glass/${artist.slug}` },
    openGraph: { title, description, type: "website", images: artist.cover ? [artist.cover] : ["/opengraph-image.jpg"] },
  };
}

// One artist's pieces (lib/ecwid.js getHeadyArtist). Reached from the artist tiles on /heady-glass, and from the
// breadcrumb on each of their pieces. An unknown artist, or one with nothing to show, is a "not found" page.
export default async function HeadyArtist({ params }) {
  const { artist: slug } = await params;
  const { artist, error } = await getHeadyArtist(slug);

  if (error) {
    return (
      <section className="wrap section">
        <div className="notice" role="alert">
          <h2>We could not load this artist</h2>
          <p>Our product catalog is not responding right now. Please try again in a moment, or call the store at {site.phone}.</p>
          <a className="btn small" href={`/heady-glass/${encodeURIComponent(slug)}`}>Try again</a>
        </div>
      </section>
    );
  }
  if (!artist) notFound();

  const trail = [{ name: "Heady Glass", href: "/heady-glass" }];
  const count = artist.pieces.length;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd(trail, artist.name, `/heady-glass/${artist.slug}`)) }} />
      <PageHero eyebrow="Heady Glass artist" title={artist.name}>
        <p>
          {count > 0
            ? `${count} one-of-a-kind ${count === 1 ? "piece" : "pieces"}, blown by hand. When one sells it is gone.`
            : "New work coming soon."}
        </p>
      </PageHero>

      <section className="wrap section heady-artist">
        <nav aria-label="Breadcrumb" className="crumbs">
          {trail.map((c) => (
            <Link key={c.href} href={c.href}>{c.name}</Link>
          ))}
          <span aria-current="page">{artist.name}</span>
        </nav>

        {(artist.image || artist.description) && (
          <header className="heady-artist-head">
            {artist.image && <img className="heady-avatar" src={artist.image} alt="" width="96" height="96" />}
            {/* The artist subcategory's description in Lightspeed (your own admin, so trusted content) */}
            {artist.description && <div className="heady-bio" dangerouslySetInnerHTML={{ __html: artist.description }} />}
          </header>
        )}

        {count > 0 ? (
          <div className="grid">
            {artist.pieces.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="heady-empty">
            {artist.waiting > 0
              ? `Photos coming soon. ${artist.waiting === 1 ? "1 piece" : `${artist.waiting} pieces`} by ${artist.name} in store now.`
              : `New work from ${artist.name} coming soon. Ask in store about what is in.`}
          </p>
        )}
        {count > 0 && artist.waiting > 0 && (
          <p className="heady-note">
            {artist.waiting === 1 ? "1 more piece" : `${artist.waiting} more pieces`} by {artist.name} in store, photos coming soon.
          </p>
        )}

        <div className="heady-artist-foot">
          <Link className="btn small ghost" href="/heady-glass"><span aria-hidden="true">←</span> All artists</Link>
          <a className="btn small ghost" href={tel}>Ask about a piece: {site.phone}</a>
        </div>
      </section>
    </>
  );
}
