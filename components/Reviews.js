import site from "../site.config";

// Customer quotes from Google (site.config.js reviews), with a link to read them all. Hidden while the list is
// empty. Quotes must be copied word for word from real reviews.
export default function Reviews() {
  const reviews = (site.reviews || []).filter((r) => r && r.quote);
  if (!reviews.length) return null;
  return (
    <section className="wrap section" aria-labelledby="reviews-title">
      <div className="section-head reveal">
        <p className="eyebrow">{site.google?.rating ? `${site.google.rating} stars from ${site.google.reviews} Google reviews` : "Google reviews"}</p>
        <h2 id="reviews-title">What customers say</h2>
        {site.googleUrl && (
          <a href={site.googleUrl} className="more-link" target="_blank" rel="noopener noreferrer">
            Read them on Google <span aria-hidden="true">→</span>
          </a>
        )}
      </div>
      <ul className="reviews">
        {reviews.slice(0, 6).map((r, i) => (
          <li key={i} className="reveal">
            <figure>
              {r.rating > 0 && (
                <p className="review-stars" aria-label={`${r.rating} out of 5 stars`}>
                  {"★".repeat(Math.min(5, Math.round(r.rating)))}
                </p>
              )}
              <blockquote><p>{r.quote}</p></blockquote>
              {r.name && <figcaption>{r.name}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
