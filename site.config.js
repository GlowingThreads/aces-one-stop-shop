// Edit the placeholders below. Everything on the site reads from this file.

// The address from the environment, unless it is missing or Netlify's own *.netlify.app address.
function siteUrl(fromEnv, domain) {
  const value = String(fromEnv || "").trim().replace(/\/+$/, "");
  return value && !/\.netlify\.app$/i.test(value) ? value : domain;
}
const site = {
  name: "Ace's One Stop Shop",
  storeId: process.env.NEXT_PUBLIC_ECWID_STORE_ID || "",
  publicToken: process.env.ECWID_PUBLIC_TOKEN || "",
  // Host of the storefront script, taken from the "custom code" snippet in your Lightspeed admin.
  scriptHost: "app.business.shop",
  // The site's official address, used for links in search engines, the sitemap and shared links.
  // NEXT_PUBLIC_SITE_URL can override it, except with a *.netlify.app address: that is only Netlify's
  // backup address for the same site, and search engines should credit the real domain.
  url: siteUrl(process.env.NEXT_PUBLIC_SITE_URL, "https://acesonestopshop.com"),
  currency: "CAD",
  minAge: 19,
  city: "Edmonton, Alberta",
  address: "8927E 82 Avenue, Edmonton, AB T6C 0Z2", // shown on every page; must match the merchant account application
  // What the embedded maps and "Get directions" link search for. Kept in the form Google Maps recognises,
  // so the pin lands on the store even though the displayed address above is written differently.
  mapAddress: "8927 82 Ave NW, Edmonton, AB T6C 0Z2",
  phone: "(780) 757-3420",
  email: "acesonestopshopyeg@gmail.com", // shown in the footer and on Find Us
  // How online orders are paid for and delivered. Shown above checkout on the cart page and in the cart drawer.
  // Keep these in step with Lightspeed: Online > Settings > Payments, and Online > Settings > Shipping and pickup.
  checkout: {
    paymentEmail: "acesonestopshopyeg@gmail.com", // where Interac e-Transfers are sent
    shipping: [
      { name: "Standard shipping", detail: "Canada Post, anywhere in Canada", price: "$15" },
      { name: "Expedited shipping", detail: "Canada Post, anywhere in Canada", price: "$20" },
      { name: "Pickup in store", detail: "Ready once your payment arrives", price: "Free" },
    ],
  },
  // Your Google Business Profile. Used for the "hours on Google" link.
  googleUrl: "https://share.google/76OWNjN8PvT4TNC8y",
  // Your Google rating, shown as stars on the home page. Update these two numbers by hand now and then.
  google: { rating: 4.8, reviews: 399 },
  // Photos of the store for the About page, e.g. ["/store/front.jpg", "/store/counter.jpg"].
  // Put the files in public/store/ and list them here; the section appears once there is at least one.
  photos: [],
  // Opening hours, one line each, e.g. ["Monday to Thursday", "10am to 9pm"].
  // If this list is emptied the site links to Google for today's hours instead.
  hours: [["Every day", "9:30am to 11pm"]],
  // The same hours in the short form search engines read (days, then 24-hour times). Keep in step with the list above.
  hoursForSearch: "Mo-Su 09:30-23:00",
  // Category names to show differently on this site only. Lightspeed keeps the real name, so other sites
  // that read the same category by name (the Aces Fragrance site reads "Ace's Fragrance") are unaffected.
  categoryLabels: { "Ace's Fragrance": "Colognes and Perfumes", "510 Batterys": "510 Batteries" },
  // How the shop page groups its categories. Each group is a heading in the category menu, with its
  // categories listed in the order written here. Use the Lightspeed name or the display name above.
  // Any category not listed shows under "More" at the end, so new Lightspeed categories still appear.
  // Handmade heady glass: a Lightspeed category, ideally with one subcategory per artist. Its products are kept
  // out of the main shop and shown only on the Heady Glass page, and only once they have a photo in Lightspeed.
  headyCategory: "Heady Glass",
  // Artist pieces picked up by their Lightspeed Brand, without needing the Heady Glass category: products with one
  // of these Brands priced at headyMinPrice or more go to the Heady Glass page. Cheaper "Heady" items (pendants,
  // terp pearls, small pieces) are left alone and stay wherever they are now, main shop included.
  headyBrands: ["Heady"],
  headyMinPrice: 100,
  categoryGroups: [
    { name: "Glass", categories: ["Bongs", "Rigs", "Nectar Collectors", "Glass Accessories"] },
    { name: "Vaporizers", categories: ["Dry Herb Vaporizers", "E-Rigs and Accessories", "510 Batteries", "Vaporizer Parts"] },
    { name: "Accessories", categories: ["Grinders", "Torches and Lighters", "Dab Accessories", "Smoking Accessories", "Storage", "Scales", "Cleaning", "Detox Products"] },
    { name: "Fragrance", categories: ["Colognes and Perfumes"] },
  ],
  // The category that gets Men / Women / Unisex filters, built from lib/fragrance-audience.js rather than
  // real Lightspeed subcategories (so the Aces Fragrance site's collections stay as they are).
  audienceCategory: "Ace's Fragrance",
  // Home page "Popular scents" row: Lightspeed product IDs to show first, in this order, e.g. [878005049].
  // Left empty (or short), the row fills itself with one bottle per well-known scent, most imitated first.
  homeFragrances: [],
  // The "New" tag on product cards: the `count` most recently added products, if added in the last `days` days.
  // Set to false to turn the tag off.
  newProducts: { count: 12, days: 30 },
  // Kept off the website (they stay in Lightspeed). See lib/hidden.js for how this works.
  hiddenCategories: ["Candles, Sprays and Incense", "Papers and Wraps"], // category names; their subcategories are hidden too
                                           // (categories with no products to show are also left off automatically)
  hideRollingSupplies: true,               // papers, wraps, cones, tips, rollers, filters, trays, ashtrays,
                                           // roach clips, pokers, doob tubes, RAW merch, backflow incense cones and burners
  hideCandlesAndSprays: true,              // candles, odour sprays, air fresheners and incense, wherever they are filed
  hideOutOfStock: true,                    // products with no stock left (all variations sold out) disappear until restocked
  hideSnacksAndDrinks: true,               // candy, chips, chocolate, noodles and drinks
  hiddenProducts: [
    872271941, // Munchies v4 (snack)
    872291919, // in-store "Geekbar Pulse 2": its photos show the Pulse X; replaced online by the flavour version
  ],                                       // Lightspeed product IDs to hide regardless of the rules
  shownProducts: [],                       // product IDs to show even if a rule would hide them
  // Customer quotes for the home page, copied word for word from your Google reviews, e.g.
  // { quote: "Huge selection and friendly staff.", name: "Sam K.", rating: 5 }. The section stays hidden while empty.
  reviews: [],
  // Store policies, shown on the Policies page (/policies). The payment, shipping, pickup and age sections are built
  // from the settings above. Write your returns and exchanges terms here; that section only appears once it is set.
  policies: {
    returns: "",
  },
  // Visitor statistics. Fill in one (or both) to turn it on; nothing is loaded while both are empty.
  //   googleId   a Google Analytics 4 measurement ID, e.g. "G-ABC123XYZ"
  //   plausible  your site's domain in Plausible Analytics, e.g. "acesonestopshop.com"
  analytics: { googleId: "", plausible: "" },
  // The "New arrivals by email" sign-up in the footer. Sign-ups, and "tell me when it is back" requests from
  // sold-out product pages, arrive in Netlify: Project > Forms. Set to false to remove the sign-up.
  emailSignup: true,
  // Home page: the line under the store name, and the three "what we carry" blocks. Edit freely.
  tagline: "Glassware, smoking accessories and nicotine vapes under one roof. Browse the range online or stop by the store.",
  highlights: [
    { icon: "glass", title: "Glassware", text: "Hand pipes, water pipes, bubblers and dab rigs, from everyday pieces to detailed showpieces." },
    { icon: "tools", title: "Accessories", text: "Grinders, torches, storage, scales and the small parts that keep a collection in good order." },
    { icon: "vape", title: "Vapes", text: "Nicotine vape devices, disposables, pods and e-liquid for adult customers." },
  ],
};
export default site;
