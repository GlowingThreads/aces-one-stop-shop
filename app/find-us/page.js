import site from "../../site.config";
import PageHero from "../../components/PageHero";
import Icon from "../../components/Icon";
import { Hours, tel } from "../../components/Sections";

export const metadata = {
  title: "Find Us",
  description: `Store address, opening hours and map for ${site.name}.`,
};

export default function FindUs() {
  const src = `https://maps.google.com/maps?q=${encodeURIComponent(site.mapAddress || site.address)}&output=embed`;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.mapAddress || site.address)}`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Store",
    name: site.name,
    url: site.url,
    telephone: site.phone,
    address: site.address,
    email: site.email || undefined,
    openingHours: site.hoursForSearch || undefined,
    sameAs: site.googleUrl,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageHero eyebrow="Come by" title="Find us">
        <p>{site.address}</p>
      </PageHero>
      <section className="wrap section">
        <div className="find">
          <div className="panel find-info">
            {/* Each block is an icon column and a text column, so the details line up under their heading */}
            <div className="find-block">
              <Icon name="pin" />
              <div>
                <h2>Address</h2>
                <address>
                  {site.address}<br />
                  <a href={tel}>{site.phone}</a>
                  {site.email && <><br /><a href={`mailto:${site.email}`}>{site.email}</a></>}
                </address>
                <a className="btn small" href={directions} target="_blank" rel="noopener noreferrer">Get directions<span className="sr-only"> (opens Google Maps)</span></a>
              </div>
            </div>
            <div className="find-block">
              <Icon name="clock" />
              <div>
                <h2>Hours</h2>
                <Hours />
              </div>
            </div>
          </div>
          <iframe className="map" title={`Map showing ${site.name}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
      </section>
    </>
  );
}
