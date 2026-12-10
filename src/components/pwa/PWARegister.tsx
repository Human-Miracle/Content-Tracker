"use client";

import { useEffect } from "react";

// Registers the service worker in production only. In development any previously
// registered worker is removed so it cannot serve stale bundles.
export function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    // A share link is somebody else's visitor. They get no worker: nothing of the owner's
    // writing is cached on their device, and they are never offered the app to install.
    if (location.pathname.startsWith("/s/")) return;

    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      return;
    }

    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((reg) => reg.unregister()))
      .catch(() => {});
  }, []);

  return null;
}

export default PWARegister;
