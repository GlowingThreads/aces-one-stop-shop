// The well-known fragrance each cologne or perfume is inspired by, read from its Lightspeed description, so
// shoppers can spot a scent they recognise ("Royal Diadem 100ml", inspired by Lattafa Khamrah).
//
// Nothing changes in Lightspeed: the product names stay as they are (receipts, the till and the Aces Fragrance
// site are unaffected), and the website shows the "Inspired by" line under each fragrance's name.
//
// Lightspeed descriptions end with a line such as
//   "Inspired by Lattafa Perfumes Khamrah, 2022"
//   "<p><em>Inspired by Louis Vuitton Ombre Nomade, 2018</em></p>"
// A new fragrance gets the label by itself as long as its description has that line, plus a "Format:",
// "Scent family" or "Top notes" line (which is what marks it as a fragrance, so that an unrelated product
// whose description happens to say "inspired by ..." is not labelled).

const FRAGRANCE = /\b(format|scent family|top notes)\s*:/i;
const MAX_LENGTH = 70; // anything longer is not a fragrance name, so it is not shown

// HTML to plain text, keeping paragraph and line breaks as new lines so the label stops where its line does.
function toText(html) {
  return String(html || "")
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&(apos|#0*39|#x0*27|rsquo|lsquo);/gi, "'")
    .replace(/&(quot|#0*34|ldquo|rdquo);/gi, '"')
    .replace(/&ndash;|&mdash;/gi, "-")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

// Shortens what follows "Inspired by" into a tidy label:
//   "Lattafa Perfumes Khamrah, 2022"                    -> "Lattafa Khamrah"
//   "Kayali Fragrances Vanilla Candy Rock Sugar | 42, 2024" -> "Kayali Vanilla Candy Rock Sugar 42"
//   "Giorgio Armani Armani Privé Oud Royal, 2010"       -> "Giorgio Armani Privé Oud Royal"
//   "Chanel Bleu de Chanel Eau de Toilette, 2010"       -> "Chanel Bleu de Chanel"
function tidy(raw) {
  let s = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\s.,;:]+$/, "")
    .replace(/,\s*(19|20)\d{2}$/, "") // the release year
    .replace(/\b(Perfumes|Fragrances)\b\s+/i, "") // "Lattafa Perfumes", "Kayali Fragrances"
    .replace(/\s*\|\s*/g, " ") // Kayali's "Vanilla 28" numbering, written "| 28"
    // A brand repeated at the start of the scent's name ("Giorgio Armani Armani Privé"), but not a word
    // repeated later in a name ("Bade'e Al Oud Oud for Glory").
    .replace(/^((?:\S+ ){0,2}?)(\p{L}+) \2(?=\s|$)/iu, "$1$2")
    .replace(/\s+(Eau de (Parfum|Toilette)|Extrait de Parfum)( Intense)?$/i, "") // the concentration
    .trim();
  return s.length > 0 && s.length <= MAX_LENGTH ? s : "";
}

// Returns e.g. "Lattafa Khamrah" for a fragrance whose description names what it is inspired by, else "".
export function inspiredBy(description) {
  const text = toText(description);
  if (!FRAGRANCE.test(text)) return "";
  const match = text.match(/\binspired by\s+([^\n]+)/i);
  return match ? tidy(match[1]) : "";
}
