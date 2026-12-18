"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HEARTBEAT_INTERVAL_MS } from "@shared/presence";

/** Refreshes the server-rendered user list so online/offline dots stay current. */
export function PresenceRefresh() {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setInterval(() => router.refresh(), HEARTBEAT_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [router]);

  return null;
}
