// The bottle size of each cologne and perfume, e.g. "100ml", shown as a badge on its card.
// This file is copied from the Aces Fragrance site (GlowingThreads/aces-fragrance, lib/size.js), so both sites agree.
//
// How the size is decided, first match wins:
//   1. A product attribute named "Size" or "Volume" in Lightspeed. Use this to add or correct a size without code.
//   2. The product's name ("Royal Diadem 100ml").
//   3. Its description ("Format: Eau de Parfum, 50ml").
//   4. Its SKU in the list below.
// A product that matches none of these simply shows no size.

// Fragrances whose name and description give no size in Lightspeed. Each size was read off the bottle or box in
// the supplier's catalogue or product photo. The gift sets list the fragrance mist, then the shower gel.
const BY_SKU = {
  Q81017: "100ml", // Andalusian Orchard Bloom
  Q81015: "100ml", // Andalusian Orchard Rogue
  Q81016: "100ml", // Andalusian Orchard Summer
  Q81010: "100ml", // Elysian Fields Aqua
  Q81011: "100ml", // Elysian Fields Berry
  Q81009: "100ml", // Elysian Fields Blush
  Q81013: "100ml", // Elysian Fields Kiss
  Q81014: "100ml", // Elysian Fields Oriental
  Q81012: "100ml", // Elysian Fields Silk
  Q81023: "100ml", // Golden Circlet Ebony
  Q81026: "100ml", // Golden Circlet Glacier
  Q81025: "100ml", // Golden Circlet Kismet Kiss
  Q81024: "100ml", // Golden Circlet Patina
  Q81022: "100ml", // Golden Circlet Reign
  VL9059124: "100ml + 75ml", // Imperial Crest Gift Set
  Q81029: "100ml", // Monolith Echo
  Q81027: "100ml", // Monolith Layton
  Q81028: "100ml", // Monolith Pine
  Q81003: "100ml", // Mysteries Crown Adventure
  Q81001: "100ml", // Mysteries Crown Night
  Q81002: "100ml", // Mysteries Crown Sunrise
  VL9059115: "100ml + 75ml", // Ocean Gleam Gift Set
  Q81044: "90ml", // Rust Code
  Q81045: "90ml", // Rust Code Chill
  Q81006: "100ml", // Shadow Leap Instinct Green
  Q81005: "100ml", // Shadow Leap Prowl
  Q81004: "100ml", // Shadow Leap Savage
  Q81007: "100ml", // Shadow Leap Tobacco
  Q81031: "90ml", // Solar Drift Asalf
  Q81030: "100ml", // Solar Drift Aseel
  Q81020: "100ml", // Velvet Moon Breeze
  Q81019: "100ml", // Velvet Moon Dew
  Q81021: "100ml", // Velvet Moon Petal
  Q81018: "100ml", // Velvet Moon Sonata
};

function findMl(text) {
  const match = String(text || "").replace(/<[^>]*>/g, " ").match(/\b(\d{1,4}(?:\.\d+)?)\s?ml\b/i);
  return match ? `${match[1]}ml` : "";
}

// Returns e.g. "100ml", or "" when the size is not known, for a product object from the Ecwid API.
export function sizeOf(p) {
  const attribute = (p.attributes || []).find((a) => /^(size|volume)$/i.test(String(a.name || "").trim()));
  const value = String(attribute?.value || "").trim();
  if (value) return findMl(value) || value;
  return findMl(p.name) || findMl(p.description) || BY_SKU[String(p.sku || "").trim().toUpperCase()] || "";
}
