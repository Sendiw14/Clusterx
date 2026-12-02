"use client";
import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** The address that was not found, as plain text, filled in after mount so the root 404 stays static (brief 6.8). */
export function MissingPath() {
  const path = useSyncExternalStore(noop, () => window.location.pathname, () => "");
  if (!path) return null;
  return <p className="open-path">Nothing is published at <code>{path}</code>.</p>;
}
