import Link from "next/link";
import site from "../../site.config";
import PageHero from "../../components/PageHero";
import { Hours, tel } from "../../components/Sections";

export const metadata = {
  title: "Shipping, payment and store policies",
  description: `How ordering from ${site.name} works: Interac e-Transfer payment, Canada Post shipping across Canada, free pickup in ${site.city.split(",")[0]}, and our age policy.`,
  alternates: { canonical: "/policies" },
};

// Everything here is built from site.config.js (checkout, minAge, policies, emailSignup), so it always matches
// the cart page and checkout. The returns section only appears once site.config.js policies.returns is written.
export default function Policies() {
  const { paymentEmail, shipping = [] } = site.checkout || {};
  const delivery = shipping.filter((s) => !/pick ?up/i.test(s.name));
  const pickup = shipping.find((s) => /pick ?up/i.test(s.name));
  const returns = String(site.policies?.returns || "").trim();
  const contact = (
    <>
      call <a href={tel}>{site.phone}</a>
      {site.email && <> or email <a href={`mailto:${site.email}`}>{site.email}</a></>}
    </>
  );

  const sections = [
    paymentEmail && { id: "payment", title: "Payment" },
    delivery.length > 0 && { id: "shipping", title: "Shipping" },
    pickup && { id: "pickup", title: "Pickup in store" },
    returns && { id: "returns", title: "Returns and exchanges" },
    { id: "age", title: "Age policy" },
    { id: "privacy", title: "Privacy" },
    { id: "contact", title: "Questions" },
  ].filter(Boolean);

  return (
    <>
      <PageHero eyebrow="Ordering from us" title="Store policies">
        <p>How payment, shipping and pickup work, in plain words.</p>
      </PageHero>

      <section className="wrap section split policies">
        <div className="prose">
          {paymentEmail && (
            <section id="payment" aria-labelledby="payment-title">
              <h2 id="payment-title">Payment</h2>
              <p>
                Online orders are paid by <strong>Interac e-Transfer</strong>. Place your order and choose e-Transfer as the
                payment method, then send the order total to <a href={`mailto:${paymentEmail}`}>{paymentEmail}</a> with your
                order number in the message. We ship or set aside your order once the payment arrives.
              </p>
              <p>Prices are in Canadian dollars. Taxes are added at checkout.</p>
            </section>
          )}

          {delivery.length > 0 && (
            <section id="shipping" aria-labelledby="shipping-title">
              <h2 id="shipping-title">Shipping</h2>
              <ul className="howto-ship">
                {delivery.map((s) => (
                  <li key={s.name}>
                    <span><strong>{s.name}</strong>{s.detail && <small>{s.detail}</small>}</span>
                    <b>{s.price}</b>
                  </li>
                ))}
              </ul>
              <p>Orders are sent once payment is received.</p>
            </section>
          )}

          {pickup && (
            <section id="pickup" aria-labelledby="pickup-title">
              <h2 id="pickup-title">Pickup in store</h2>
              <p>
                Choose <strong>{pickup.name}</strong> at checkout ({pickup.price.toLowerCase()}). {pickup.detail}. Pick it up at{" "}
                {site.address} during store hours.
              </p>
              <Hours />
            </section>
          )}

          {returns && (
            <section id="returns" aria-labelledby="returns-title">
              <h2 id="returns-title">Returns and exchanges</h2>
              {returns.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)}
            </section>
          )}

          <section id="age" aria-labelledby="age-title">
            <h2 id="age-title">Age policy</h2>
            <p>
              Everything we sell is for adults aged {site.minAge} and over, in store and online. Cannabis accessories are sold
              for use with legal products only.
            </p>
          </section>

          <section id="privacy" aria-labelledby="privacy-title">
            <h2 id="privacy-title">Privacy</h2>
            <p>
              Your cart, checkout and order details are handled by our store platform, Lightspeed, and are used to fill your
              order.
            </p>
            <p>
              This site remembers a few things in your own browser: that you confirmed your age, and the products you looked at
              recently, so you can find them again. That information stays on your device.
            </p>
            {(site.analytics?.googleId || site.analytics?.plausible) && (
              <p>
                We count visits with {site.analytics.googleId ? "Google Analytics" : "Plausible Analytics"} to see which pages
                are useful. It records things like the pages viewed and the type of device, not your name or contact details.
              </p>
            )}
            {site.emailSignup && (
              <p>
                If you join our email list or ask to hear when a product is back in stock, we keep your email address only for
                that, and you can ask us to remove it any time.
              </p>
            )}
          </section>

          <section id="contact" aria-labelledby="contact-title">
            <h2 id="contact-title">Questions</h2>
            <p>Questions about an order or a product? {contact}, or visit us at {site.address}.</p>
            <p><Link className="btn small" href="/shop">Back to the shop</Link></p>
          </section>
        </div>

        <aside className="panel about-visit" aria-labelledby="policies-toc">
          <h2 id="policies-toc">On this page</h2>
          <ul className="toc">
            {sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}
          </ul>
        </aside>
      </section>
    </>
  );
}
