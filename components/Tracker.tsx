"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const send = (data: object) => {
  const body = JSON.stringify(data);
  if (navigator.sendBeacon?.(new URL("/api/track", location.href), new Blob([body], { type: "text/plain" }))) return;
  fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
};

export const trackCopy = (code: string) => send({ type: "copy", code });

// Fires one page-view beacon per client-side navigation. Respects Do Not Track.
export function Tracker() {
  const path = usePathname();
  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    send({ type: "view", path });
  }, [path]);
  return null;
}
