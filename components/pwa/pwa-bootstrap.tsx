"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Registers the service worker and shows an offline indicator.
 * Registration failures are silent - the app keeps working online.
 */
export function PwaBootstrap() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);

    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore - offline support is progressive.
      });
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-warning-500/30 bg-ink-850 px-4 py-2 text-xs text-warning-400 shadow-xl"
    >
      <WifiOff className="size-3.5" aria-hidden="true" />
      You are offline - bills are saved locally and synced when you reconnect.
    </div>
  );
}
