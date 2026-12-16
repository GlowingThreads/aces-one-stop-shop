import Link from "next/link";
import site from "../../site.config";
import EcwidCart from "../../components/EcwidCart";
import PageHero from "../../components/PageHero";
import CopyText from "../../components/CopyText";
import TrustStrip from "../../components/TrustStrip";

export const metadata = { title: "Cart and checkout", robots: { index: false } };

// Explains payment and delivery before the customer starts Lightspeed's checkout, so the
// e-Transfer step after ordering is not a surprise. Values come from site.config.js (checkout).
function HowOrderingWorks() {
  const { paymentEmail, shipping } = site.checkout || {};
  if (!paymentEmail) return null;
  return (
    <aside className="panel order-howto" aria-labelledby="howto-title">
      <h2 id="howto-title">How ordering works</h2>
      <ol className="howto-steps">
        <li>
          <strong>Place your order below.</strong> Choose <em>Interac e-Transfer</em> as the payment method. You will get an
          order number on the confirmation page and by email.
        </li>
        <li>
          <strong>Send an Interac e-Transfer</strong> for your order total to
          <span className="howto-email">
            <a href={`mailto:${paymentEmail}`}>{paymentEmail}</a>
            <CopyText text={paymentEmail} label="Copy email" />
          </span>
        </li>
        <li>
          <strong>Put your order number in the e-Transfer message</strong> so we can match your payment.
        </li>
        <li>
          <strong>We ship or set aside your order</strong> once the payment arrives.
        </li>
      </ol>
      {shipping?.length > 0 && (
        <>
          <h3 className="howto-sub">Delivery</h3>
          <ul className="howto-ship">
            {shipping.map((s) => (
              <li key={s.name}>
                <span>
                  <strong>{s.name}</strong>
                  {s.detail && <small>{s.detail}</small>}
                </span>
                <b>{s.price}</b>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

export default function Cart() {
  return (
    <>
      <PageHero eyebrow="Secure checkout" title="Cart and checkout" />
      <section className="wrap section">
        {site.storeId ? (
          <>
            <TrustStrip />
            <HowOrderingWorks />
            <EcwidCart />
          </>
        ) : (
          <div className="notice">
            <p>Checkout is available once the Lightspeed store is connected.</p>
            <Link className="btn small ghost" href="/shop">Back to shop</Link>
          </div>
        )}
      </section>
    </>
  );
}
