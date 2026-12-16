"use client";
import { useEffect, useRef, useState } from "react";
import AddToCart from "./AddToCart";
import { COLOUR_FIELD, SWATCHES } from "../lib/colours";

// The buying panel on a product page: option pickers (size, colour and so on), quantity, live price and stock.
// Option names and values are sent to Ecwid exactly as they are set up in Lightspeed.
//
// Colour swatches (lib/colours.js): a product listed there whose Lightspeed product has a text input field named
// "Colour" shows swatches and an "If sold out" choice instead of the plain text box. Both answers are written into
// that field, e.g. "Blue (if sold out: closest match)", so they appear on the item in the order. A listed product
// without the field, or one marked "colours vary", shows a short note instead.

const PICK_ONE = ["SELECT", "RADIO", "SIZE"];
const TEXT_TYPES = ["TEXTFIELD", "TEXTAREA"];

// The "If sold out" choices. The second-choice entries are added per product from its own colours.
const CLOSEST = "closest match";
const CONTACT = "contact me before shipping";

function firstSelection(options) {
  const selected = {};
  for (const o of options) {
    if (o.type === "CHECKBOX") selected[o.name] = [];
    else if (PICK_ONE.includes(o.type)) selected[o.name] = o.choices?.[o.defaultChoice]?.text ?? "";
    else selected[o.name] = "";
  }
  return selected;
}

function Swatch({ name, shades }) {
  const fill = shades?.[name] || SWATCHES[name];
  return <span className={fill ? "swatch" : "swatch none"} style={fill ? { background: fill } : undefined} aria-hidden="true" />;
}

export default function ProductBuy({ product: p, currency }) {
  // File-upload options cannot be filled in here, so they are not shown.
  const options = (p.options || []).filter((o) => o.type !== "FILES");
  const [selected, setSelected] = useState(() => firstSelection(options));
  const [quantity, setQuantity] = useState(1);
  const [showMissing, setShowMissing] = useState(false);
  const [bar, setBar] = useState(false);
  const [colour, setColour] = useState("");
  const [backup, setBackup] = useState(CLOSEST);
  const panel = useRef(null), row = useRef(null);

  // Colour swatches only run when the product has somewhere in Lightspeed to put the answer.
  const colourField = options.find((o) => TEXT_TYPES.includes(o.type) && o.name.trim().toLowerCase() === COLOUR_FIELD.toLowerCase());
  const colours = p.colours?.mode === "pick" && colourField ? p.colours.colours : null;
  const coloursVary = Boolean(p.colours) && !colours;
  const isColourField = (o) => Boolean(colours) && o === colourField;

  const set = (name, value) => {
    setSelected((old) => ({ ...old, [name]: value }));
    // Lets the photo gallery switch to the photo for this choice (see components/Gallery.js).
    // The full list of choices, including sold-out ones the page leaves out, so photos still line up by order.
    const o = options.find((x) => x.name === name);
    const choices = o?.allChoices || (o?.choices || []).map((c) => c.text);
    window.dispatchEvent(new CustomEvent("product:choice", { detail: { name, value, choices } }));
  };
  const format = (n) => new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(n);

  // A variation ("combination" in Ecwid) matches when all of its option values are the ones selected.
  const variation = (p.combinations || []).find((c) => (c.options || []).every((o) => selected[o.name] === o.value));

  // Price: a variation with its own price wins. Otherwise add up the price modifiers of the chosen options.
  let price = p.price;
  if (variation?.price != null && variation.price !== p.price) {
    price = variation.price;
  } else {
    for (const o of options) {
      const chosen = [].concat(selected[o.name]);
      for (const choice of o.choices || []) {
        if (!chosen.includes(choice.text) || !choice.priceModifier) continue;
        price += choice.priceModifierType === "PERCENT" ? (p.price * choice.priceModifier) / 100 : choice.priceModifier;
      }
    }
  }
  const priceText = price === p.price && p.priceFormatted ? p.priceFormatted : format(price);
  const inStock = variation ? variation.inStock !== false : p.inStock;

  const isEmpty = (o) => {
    if (isColourField(o)) return !colour;
    return o.type === "CHECKBOX" ? selected[o.name].length === 0 : !selected[o.name];
  };
  // With swatches showing, a colour is always needed, even if the field is not marked required in Lightspeed.
  const missing = options.filter((o) => (o.required || isColourField(o)) && isEmpty(o)).map((o) => o.name);

  // What goes into the Colour field, e.g. "Blue (if sold out: second choice Green)".
  const colourText = colour ? `${colour} (if sold out: ${backup})` : "";

  // Only send options that have a value.
  const chosenOptions = Object.fromEntries(
    options.filter((o) => !isEmpty(o)).map((o) => [o.name, isColourField(o) ? colourText : selected[o.name]]),
  );

  const extra = (choice) => {
    if (!choice.priceModifier) return "";
    const amount = choice.priceModifierType === "PERCENT" ? `${Math.abs(choice.priceModifier)}%` : format(Math.abs(choice.priceModifier));
    return ` (${choice.priceModifier > 0 ? "+" : "-"}${amount})`;
  };

  // Stops the add and points out what is missing when a required option has not been chosen.
  const check = () => {
    setShowMissing(missing.length > 0);
    if (missing.length) panel.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    return missing.length === 0;
  };

  const pickColour = (name) => {
    setColour(name);
    // Show this colour's photo, the same way option choices do (see components/Gallery.js).
    window.dispatchEvent(new CustomEvent("product:choice", { detail: { name: COLOUR_FIELD, value: name, choices: colours } }));
    // A second choice that is now the first choice no longer makes sense.
    if (backup === `second choice ${name}`) setBackup(CLOSEST);
  };

  // Phones: once the main button has scrolled up past the top of the screen, a slim bar with the price and button
  // stays at the bottom. It stays hidden while the button is still further down the page (e.g. while looking at
  // the photos), so it never covers the product's name and price on the way in.
  useEffect(() => {
    if (!row.current) return;
    const watch = new IntersectionObserver(([entry]) => setBar(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    watch.observe(row.current);
    return () => watch.disconnect();
  }, []);

  return (
    <>
    <div className="buy" ref={panel}>
      <p className="price big" aria-live="polite">{priceText}</p>
      <p className={inStock ? "stock" : "stock out"}>{inStock ? "In stock" : "Out of stock"}</p>

      {colours && (
        <div className="colour-pick">
          <fieldset className="swatches">
            <legend>
              {COLOUR_FIELD}{colour ? <span className="chosen">: {colour}</span> : <span className="req"> (required)</span>}
            </legend>
            {colours.map((name) => (
              <label key={name} className={colour === name ? "swatch-pick on" : "swatch-pick"} title={name}>
                <input type="radio" name="colour-pick" value={name} checked={colour === name} onChange={() => pickColour(name)} />
                <Swatch name={name} shades={p.colours?.shades} />
                <span className="swatch-name">{name}</span>
              </label>
            ))}
          </fieldset>
          <div className="field">
            <label htmlFor="colour-backup">If that colour is sold out</label>
            <select id="colour-backup" value={backup} onChange={(e) => setBackup(e.target.value)}>
              <option value={CLOSEST}>Closest match, we choose</option>
              {colours.filter((name) => name !== colour).map((name) => (
                <option key={name} value={`second choice ${name}`}>Second choice: {name}</option>
              ))}
              <option value={CONTACT}>Contact me before shipping</option>
            </select>
          </div>
          <p className="fine">Glass is made by hand, so colours can vary slightly from the photos.</p>
        </div>
      )}
      {coloursVary && (
        <p className="fine colour-note">Colours vary. We pick one for you; call us if you would like a particular colour.</p>
      )}

      {options.map((o) => {
        if (isColourField(o)) return null; // shown as swatches above
        const id = `opt-${o.name.replace(/\W+/g, "-")}`;
        const label = <>{o.name}{o.required && <span className="req"> (required)</span>}</>;

        if (o.type === "SELECT") return (
          <div className="field" key={o.name}>
            <label htmlFor={id}>{label}</label>
            <select id={id} value={selected[o.name]} onChange={(e) => set(o.name, e.target.value)}>
              <option value="">Choose</option>
              {o.choices.map((c) => <option key={c.text} value={c.text}>{c.text}{extra(c)}</option>)}
            </select>
          </div>
        );

        if (o.type === "RADIO" || o.type === "SIZE" || o.type === "CHECKBOX") {
          const many = o.type === "CHECKBOX";
          return (
            <fieldset className="pills" key={o.name}>
              <legend>{label}</legend>
              {o.choices.map((c) => {
                const on = many ? selected[o.name].includes(c.text) : selected[o.name] === c.text;
                const toggle = () =>
                  set(o.name, many ? (on ? selected[o.name].filter((t) => t !== c.text) : [...selected[o.name], c.text]) : c.text);
                return (
                  <label key={c.text} className={on ? "pill on" : "pill"}>
                    <input type={many ? "checkbox" : "radio"} name={id} checked={on} onChange={toggle} />
                    {c.text}{extra(c)}
                  </label>
                );
              })}
            </fieldset>
          );
        }

        // TEXTFIELD, TEXTAREA and DATE
        const Input = o.type === "TEXTAREA" ? "textarea" : "input";
        return (
          <div className="field" key={o.name}>
            <label htmlFor={id}>{label}</label>
            <Input id={id} type={o.type === "DATE" ? "date" : "text"} value={selected[o.name]} onChange={(e) => set(o.name, e.target.value)} />
          </div>
        );
      })}

      <div className="buy-row" ref={row}>
        <div className="field qty">
          <label htmlFor="qty">Quantity</label>
          <div className="stepper">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1}>−</button>
            <input
              id="qty" type="number" inputMode="numeric" min="1" max="99" value={quantity}
              onChange={(e) => setQuantity(Math.min(99, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
            />
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((q) => Math.min(99, q + 1))} disabled={quantity >= 99}>+</button>
          </div>
        </div>
        <AddToCart
          id={p.id} name={p.name} large options={chosenOptions} quantity={quantity} disabled={!inStock}
          check={check}
        />
      </div>
      {showMissing && missing.length > 0 && (
        <p className="error" role="alert">Please choose: {missing.join(", ")}.</p>
      )}
    </div>
    {/* Hidden from the tab order and screen readers while off screen; it repeats the button above. */}
    <div className={bar ? "buybar show" : "buybar"} aria-hidden={!bar} inert={!bar}>
      <p><span>{p.name}</span><strong>{priceText}</strong></p>
      <AddToCart id={p.id} name={p.name} options={chosenOptions} quantity={quantity} disabled={!inStock} check={check} />
    </div>
    </>
  );
}
