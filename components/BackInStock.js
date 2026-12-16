"use client";
import { useState } from "react";
import { sendForm, looksLikeEmail } from "../lib/forms";

// "Tell me when it is back", on a sold-out product's page. The request is saved to Netlify Forms
// (form "back-in-stock", see lib/forms.js) with the product's name, ID and address, so the store can email the
// customer when it is restocked.
export default function BackInStock({ id, name, url }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | invalid | sending | done | error

  const submit = async (e) => {
    e.preventDefault();
    if (!looksLikeEmail(email)) { setState("invalid"); return; }
    setState("sending");
    try {
      await sendForm("back-in-stock", {
        email: email.trim(),
        product: name,
        "product-id": String(id),
        "product-url": url,
        company: e.currentTarget.company.value,
      });
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <section className="restock" aria-labelledby="restock-title">
      <h2 id="restock-title">Sold out for now</h2>
      {state === "done" ? (
        <p role="status">Thanks. We will email <strong>{email.trim()}</strong> when {name} is back in stock.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <label htmlFor="restock-email">Leave your email and we will let you know when it is back.</label>
          <div className="signup-row">
            <input
              id="restock-email" type="email" name="email" autoComplete="email" placeholder="you@example.com" required
              value={email} onChange={(e) => { setEmail(e.target.value); if (state !== "sending") setState("idle"); }}
              aria-invalid={state === "invalid" || undefined}
            />
            <input className="hp" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button className="btn small" type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending" : "Notify me"}</button>
          </div>
          {(state === "invalid" || state === "error") && (
            <p className="signup-msg bad" role="alert">
              {state === "invalid" ? "Please enter a full email address." : "That did not go through. Please try again in a moment."}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
