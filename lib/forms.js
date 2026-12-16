// Sends a form to Netlify Forms from the browser. The forms are declared in public/__forms.html (Netlify only
// accepts forms it found in a static file at deploy time), and answers are posted to that file's address, which
// Netlify serves itself rather than handing to the Next.js pages. Submissions appear in Netlify: Project > Forms.
//
// `company` is a hidden "honeypot" field: people never fill it in, spam bots usually do, and Netlify drops those.
export async function sendForm(formName, fields) {
  const body = new URLSearchParams({ "form-name": formName, ...fields });
  const response = await fetch("/__forms.html", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!response.ok) throw new Error(`Form not sent (${response.status})`);
}

// A quick check before sending; the browser's own type="email" check runs first.
export const looksLikeEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || "").trim());
