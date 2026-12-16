import site from "../site.config";
import Icon from "./Icon";

// Why it is safe and easy to order: payment, shipping, pickup and the Google rating. Everything comes from
// site.config.js (checkout and google), so it stays in step with the cart page's "How ordering works".
//
// Shown in the cart drawer, on the cart page and under the buying panel on product pages.
// `compact` is the slimmer two-column version used in the cart drawer.

// The cheapest paid shipping option, e.g. "$15", or "".
function shippingFrom(options) {
  const prices = options
    .map((o) => ({ text: o.price, value: Number(String(o.price).replace(/[^\d.]/g, "")) }))
    .filter((p) => p.value > 0)
    .sort((a, b) => a.value - b.value);
  return prices[0]?.text || "";
}

export function trustItems() {
  const shipping = site.checkout?.shipping || [];
  const from = shippingFrom(shipping);
  const pickup = shipping.find((s) => /pick ?up/i.test(s.name));
  const items = [];
  if (site.checkout?.paymentEmail) items.push({ icon: "pay", title: "Interac e-Transfer", text: "Pay after you order" });
  if (shipping.some((s) => !/pick ?up/i.test(s.name))) {
    items.push({ icon: "truck", title: "Ships across Canada", text: from ? `Canada Post from ${from}` : "Canada Post" });
  }
  if (pickup) items.push({ icon: "store", title: `${/free/i.test(pickup.price) ? "Free p" : "P"}ickup in store`, text: site.city.split(",")[0] });
  if (site.google?.rating) items.push({ icon: "star", title: `${site.google.rating} on Google`, text: `${site.google.reviews} reviews` });
  return items;
}

export default function TrustStrip({ compact = false }) {
  const items = trustItems();
  if (!items.length) return null;
  return (
    <ul className={compact ? "trust compact" : "trust"} aria-label="Ordering from us">
      {items.map((i) => (
        <li key={i.title}>
          <Icon name={i.icon} />
          <span><strong>{i.title}</strong>{i.text}</span>
        </li>
      ))}
    </ul>
  );
}
