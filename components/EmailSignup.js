"use client";
import { useState } from "react";
import { sendForm, looksLikeEmail } from "../lib/forms";

// "New arrivals by email": a one-field sign-up, saved to Netlify Forms (form "newsletter", see lib/forms.js).
// Shown in the footer while site.config.js emailSignup is on.
export default function EmailSignup() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | done | error

  const submit = async (e) => {
    e.preventDefault();
    if (!looksLikeEmail(email)) { setState("invalid"); return; }
    setState("sending");
    try {
      await sendForm("newsletter", { email: email.trim(), company: e.currentTarget.company.value });
      setState("done");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return <p className="signup-done" role="status">Thanks, you are on the list. Watch your inbox for new arrivals.</p>;
  }
  return (
    <form className="signup" onSubmit={submit} noValidate>
      <label htmlFor="signup-email">Get new arrivals and deals by email</label>
      <div className="signup-row">
        <input
          id="signup-email" type="email" name="email" autoComplete="email" placeholder="you@example.com" required
          value={email} onChange={(e) => { setEmail(e.target.value); if (state !== "sending") setState("idle"); }}
          aria-invalid={state === "invalid" || undefined} aria-describedby="signup-help"
        />
        {/* Honeypot: hidden from people, often filled in by spam bots (see lib/forms.js). */}
        <input className="hp" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <button className="btn small" type="submit" disabled={state === "sending"}>{state === "sending" ? "Joining" : "Join"}</button>
      </div>
      <p id="signup-help" className={state === "invalid" || state === "error" ? "signup-msg bad" : "signup-msg"} role={state === "invalid" || state === "error" ? "alert" : undefined}>
        {state === "invalid"
          ? "Please enter a full email address."
          : state === "error"
            ? "That did not go through. Please try again in a moment."
            : "Only occasional emails. Unsubscribe any time."}
      </p>
    </form>
  );
}
