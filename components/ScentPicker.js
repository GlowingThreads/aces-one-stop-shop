import Link from "next/link";

// "Find your scent", shown at the top of the fragrance category: quick buttons for the well-known scents the
// shop has the most versions of, and a dropdown listing every one. Picking a scent shows only the fragrances
// inspired by it (lib/ecwid.js getProducts `scent`).
//
//   scents    [{ name, count }] from getScents(), most imitated first
//   current   the scent being shown, or ""
//   href      href(scent) builds the shop link for a scent ("" clears it), keeping the category, Men / Women
//             / Unisex filter and sort
//   hidden    the other filters as { name: value }, kept when the dropdown form is sent
const QUICK = 10; // how many quick buttons

export default function ScentPicker({ scents, current, href, hidden }) {
  if (!scents.length) return null;
  const quick = scents.filter((s) => s.count > 1).slice(0, QUICK);
  const known = scents.some((s) => s.name === current);

  return (
    <section className="scent-picker" aria-labelledby="scent-title">
      <div className="scent-head">
        <div>
          <h2 id="scent-title">Find your scent</h2>
          <p>Pick a fragrance you already love and see every version we carry.</p>
        </div>
        <form action="/shop" className="scent-form">
          {Object.entries(hidden).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
          <label htmlFor="scent" className="sr-only">Inspired by</label>
          <select id="scent" name="scent" defaultValue={known ? current : ""}>
            <option value="">All {scents.length} scents</option>
            {scents.map((s) => (
              <option key={s.name} value={s.name}>{s.name} ({s.count})</option>
            ))}
          </select>
          <button className="btn small" type="submit">Show</button>
        </form>
      </div>
      {quick.length > 0 && (
        <ul className="scent-chips">
          {quick.map((s) => {
            const on = s.name === current;
            return (
              <li key={s.name}>
                <Link href={href(on ? "" : s.name)} className={on ? "scent-chip on" : "scent-chip"} aria-current={on ? "page" : undefined}>
                  {s.name}
                  <span className="scent-count" aria-label={`${s.count} versions`}>{s.count}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
