import Link from "next/link";
import site from "../../site.config";
import { getHeady, ecwidReady } from "../../lib/ecwid";
import PageHero from "../../components/PageHero";
import ProductCard from "../../components/ProductCard";
import { tel } from "../../components/Sections";

export const metadata = {
  title: "Heady Glass",
  description: `Handmade heady glass at ${site.name} in ${site.city}: the glass artists we carry and their one-of-a-kind pieces.`,
  alternates: { canonical: "/heady-glass" },
};

// Built on each visit (Lightspeed's answers are still cached for a few minutes in lib/ecwid.js), so a newly
// photographed piece appears without a redeploy.
export const dynamic = "force-dynamic";

// The pieces come from Lightspeed (see lib/ecwid.js getHeady): the Heady Glass category and heady Brands, grouped
// by artist subcategory or, failing that, by product name. An artist subcategory's photo and description show
// with its name. A piece shows here only once it has a photo in Lightspeed. None are listed in the main shop.
export default async function HeadyGlass() {
  const { intro, artists, waiting, error } = await getHeady();
  const pieceCount = artists.reduce((n, a) => n + a.pieces.length, 0);
  // Photographed groups first, so the page opens on pictures. Artist subcategories with nothing photographed
  // yet still show (as "photos coming soon"); groups made from product names only show once they have a photo.
  const groups = [...artists.filter((a) => a.pieces.length), ...artists.filter((a) => !a.pieces.length && a.isArtist)];

  return (
    <>
      <PageHero eyebrow="Handmade" title="Heady Glass">
        <p>One-of-a-kind functional art, blown by hand. Meet the artists we carry and see their work.</p>
      </PageHero>

      <section className="wrap section">
        <div className="heady-intro">
          {/* The Heady Glass category's description in Lightspeed replaces this text when it has one. */}
          {intro ? (
            <div className="lead heady-intro-text" dangerouslySetInnerHTML={{ __html: intro }} />
          ) : (
            <p className="lead">
              Every heady piece is made by hand, so no two are the same. When one sells it is gone, and new work
              comes in from our artists all the time.
            </p>
          )}
          <div className="heady-intro-actions">
            <Link className="btn small ghost" href="/find-us">See them in store</Link>
            <a className="btn small ghost" href={tel}>Call {site.phone}</a>
          </div>
        </div>

        {groups.length > 1 && (
          // Quick links to each artist further down the page
          <nav className="heady-index" aria-label="Artists">
            <span className="heady-index-label">Artists</span>
            <ul>
              {groups.map((a) => (
                <li key={a.key}>
                  <a href={`#${a.key}`}>
                    {a.name}
                    {a.pieces.length > 0 && <span className="cat-count">{a.pieces.length}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {error ? (
          <div className="notice" role="alert">
            <h2>We could not load the heady glass</h2>
            <p>Our product catalog is not responding right now. Please try again in a moment, or call the store at {site.phone}.</p>
            <a className="btn small" href="/heady-glass">Try again</a>
          </div>
        ) : (
          pieceCount === 0 && (
            <div className="heady-soon panel">
              <p className="eyebrow">Photos coming soon</p>
              <h2>The collection is in store now</h2>
              <p>
                We are photographing our heady pieces and adding them here as each one is ready.
                {waiting > 0 && <> There {waiting === 1 ? "is 1 piece" : `are ${waiting} pieces`} in store right now.</>}
                {" "}Come by the shop on Whyte Ave to see the collection in person, or call us to ask what is in.
              </p>
            </div>
          )
        )}

        {!error && groups.map((a) => (
          <article className="heady-artist" id={a.key} key={a.key} aria-labelledby={`${a.key}-name`}>
            <header className="heady-artist-head">
              {a.image && <img className="heady-avatar" src={a.image} alt="" width="96" height="96" loading="lazy" />}
              <div className="heady-artist-text">
                {a.isArtist && <p className="eyebrow">Artist</p>}
                <h2 id={`${a.key}-name`}>{a.name}</h2>
                {/* The artist subcategory's description in Lightspeed (your own admin, so trusted content) */}
                {a.description && <div className="heady-bio" dangerouslySetInnerHTML={{ __html: a.description }} />}
              </div>
            </header>
            {a.pieces.length > 0 ? (
              <div className="grid">
                {a.pieces.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            ) : (
              <p className="heady-empty">
                {a.waiting > 0
                  ? `Photos coming soon. ${a.waiting === 1 ? "1 piece" : `${a.waiting} pieces`} by ${a.name} in store now.`
                  : `New work from ${a.name} coming soon. Ask in store about what is in.`}
              </p>
            )}
            {a.pieces.length > 0 && a.waiting > 0 && (
              <p className="heady-note">
                {a.waiting === 1 ? "1 more piece" : `${a.waiting} more pieces`} in store, photos coming soon.
              </p>
            )}
          </article>
        ))}

        {!error && pieceCount > 0 && waiting > 0 && (
          <p className="heady-note heady-note-end">
            More pieces are in store while we photograph them. Come by on Whyte Ave or call {site.phone} to ask what is in.
          </p>
        )}

        {!ecwidReady && (
          <div className="notice">
            <p>The shop is not connected to Lightspeed yet. Set the store ID and public token to show products.</p>
          </div>
        )}
      </section>
    </>
  );
}
