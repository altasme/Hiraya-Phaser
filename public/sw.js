// Hiraya Wildlands test build: install-only service worker. It caches NOTHING and has no offline mode (the game needs the server).
// Every request goes straight to the network, so a new publish reaches an installed phone on its next open. A new version of this file activates at once.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => { for (const k of await caches.keys()) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener("fetch", (e) => { e.respondWith(fetch(e.request)); });
