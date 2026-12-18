"use client";

import { useEffect } from "react";
import { HEARTBEAT_INTERVAL_MS } from "@shared/presence";

/** Keeps the signed-in user's green "online" dot alive while the tab is open. */
export function PresenceHeartbeat() {
  useEffect(() => {
    const endpoint = "/api/presence/heartbeat";

    function ping(offline = false) {
      const payload = JSON.stringify(offline ? { offline: true } : {});
      if (offline && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon(endpoint, new Blob([payload], { type: "application/json" }));
        return;
      }
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        cache: "no-store",
      }).catch(() => {});
    }

    ping();
    const timer = window.setInterval(() => ping(), HEARTBEAT_INTERVAL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") ping();
    };
    const onHide = () => ping(true);

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("pagehide", onHide);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  return null;
}
