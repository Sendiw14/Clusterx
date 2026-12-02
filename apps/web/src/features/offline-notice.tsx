"use client";
import { useSyncExternalStore } from "react";
import { Notice } from "@clusterx/ui";

const sub = (cb: () => void) => { window.addEventListener("online", cb); window.addEventListener("offline", cb); return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb); }; };

/** Sign-in outcome "offline": its own plain heading and next step. Nothing renders while the browser is online. */
export function OfflineNotice() {
  const offline = useSyncExternalStore(sub, () => !navigator.onLine, () => false);
  if (!offline) return null;
  return <div className="panel"><Notice variant="warning" lead="You are offline." role="status">Sign-in needs a connection to GitHub and to this server. Reconnect, then choose Sign in with GitHub again.</Notice></div>;
}
