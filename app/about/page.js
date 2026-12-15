import Link from "next/link";
import site from "../../site.config";
import PageHero from "../../components/PageHero";
import { Highlights, Hours, Cta, tel } from "../../components/Sections";

export const metadata = {
  title: "About Us",
  description: `Meet the team behind ${site.name}, a local store for glassware, smoking accessories and nicotine vapes.`,
};

export default function About() {
  return (
    <>
      <PageHero eyebrow="Our store" title="About us">
        <p>Right on Whyte Ave in {site.city}. Glassware, vapes and smoking accessories under one roof.</p>
      </PageHero>

      <section className="wrap section split">
        <div className="prose about-story">
          <p className="lead">
            {site.name} (formerly The Smoke Shop YEG) is your local destination for quality vape and cannabis accessories.
          </p>
          <p>
            Whether you are a daily enthusiast or just stopping by for the essentials, we stock a massive selection of
            glassware, dab setups, grinders, rolling papers, vaporizers and smoking accessories to fit every style and budget.
          </p>
          <p>
            Our team is passionate about what we carry. We pride ourselves on fair, competitive pricing, loyalty perks,
            and friendly, knowledgeable service without the pressure. Our staff can help you choose the right piece,
            whether you are buying your first or adding to a collection.
          </p>
          <ul className="about-points">
            <li>Fair, competitive pricing</li>
            <li>Loyalty perks</li>
            <li>Friendly, no-pressure advice</li>
          </ul>
          <p>
            Stop by the store on Whyte Ave, or <Link href="/shop">browse the shop online</Link> to find everything you need under one roof.
          </p>
        </div>
        <aside className="panel about-visit" aria-labelledby="about-visit">
          <h2 id="about-visit">Visit the store</h2>
          <address>
            {site.address}<br />
            <a href={tel}>{site.phone}</a>
          </address>
          <Hours />
          <Link className="btn small ghost" href="/find-us">Map and directions</Link>
        </aside>
      </section>

      {site.photos.length > 0 && (
        <section className="wrap section" aria-labelledby="inside-title">
          <div className="section-head reveal">
            <p className="eyebrow">Come and see</p>
            <h2 id="inside-title">Inside the store</h2>
          </div>
          <div className="photos">
            {site.photos.map((src, i) => <img key={src} src={src} alt={`Inside ${site.name}, photo ${i + 1}`} loading="lazy" />)}
          </div>
        </section>
      )}

      <section className="wrap section" aria-labelledby="carry-title">
        <div className="section-head reveal">
          <p className="eyebrow">In store and online</p>
          <h2 id="carry-title">What we carry</h2>
        </div>
        <Highlights />
      </section>

      <Cta secondary={["/find-us", "Find the store"]} />
    </>
  );
}
