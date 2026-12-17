import Link from "next/link";
import site from "../../site.config";
import { getHeady, ecwidReady } from "../../lib/ecwid";
import PageHero from "../../components/PageHero";
import { tel } from "../../components/Sections";

export const metadata = {
  title: "Heady Glass",
  description: `Handmade heady glass at ${site.name} in ${site.city}: the glass artists we carry and their one-of-a-kind pieces.`,
  alternates: { canonical: "/heady-glass" },
};

// Built on each visit (Lightspeed's answers are still cached for a few minutes in lib/ecwid.js), so a newly
// photographed piece appears without a redeploy.
export const dynamic = "force-dynamic";

// The pieces come from Lightspeed (see lib/ecwid.js getHeady): the Heady Glass category, heady Brands and the artists
// named in site.config.js headyArtists. This page shows one tile per artist; each tile opens the artist's own page
// (app/heady-glass/[artist]/page.js) with their pieces. A piece counts only once it has a photo in Lightspeed.
// None are listed in the main shop.
export default async function HeadyGlass() {
  const { intro, artists, waiting, error } = await getHeady();
  const pieceCount = artists.reduce((n, a) => n + a.pieces.length, 0);
  // Artists with photographed pieces first, so the page opens on pictures. Artist subcategories with nothing
  // photographed yet still get a tile ("photos coming soon"); name-only groups appear once they have a photo.
  const tiles = [...artists.filter((a) => a.pieces.length), ...artists.filter((a) => !a.pieces.length && a.isArtist)];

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
              comes in from our artists all the time. Pick an artist to see their pieces.
            </p>
          )}
          <div className="heady-intro-actions">
            <Link className="btn small ghost" href="/find-us">See them in store</Link>
            <a className="btn small ghost" href={tel}>Call {site.phone}</a>
          </div>
        </div>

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

        {!error && tiles.length > 0 && (
          <>
            <h2 className="sr-only">Artists</h2>
            <ul className="heady-tiles">
              {tiles.map((a) => (
                <li key={a.key}>
                  <Link href={`/heady-glass/${a.slug}`} className={a.cover ? "heady-tile has-cover" : "heady-tile"}>
                    {a.cover && <img src={a.cover} alt="" loading="lazy" />}
                    <span className="heady-tile-text">
                      <span className="heady-tile-name">{a.name}</span>
                      <span className="heady-tile-count">
                        {a.pieces.length > 0
                          ? `${a.pieces.length} ${a.pieces.length === 1 ? "piece" : "pieces"}`
                          : "Photos coming soon"}
                      </span>
                    </span>
                    <span className="heady-tile-arrow" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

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
