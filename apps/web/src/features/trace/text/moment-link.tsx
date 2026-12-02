"use client";
import { useState, type MouseEvent } from "react";

/**
 * P1 "Links to a moment": copies this step's address. It is a real link to the anchor, so without script (or if the
 * clipboard is blocked) it still leads to the step and its address can be copied from the browser.
 */
export function MomentLink({ id, n, title }: { id: string; n: number; title: string }) {
  const [msg, setMsg] = useState("");
  const href = `#moment-${id}`;
  const copy = async (e: MouseEvent) => {
    e.preventDefault();
    const url = `${location.origin}${location.pathname}${href}`;
    try { await navigator.clipboard.writeText(url); setMsg("Link copied."); }
    catch { setMsg("Copy blocked. Open this link and copy the address."); location.hash = href; }
    setTimeout(() => setMsg(""), 6000);
  };
  return (
    <span className="step8-link">
      <a href={href} onClick={copy} aria-label={`Copy link to step ${n}: ${title}`}>Copy link</a>
      <span role="status" className="step8-link-msg">{msg}</span>
    </span>
  );
}
