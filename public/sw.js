/* Content Tracker service worker.
 *
 * - /_next/static/* and /icons/*  : cache-first (content-hashed or static, safe to reuse)
 * - page navigations              : network-first, cache fallback, then /offline.html
 * - /api/* and everything else    : passthrough, never cached (data must be fresh and auth-gated)
 * - login page and any redirect to /login are never written to the cache.
 */

const VERSION = "v2";
const CACHE = `ct-shell-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon-180.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Precache is best-effort: one missing asset must not block the worker from installing.
      await Promise.allSettled(PRECACHE.map((url) => cache.add(url)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith("ct-shell-") && key !== CACHE).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isLoginResponse(request, response) {
  if (response.redirected) return true;
  const paths = [new URL(request.url).pathname];
  if (response.url) paths.push(new URL(response.url).pathname);
  return paths.some((p) => p === "/login" || p.startsWith("/login/"));
}

function isCacheableHtml(request, response) {
  if (!response.ok || response.type !== "basic") return false;
  if (isLoginResponse(request, response)) return false;
  const type = response.headers.get("content-type") || "";
  const cacheControl = response.headers.get("cache-control") || "";
  return type.includes("text/html") && !cacheControl.includes("no-store");
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (isCacheableHtml(request, response)) {
      cache.put(request, response.clone()).catch(() => {});
    }
    if (!response.ok && response.status >= 500) {
      const cached = await cache.match(request);
      if (cached) return cached;
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    const offline = await cache.match(OFFLINE_URL);
    return offline || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never touch the API or the login flow: always go straight to the network.
  if (url.pathname.startsWith("/api/") || url.pathname === "/login" || url.pathname.startsWith("/login/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
  }
});
