// Colour choices for products that come in several colours but have one SKU in Lightspeed.
//
// How it works:
//  - Products listed in PICK_COLOUR show colour swatches on their page, plus a "If sold out" choice.
//    The pick is sent to Lightspeed through a text input field named "Colour" on the product, so it shows
//    on that item in the order. Add the field in Retail POS: Catalog > Products > the product >
//    Online customer input fields > + Add an input field, name it Colour, type Text Field.
//    Until the field exists, the page shows the "Colours vary" note instead (a colour would otherwise be lost).
//  - Products listed in COLOURS_VARY show a short "Colours vary" note and no picker.
//  - Products are looked up by SKU, the same code as in Retail POS.
//
// To change a product's colours, edit its list below. Colour names must be in SWATCHES to get a swatch;
// any other name still works and shows a neutral swatch with its name.

export const COLOUR_FIELD = "Colour";

// Swatch colour for each colour name. "Clear" is drawn as a see-through swatch.
export const SWATCHES = {
  Black: "#111214",
  Grey: "#7d8288",
  Silver: "linear-gradient(135deg, #f4f6f8, #a7adb5 55%, #e6e9ec)",
  Gold: "linear-gradient(135deg, #f7e08a, #b8892d 55%, #f3d77a)",
  White: "#f4f4f2",
  Clear: "linear-gradient(135deg, rgba(255,255,255,0.55), rgba(255,255,255,0.08) 60%, rgba(255,255,255,0.35))",
  Red: "#d23a32",
  Orange: "#ee7a22",
  Amber: "#c8811d",
  Yellow: "#f2cf2e",
  Lime: "#9ed93a",
  Green: "#2f9e4f",
  Mint: "#8fe0c0",
  Teal: "#1f9a96",
  "Light Blue": "#7cc4f0",
  Blue: "#2361d4",
  Purple: "#8a4fd0",
  Pink: "#f08ab8",
  Rainbow: "linear-gradient(135deg, #d23a32, #ee7a22 25%, #f2cf2e 45%, #2f9e4f 65%, #2361d4 85%, #8a4fd0)",
};

// SKU: colours, in the order shown. Checked by eye from the product photos (December 2026).
export const PICK_COLOUR = {
  "15875": ["Black", "Blue", "Green", "Purple", "Red"], // BrnTech Big Brn 710 Torch (BTECH710), colours as in the SBD catalog
  "17461": ["Black", "Blue", "Green", "Purple", "Red"], // BrnTech Lil' Brn 710 Torch, same colours as the Big Brn
  // China order, 12 Dec 2026: colours read from the HF Glass catalog photos (August 2026).
  "10518": ["Blue", "Black", "Green"], // HF102 14" 9mm Phoenix Beaker Bong
  "10517": ["Green", "Blue", "Grey"], // HF610 Wig Wag Accent Recycler (Style 6)
  "10509": ["Red", "Blue", "Green"], // PC14 Peak Pro Recycler
  "10508": ["Orange", "Teal", "Amber"], // PC04 Ball Peak Pro Top
  "10500": ["Blue", "Green", "Grey"], // HF619 Floating Ball Wig Wag Recycler (Style 5)
  "10499": ["Green", "White", "Clear"], // HF618 Wig Wag Colour Accented Recycler (Style 4)
  "10494": ["Blue", "Grey", "Green"], // HF614 Klien Wig Wag Accent Recycler (Style 2)
  "10491": ["Green", "Blue", "Grey"], // PHX1004 Cone Klien Recycler (Style 1)
  "10490": ["Blue", "Green", "Grey"], // HF401 8" Full Colour Recycler Dab Rig w/ Quartz Banger
  "10648": ["Blue", "Black", "Orange"], // PNC06 6" PhoenixStar Glycerin Coil Nectar Collector
  "10647": ["Rainbow", "Blue", "Orange"], // PNC13 6" PheonixStar Wig Wag Nectar Collector
  "18330": ["Pink", "Purple", "Black", "Blue", "Green"], // Aeris Bubbler
  "18237": ["Blue", "Green", "Yellow", "Purple"], // TRPY-01 Recycler
  "18143": ["Purple", "Blue", "White"], // TRPY-06 23" Trippy 4 Layer 8 Arm Perc Bong
  "18144": ["Purple", "Blue", "White"], // TRPY-07 18" Trippy Swiss Perc
  "18159": ["Silver", "Black", "Red", "Mint", "Blue"], // Yocan Cash 510 Battery
  "18153": ["Green", "Blue", "Grey", "Pink"], // HP40 Nectar Collector Kit w/ Titanium Nail & Dish
  "18149": ["Orange", "Amber", "Green"], // HG-13 5.5" Straw Dab Rig
  "18139": ["Black", "Blue", "Green"], // MDSA-16 23" 7mm Medusa Beaker Bong
  "18132": ["Green", "Yellow", "Teal", "Blue", "Orange", "Black"], // SF-04 16" Beaker Base Dual 8 Arm Perc
  "18131": ["Teal", "Green", "Orange", "Blue", "Red"], // SF-03 16.7" Double Tree 8 Arm Perc Bong
  "18130": ["Black", "Green", "Orange", "Blue"], // SF-02 16" Beaker Bong
  "18078": ["Black", "Purple", "Red", "Teal", "Blue"], // Yocan Draco
  "17924": ["Pink", "Yellow", "Blue", "Gold", "Silver", "Black"], // Yocan Katana Torch
  "17835": ["Pink", "Green", "Blue"], // PHX897 Glycerin Bubbler
  "17834": ["Green", "Blue", "Black"], // OG221 Colorful Bird Rig
  "17612": ["Light Blue", "Blue", "Green"], // Pulsar WigWag Rig (Small)
  "17311": ["Blue", "Black", "Green"], // 18" 7mm Medusa Beaker Bong (MDSA-02)
  "17297": ["Black", "Green", "Blue"], // Medusa Build-A-Bong Freezable Glycerin Perc (MID-MDSA-03)
  "17296": ["Green", "Black", "Blue"], // Medusa Build-A-Bong Middle Tree Perc (MID-MDSA-02)
  "17295": ["Green", "Black", "Blue"], // Medusa Build-A-Bong Middle Grid Perc (MID-MDSA-01)
  "17294": ["Black", "Blue", "Green"], // Medusa Build-A-Bong Thick Beaker Base (BASE-MDSA-04)
  "17293": ["Black", "Blue", "Green"], // Medusa Build-A-Bong Base Cone Perc (BASE-MDSA-03)
  "17292": ["Green", "Blue", "Black"], // Medusa Build-A-Bong Base DBL Tree Perc (BASE-MDSA-02)
  "17291": ["Black", "Green", "Blue"], // Medusa Build-A-Bong Base Stemline Perc (BASE-MDSA-01)
  "17285": ["Blue", "Red", "Pink", "Green"], // 10mm Silk Glass Beaker w/ Ashcatcher (SILK-01)
  "17282": ["Green", "Blue"], // 17" 7mm Trippy Glass Stemline Triple Diffused Perc (TRPY-05)
  "17280": ["Blue", "Green", "Purple"], // 17' Trippy Glass Straight Tube (TRPY-03)
  "17229": ["Yellow", "Green", "Pink", "Purple"], // LG275
  "17067": ["Black", "Silver", "Green", "Blue", "Red", "Purple"], // Yocan Flat 510 Battery
  "16727": ["Blue", "Green", "Purple"], // TRPY-02 Trippy Beaker 16"/9mm
  "16715": ["Green", "Pink", "Purple", "Blue"], // SP60 17" 5mm Inline Perc
  "16702": ["Black", "Blue", "Green"], // MDSA-12-B Medusa 18" Beaker Cone Perc Bong
  "16322": ["Black", "Silver", "Green", "Blue", "Gold", "Red"], // Yocan Orbit
  "16300": ["Blue", "Pink", "Teal"], // OG-579 Thick Base Recycler
  "15942": ["Pink", "Clear", "Purple", "Green"], // HG-02 9.5" Incycler w/Matrix Perc
  "15937": ["Blue", "Green", "Black"], // MDSA-09 Medusa 8"/5mm Torus
  "15935": ["Black", "Blue", "Green"], // MDSA-07 Medusa 12"/9mm Beaker Bong
  "15934": ["Black", "Green", "Blue"], // MDSA-06 Medusa 14"/5mm Straight Tube w/Honeycomb & 2X 6 Arms Perc
  "10506": ["Black", "Blue", "Pink", "Green"], // PC01 Peak Top
  "10488": ["Grey", "Green", "Blue", "Amber"], // PNC14 6" Nectar Collector Kit w/ Bubbler
  "10479": ["Red", "Blue", "Yellow", "Green"], // NC05 7.5" Glycerin Nectar Collector w/ Tip
  "10478": ["Green", "Yellow", "Red", "Blue", "Purple"], // NC04 6.6" Glycerin Nectar Collector w/ Tip
  "10477": ["Clear", "Blue", "Green", "Pink"], // NC02 6.7" Glass Nectar Collector w/ Tip
  "10476": ["Clear", "Green", "Blue"], // HP41 Nectar Collector Kit w/ Titanium Nail & Dish
  "10252": ["Pink", "Yellow", "Blue", "Silver", "Black"], // Yocan Gavin
  "10189": ["Black", "Silver", "Blue", "Red"], // Yocan Phaser Nectar Collector
  "10105": ["Pink", "Yellow", "Blue", "Black"], // Yocan Diablo Torch
  "10087": ["Gold", "Blue", "Black"], // 18” Holographic Rainbow Bong
};

// SKUs of cheaper products that come in several colours: the store picks one.
export const COLOURS_VARY = new Set([
  "10480", // WP363 10" Kitty Decal Beaker Bong (decal designs vary)
  "18194", // A01 Diamond Bong Bowl
  "18193", // A09 Wig Wag Bong Bowl
  "18145", // BB-TRPY-05 14mm Trippy Bowl w/ Horn
  "18133", // SF-06 8" Beaker Bong
  "18129", // SF-01 12" Beaker Bong
  "17843", // PAC09-1 Ashcatcher 45
  "17841", // PHX761-2 Dab Tool w/ Silicone Colored Tip
  "17825", // SA67 Clear Colour Edge Bowl
  "17308", // Trippy Glass Bowl w/Mushroom (BB-TRPY-03)
  "17306", // Trippy Glass Bowl w/ Horn (BB-TRPY-02)
  "17303", // Trippy Glass Bowl w/ Flower Implosion (BB-TRPY-01)
  "17286", // Silk Glass Ashcatcher 45 (AC-SILK-01)
  "17284", // Medusa Ashcatcher 14mm, 45 (AC-MDSA-01)
  "17087", // BB22 Two-Tone Frit Bong Bowl
  "16726", // AC-TRPY-01 Trippy Ash Catcher 45/14mm
  "16710", // CGR-14-18 Mix Color 14/18 Gromet Adapter
  "15123", // BB17 14mm Bong Bowl
  "10503", // PSA112 14mm Colour Rod Bowl w/ Horn
  "10501", // PAC14 14mm 45 Ash Catcher w/ 6 Arm Tree Perc
  "10475", // HP42 Nectar Straw
  "10415", // Spiral Bubble Trap Cap BC012
  "10414", // Spiral Bubble Cap BC05
  "10406", // Fumed Bubble Cap BC019
  "10405", // Bubble Trap Cap BC017
  "10404", // Multi Colour Cap BC014
  "10402", // Frit Cap BC010
  "10401", // Dot Tech Cap BC011
  "10291", // BB-MDSA-04 14mm Medusa Funnel Bowl
  "10216", // BB12 Bowl w/ Horn
  "10215", // MDSA-05 Bucket Bowl
  "10177", // A13 Holographic Rainbow Bong Bowl
  "10050", // Medusa Ashcatcher 14mm (AC-MDSA-03)
]);

// Per-product swatch shades, for when a colour name means something lighter or darker than the shared swatch.
// SKU: { colour name: CSS colour }. Names not listed fall back to SWATCHES.
export const SWATCH_SHADES = {
  "15875": { Blue: "#49b4ea", Green: "#a6e6cc", Purple: "#4c4fd4" }, // BrnTech Big Brn 710: sky blue, mint, blue-violet
  "17461": { Blue: "#2fa6e3", Green: "#5fd39a", Purple: "#3f45c9" }, // BrnTech Lil' Brn 710: sky blue, mint, blue-violet
};

// What the product page should do about colour for this product:
//   { mode: "pick", colours: [...], shades }  show swatches (only when the product has the Colour input field)
//   { mode: "vary" }                  show the "Colours vary" note
//   null                              nothing
export function colourSetup(sku) {
  const key = String(sku || "").trim();
  if (PICK_COLOUR[key]) return { mode: "pick", colours: PICK_COLOUR[key], shades: SWATCH_SHADES[key] || null };
  if (COLOURS_VARY.has(key)) return { mode: "vary" };
  return null;
}
