"use client";
import { useState } from "react";

// A small button that copies a piece of text (e.g. the e-Transfer email) and briefly says "Copied".
// Falls back to selecting nothing and leaving the text visible if the browser blocks clipboard access.
export default function CopyText({ text, label = "Copy" }) {
  const [state, setState] = useState("idle"); // idle | copied | failed

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button type="button" className="copy-btn" onClick={copy} aria-live="polite">
      {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
    </button>
  );
}
